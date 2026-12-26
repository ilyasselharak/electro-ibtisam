import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx } from "./_generated/server";
import { currentUser, requireStaff } from "./lib/auth";
import { fail } from "./lib/errors";
import { opt } from "./lib/products";
import { deliveryFor } from "./lib/delivery";
import { readDeliveryConfig } from "./delivery";
import { logMovement } from "./products";
import { bankOf } from "./lib/settings";
import { GIFT_MESSAGE_MAX, isBuyerPhone, MOROCCAN_PHONE, newTrackToken, normalizePhone, TRACK_TOKEN } from "./lib/gift";
import { giftBuyer, giftDetails, orderKind, orderStatus } from "./schema";

type Status = Doc<"orders">["status"];

const LABELS: Record<Status, string> = {
  PENDING: "En attente",
  CONFIRMED: "Confirmée",
  PROCESSING: "En préparation",
  SHIPPED: "Expédiée",
  DELIVERED: "Livrée",
  CANCELLED: "Annulée",
  RETURNED: "Retournée",
};
const TRANSITIONS: Record<Status, Status[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "SHIPPED", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED", "RETURNED"],
  DELIVERED: ["RETURNED"],
  CANCELLED: [],
  RETURNED: [],
};
const RELEASED: Status[] = ["CANCELLED", "RETURNED"];
/** Anti-abuse limits: a script must not empty the stock with fake cash-on-delivery orders. */
const WINDOW_MS = 10 * 60_000;
const MAX_ORDERS_PER_WINDOW = 60;
const MAX_PER_PHONE = 3;
const MAX_QTY = 10;
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function orderNumber() {
  const d = new Date();
  const date = `${String(d.getUTCFullYear()).slice(2)}${String(d.getUTCMonth() + 1).padStart(2, "0")}${String(d.getUTCDate()).padStart(2, "0")}`;
  let suffix = "";
  for (let i = 0; i < 4; i++) suffix += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return `EI${date}-${suffix}`;
}

const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

async function underLimit(ctx: MutationCtx, index: "by_phone" | "by_buyer_phone", field: "phone" | "buyerPhone", value: string, since: number) {
  const rows = await ctx.db.query("orders").withIndex(index, (q) => q.eq(field, value)).order("desc").take(MAX_PER_PHONE);
  return !(rows.length >= MAX_PER_PHONE && rows[MAX_PER_PHONE - 1]._creationTime > since);
}

/**
 * Public checkout. Runs as one transaction: prices and stock are read and written atomically.
 * SELF: delivered to the buyer. GIFT: delivered to the recipient (fullName/phone/city/address), ordered
 * by `buyer`, with a card message; paid cash by the recipient or by bank transfer by the buyer.
 */
export const create = mutation({
  args: {
    kind: orderKind,
    fullName: v.string(),
    phone: v.string(),
    email: v.optional(v.string()),
    city: v.string(),
    address: v.string(),
    note: v.optional(v.string()),
    payment: v.union(v.literal("COD"), v.literal("TRANSFER")),
    buyer: v.optional(giftBuyer),
    gift: v.optional(giftDetails),
    items: v.array(v.object({ productId: v.string(), quantity: v.number() })),
  },
  handler: async (ctx, a) => {
    if (!a.items.length || a.items.length > 50) fail("Votre panier est vide");
    // This function is public: the rules of the form are checked again here.
    const gift = a.kind === "GIFT";
    const fullName = a.fullName.trim();
    const address = a.address.trim();
    const city = a.city.trim();
    const phone = normalizePhone(a.phone);
    if (fullName.length < 2 || fullName.length > 100) fail("Nom invalide.");
    if (!MOROCCAN_PHONE.test(phone)) fail("Numéro de téléphone marocain invalide.");
    if (address.length < 8 || address.length > 300 || city.length < 2 || city.length > 80) fail("Adresse invalide.");
    if ((a.email?.length ?? 0) > 200 || (a.note?.length ?? 0) > 500) fail("Texte trop long.");

    let buyer: Doc<"orders">["buyer"];
    let details: Doc<"orders">["gift"];
    if (gift) {
      if (!a.buyer) fail("Indiquez vos coordonnées.");
      const name = a.buyer.name.trim();
      const bphone = normalizePhone(a.buyer.phone);
      const country = a.buyer.country.trim();
      if (name.length < 2 || name.length > 100) fail("Nom invalide.");
      if (!isBuyerPhone(bphone)) fail("Numéro de téléphone invalide.");
      if (country.length < 2 || country.length > 60) fail("Pays invalide.");
      if ((a.buyer.email?.length ?? 0) > 200) fail("Texte trop long.");
      buyer = { name, phone: bphone, email: opt(a.buyer.email?.trim()), country };
      const message = a.gift?.message?.trim() ?? "";
      if (message.length > GIFT_MESSAGE_MAX) fail("Le message de la carte est trop long.");
      details = { relationship: a.gift?.relationship, message: opt(message), messageLang: message ? a.gift?.messageLang ?? "fr" : undefined, hidePrices: a.gift?.hidePrices ?? false };
    } else if (a.payment !== "COD") fail("Mode de paiement indisponible.");

    const since = Date.now() - WINDOW_MS;
    const latest = await ctx.db.query("orders").order("desc").take(MAX_ORDERS_PER_WINDOW);
    if (latest.length >= MAX_ORDERS_PER_WINDOW && latest[MAX_ORDERS_PER_WINDOW - 1]._creationTime > since) fail("Trop de commandes en ce moment. Réessayez dans quelques minutes.");
    if (!(await underLimit(ctx, "by_phone", "phone", phone, since))) fail("Trop de commandes avec ce numéro. Réessayez dans quelques minutes.");
    if (buyer && !(await underLimit(ctx, "by_buyer_phone", "buyerPhone", buyer.phone, since))) fail("Trop de commandes avec ce numéro. Réessayez dans quelques minutes.");
    const user = await currentUser(ctx);

    // Merge duplicate lines
    const qty = new Map<Id<"products">, number>();
    for (const it of a.items) {
      const id = ctx.db.normalizeId("products", it.productId);
      if (!id || !Number.isInteger(it.quantity) || it.quantity < 1) fail("Certains produits de votre panier ne sont plus disponibles. Actualisez votre panier.");
      qty.set(id, Math.min(MAX_QTY, (qty.get(id) ?? 0) + it.quantity));
    }

    const lines: Doc<"orders">["items"] = [];
    const products: Doc<"products">[] = [];
    for (const [id, quantity] of qty) {
      const p = await ctx.db.get(id);
      if (!p || p.status !== "ACTIVE") fail("Certains produits de votre panier ne sont plus disponibles. Actualisez votre panier.");
      if (p.stock < quantity) fail(`Stock insuffisant pour « ${p.name} ».`);
      products.push(p);
      lines.push({ productId: p._id, name: p.name, sku: p.sku, imageKey: p.images[0]?.key, unitPrice: p.price, quantity, lineTotal: p.price * quantity });
    }
    const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
    // Same rule as the checkout preview: fee, delay and cash on delivery come from the city's zone.
    const delivery = deliveryFor(await readDeliveryConfig(ctx), city, subtotal);
    if (!delivery.deliverable) fail("Nous ne livrons pas encore cette ville. Contactez-nous sur WhatsApp.");
    const transfer = a.payment === "TRANSFER";
    if (transfer && !bankOf(await ctx.db.query("settings").first())) fail("Le virement n'est pas disponible pour le moment.");
    if (!transfer && !delivery.cod) fail("Le paiement à la livraison n'est pas disponible pour cette ville. Contactez-nous sur WhatsApp.");
    const shippingFee = delivery.fee;

    let number = orderNumber();
    for (let i = 0; i < 5 && (await ctx.db.query("orders").withIndex("by_number", (q) => q.eq("number", number)).first()); i++) number = orderNumber();
    const accessToken = crypto.randomUUID();
    const trackToken = newTrackToken();

    const orderId = await ctx.db.insert("orders", {
      number,
      status: "PENDING",
      kind: a.kind,
      paymentMethod: transfer ? "BANK_TRANSFER" : "CASH_ON_DELIVERY",
      paymentStatus: transfer ? "AWAITING_TRANSFER" : "UNPAID",
      userId: user?.id,
      fullName,
      phone,
      email: gift ? undefined : opt(a.email?.trim()),
      city,
      address,
      customerNote: opt(a.note?.trim()),
      subtotal,
      shippingFee,
      total: subtotal + shippingFee,
      items: lines,
      accessToken,
      trackToken,
      buyer,
      buyerPhone: buyer?.phone,
      gift: details,
      feeToConfirm: delivery.feeKnown ? undefined : true,
      updatedAt: Date.now(),
    });
    await ctx.db.insert("orderEvents", { orderId, status: "PENDING", message: gift ? (transfer ? "Cadeau commandé sur le site, en attente de virement" : "Cadeau commandé sur le site") : "Commande passée sur le site" });

    for (const p of products) {
      const q = qty.get(p._id)!;
      const stock = p.stock - q;
      await ctx.db.patch(p._id, { stock, salesCount: p.salesCount + q });
      await logMovement(ctx, { productId: p._id, delta: -q, stockAfter: stock, reason: "SALE", orderId, note: `Commande ${number}` });
    }
    await ctx.scheduler.runAfter(0, internal.darnaOrders.send, { orderId });
    return { number, accessToken, trackToken };
  },
});

/** Public tracking: needs both the order number and one of the phones used (recipient or buyer). */
export const track = query({
  args: { number: v.string(), phone: v.string() },
  handler: async (ctx, { number, phone }) => {
    const o = await ctx.db.query("orders").withIndex("by_number", (q) => q.eq("number", number.toUpperCase())).first();
    const p = normalizePhone(phone);
    if (!o || (o.phone !== p && o.buyerPhone !== p)) return null;
    const events = await ctx.db.query("orderEvents").withIndex("by_order", (q) => q.eq("orderId", o._id)).collect();
    return {
      number: o.number,
      status: o.status,
      total: o.total,
      city: o.city,
      createdAt: o._creationTime,
      items: o.items.map((i) => ({ name: i.name, quantity: i.quantity })),
      events: events.filter((e) => e.status).map((e) => ({ status: e.status!, createdAt: e._creationTime })),
    };
  },
});

/**
 * Private tracking page /suivi/<token>, for the buyer (no login). Returns only what concerns this
 * order, and never the recipient's phone or address. The delivery photo comes only with consent.
 */
export const trackByToken = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    if (!TRACK_TOKEN.test(token)) return null;
    const o = await ctx.db.query("orders").withIndex("by_track_token", (q) => q.eq("trackToken", token)).first();
    if (!o) return null;
    const events = await ctx.db.query("orderEvents").withIndex("by_order", (q) => q.eq("orderId", o._id)).collect();
    const delivered = o.status === "DELIVERED";
    const photoUrl = delivered && o.photoConsent && o.deliveryPhotoId ? await ctx.storage.getUrl(o.deliveryPhotoId) : null;
    return {
      number: o.number,
      kind: o.kind ?? "SELF",
      status: o.status,
      paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentStatus,
      createdAt: o._creationTime,
      recipientFirstName: o.fullName.trim().split(/\s+/)[0] ?? "",
      city: o.city,
      relationship: o.gift?.relationship ?? null,
      message: o.gift?.message ?? null,
      messageLang: o.gift?.messageLang ?? null,
      total: o.total,
      items: o.items.map((i, n) => ({ id: String(n), name: i.name, quantity: i.quantity, imageKey: i.imageKey ?? null })),
      events: events.filter((e) => e.status).map((e) => ({ status: e.status!, createdAt: e._creationTime })),
      photoUrl,
      thankYouNote: delivered ? (o.thankYouNote ?? null) : null,
    };
  },
});

/** Confirmation page: details (PII) only for the buyer's browser (token) or the account owner. */
export const confirmation = query({
  args: { number: v.string(), token: v.optional(v.string()) },
  handler: async (ctx, { number, token }) => {
    const o = await ctx.db.query("orders").withIndex("by_number", (q) => q.eq("number", number)).first();
    if (!o) return null;
    const user = await currentUser(ctx);
    const canSee = (token !== undefined && token === o.accessToken) || (!!user && user.id === o.userId);
    if (!canSee) return { number: o.number, canSee: false as const };
    return {
      number: o.number,
      canSee: true as const,
      kind: o.kind ?? "SELF",
      paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentStatus,
      trackToken: o.trackToken ?? null,
      shippingFee: o.shippingFee,
      feeToConfirm: o.feeToConfirm ?? false,
      total: o.total,
      fullName: o.fullName,
      /** Used only to build the buyer's own WhatsApp link to the recipient. */
      phone: o.phone,
      city: o.city,
      address: o.kind === "GIFT" ? null : o.address,
      buyerName: o.buyer?.name ?? null,
      buyerPhone: o.buyer?.phone ?? null,
      message: o.gift?.message ?? null,
      messageLang: o.gift?.messageLang ?? null,
      items: o.items.map((it, i) => ({ id: String(i), name: it.name, quantity: it.quantity, lineTotal: it.lineTotal, imageKey: it.imageKey ?? null })),
    };
  },
});

export const mine = query({
  args: {},
  handler: async (ctx) => {
    const user = await currentUser(ctx);
    if (!user) return [];
    const orders = await ctx.db.query("orders").withIndex("by_user", (q) => q.eq("userId", user.id)).order("desc").take(50);
    return orders.map((o) => ({
      id: o._id as string,
      number: o.number,
      status: o.status,
      total: o.total,
      createdAt: o._creationTime,
      items: o.items.map((i) => ({ name: i.name, quantity: i.quantity })),
    }));
  },
});

export const updateStatus = mutation({
  args: { orderId: v.string(), status: orderStatus, message: v.optional(v.string()) },
  handler: async (ctx, { orderId, status, message }) => {
    const user = await requireStaff(ctx);
    const oid = ctx.db.normalizeId("orders", orderId);
    const order = oid ? await ctx.db.get(oid) : null;
    if (!order) fail("Commande introuvable.");
    if (!TRANSITIONS[order.status].includes(status)) fail(`Transition impossible : ${LABELS[order.status]} → ${LABELS[status]}.`);
    if (order.paymentStatus === "AWAITING_TRANSFER" && status !== "CANCELLED") fail("Confirmez d'abord la réception du virement.");

    // Release reserved stock when an order is cancelled or returned
    if (RELEASED.includes(status) && !RELEASED.includes(order.status)) {
      for (const item of order.items) {
        if (!item.productId) continue;
        const p = await ctx.db.get(item.productId);
        if (!p) continue;
        const stock = p.stock + item.quantity;
        await ctx.db.patch(p._id, { stock, salesCount: Math.max(0, p.salesCount - item.quantity) });
        await logMovement(ctx, {
          productId: p._id,
          delta: item.quantity,
          stockAfter: stock,
          reason: status === "CANCELLED" ? "ORDER_CANCELLED" : "RETURN",
          orderId: order._id,
          note: `Commande ${order.number}`,
          user,
        });
      }
    }

    await ctx.db.patch(order._id, {
      status,
      updatedAt: Date.now(),
      ...(status === "DELIVERED" ? { paymentStatus: "PAID" as const } : {}),
      ...(status === "RETURNED" && order.paymentStatus === "PAID" ? { paymentStatus: "REFUNDED" as const } : {}),
    });
    await ctx.db.insert("orderEvents", { orderId: order._id, status, message: message?.trim() || `Statut : ${LABELS[status]}`, userId: user.id, userName: user.name });
  },
});

export const addNote = mutation({
  args: { orderId: v.string(), message: v.string() },
  handler: async (ctx, { orderId, message }) => {
    const user = await requireStaff(ctx);
    const oid = ctx.db.normalizeId("orders", orderId);
    if (!oid || !(await ctx.db.get(oid))) fail("Commande introuvable.");
    const text = message.trim();
    if (!text || text.length > 1000) fail("Note invalide.");
    await ctx.db.insert("orderEvents", { orderId: oid, message: text, userId: user.id, userName: user.name });
  },
});

export const updateCustomer = mutation({
  args: { orderId: v.string(), fullName: v.string(), phone: v.string(), city: v.string(), address: v.string(), internalNote: v.optional(v.string()) },
  handler: async (ctx, a) => {
    const user = await requireStaff(ctx);
    const oid = ctx.db.normalizeId("orders", a.orderId);
    if (!oid || !(await ctx.db.get(oid))) fail("Commande introuvable.");
    if (!MOROCCAN_PHONE.test(a.phone)) fail("Numéro de téléphone marocain invalide.");
    await ctx.db.patch(oid, {
      fullName: a.fullName,
      phone: a.phone,
      city: a.city,
      address: a.address,
      internalNote: opt(a.internalNote),
      updatedAt: Date.now(),
    });
    await ctx.db.insert("orderEvents", { orderId: oid, message: "Informations client modifiées", userId: user.id, userName: user.name });
  },
});

async function staffOrder(ctx: MutationCtx, orderId: string) {
  const user = await requireStaff(ctx);
  const oid = ctx.db.normalizeId("orders", orderId);
  const order = oid ? await ctx.db.get(oid) : null;
  if (!order) fail("Commande introuvable.");
  return { user, order };
}

/** Admin: the buyer's bank transfer has arrived. The order can then be confirmed. */
export const confirmTransfer = mutation({
  args: { orderId: v.string() },
  handler: async (ctx, { orderId }) => {
    const { user, order } = await staffOrder(ctx, orderId);
    if (order.paymentMethod !== "BANK_TRANSFER" || order.paymentStatus !== "AWAITING_TRANSFER") fail("Aucun virement en attente sur cette commande.");
    await ctx.db.patch(order._id, { paymentStatus: "PAID", updatedAt: Date.now() });
    await ctx.db.insert("orderEvents", { orderId: order._id, message: "Virement reçu", userId: user.id, userName: user.name });
  },
});

/** Admin: consent of the recipient for the delivery photo, and their thank-you words. Withdrawing consent deletes the photo. */
export const setAftercare = mutation({
  args: { orderId: v.string(), photoConsent: v.boolean(), thankYouNote: v.optional(v.string()) },
  handler: async (ctx, { orderId, photoConsent, thankYouNote }) => {
    const { user, order } = await staffOrder(ctx, orderId);
    const note = thankYouNote?.trim() ?? "";
    if (note.length > 500) fail("Texte trop long.");
    if (!photoConsent && order.deliveryPhotoId) await ctx.storage.delete(order.deliveryPhotoId);
    await ctx.db.patch(order._id, {
      photoConsent,
      thankYouNote: opt(note),
      ...(!photoConsent ? { deliveryPhotoId: undefined } : {}),
      updatedAt: Date.now(),
    });
    if (photoConsent !== Boolean(order.photoConsent)) {
      await ctx.db.insert("orderEvents", { orderId: order._id, message: photoConsent ? "Le destinataire accepte la photo" : "Accord photo retiré, photo supprimée", userId: user.id, userName: user.name });
    }
  },
});

/** Admin: short-lived URL to upload the delivery photo straight to Convex storage. */
export const photoUploadUrl = mutation({
  args: { orderId: v.string() },
  handler: async (ctx, { orderId }) => {
    const { order } = await staffOrder(ctx, orderId);
    if (!order.photoConsent) fail("Cochez d'abord l'accord du destinataire pour la photo.");
    return await ctx.storage.generateUploadUrl();
  },
});

export const setDeliveryPhoto = mutation({
  args: { orderId: v.string(), storageId: v.id("_storage") },
  handler: async (ctx, { orderId, storageId }) => {
    const { user, order } = await staffOrder(ctx, orderId);
    const meta = await ctx.db.system.get("_storage", storageId);
    const valid = meta && PHOTO_TYPES.includes(meta.contentType ?? "") && meta.size <= MAX_PHOTO_BYTES;
    if (!order.photoConsent || !valid) {
      if (meta) await ctx.storage.delete(storageId);
      fail(order.photoConsent ? "Photo invalide (JPEG, PNG ou WebP, 8 Mo au maximum)." : "Cochez d'abord l'accord du destinataire pour la photo.");
    }
    if (order.deliveryPhotoId && order.deliveryPhotoId !== storageId) await ctx.storage.delete(order.deliveryPhotoId);
    await ctx.db.patch(order._id, { deliveryPhotoId: storageId, updatedAt: Date.now() });
    await ctx.db.insert("orderEvents", { orderId: order._id, message: "Photo de livraison ajoutée", userId: user.id, userName: user.name });
  },
});

export const removeDeliveryPhoto = mutation({
  args: { orderId: v.string() },
  handler: async (ctx, { orderId }) => {
    const { user, order } = await staffOrder(ctx, orderId);
    if (!order.deliveryPhotoId) return;
    await ctx.storage.delete(order.deliveryPhotoId);
    await ctx.db.patch(order._id, { deliveryPhotoId: undefined, updatedAt: Date.now() });
    await ctx.db.insert("orderEvents", { orderId: order._id, message: "Photo de livraison supprimée", userId: user.id, userName: user.name });
  },
});
