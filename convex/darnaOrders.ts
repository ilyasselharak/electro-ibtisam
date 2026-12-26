import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { internalAction, internalQuery } from "./_generated/server";

/**
 * Sends each new order to the Electro Darna admin. The same number sent twice is not duplicated there.
 * Convex env: ELECTRODARNA_ORDERS_URL (full URL of its order endpoint), ELECTRODARNA_ORDERS_KEY (this shop's own key).
 */

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
/** Wait before each new try after a failure. */
const RETRY_DELAYS = [MINUTE, 5 * MINUTE, 30 * MINUTE, 2 * HOUR, 12 * HOUR, 24 * HOUR];
const RESEND_PAGE = 100;
const RESEND_SPACING_MS = 200;

/** Amounts are stored in centimes here, Electro Darna expects DH. */
const dh = (centimes: number) => centimes / 100;

/** Request body for Electro Darna. For a gift, `customer` is the recipient: the person who gets the parcel. */
export function toDarnaOrder(o: Doc<"orders">) {
  const note = [
    // The person to call is the buyer, not the recipient.
    o.kind === "GIFT" && o.buyer && `CADEAU offert par ${o.buyer.name}, ${o.buyer.phone}.`,
    o.customerNote,
    o.gift?.message && `Message de la carte cadeau : ${o.gift.message}`,
    o.feeToConfirm && "Frais de livraison à confirmer avec le client.",
  ]
    .filter(Boolean).join("\n");
  return {
    number: o.number,
    createdAt: o._creationTime,
    customer: {
      name: o.fullName,
      phone: o.phone,
      city: o.city,
      address: o.address,
      ...(o.email ? { email: o.email } : {}),
      ...(note ? { note } : {}),
    },
    items: o.items.map((i) => ({
      name: i.name,
      ...(i.sku ? { sku: i.sku } : {}),
      quantity: i.quantity,
      unitPrice: dh(i.unitPrice),
      lineTotal: dh(i.lineTotal),
    })),
    subtotal: dh(o.subtotal),
    discount: 0, // this shop has no discounts: total = subtotal + shippingFee
    deliveryFee: dh(o.shippingFee),
    total: dh(o.total),
    paymentMethod: o.paymentMethod === "BANK_TRANSFER" ? "bank_transfer" : "cod",
  };
}

export const read = internalQuery({
  args: { orderId: v.id("orders") },
  handler: async (ctx, { orderId }) => {
    const order = await ctx.db.get(orderId);
    return order && toDarnaOrder(order);
  },
});

/** Scheduled by orders.create. Does nothing until the link is configured. */
export const send = internalAction({
  args: { orderId: v.id("orders"), attempt: v.optional(v.number()) },
  handler: async (ctx, { orderId, attempt = 0 }): Promise<void> => {
    const url = process.env.ELECTRODARNA_ORDERS_URL;
    const key = process.env.ELECTRODARNA_ORDERS_KEY;
    if (!url || !key) {
      console.log("Electro Darna orders: ELECTRODARNA_ORDERS_URL or ELECTRODARNA_ORDERS_KEY is not set, order not sent.");
      return;
    }
    const order = await ctx.runQuery(internal.darnaOrders.read, { orderId });
    if (!order) return;

    let problem: string;
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify(order),
        signal: AbortSignal.timeout(15_000),
      });
      if (res.ok) return;
      if (res.status === 400) {
        const reason = await res.text().catch(() => "");
        console.error(`Electro Darna refused order ${order.number}: ${reason.slice(0, 500)}`);
        return;
      }
      problem = `status ${res.status}`;
    } catch (e) {
      problem = e instanceof Error ? e.name : "network error";
    }

    const delay = RETRY_DELAYS[attempt];
    if (delay === undefined) {
      console.error(`Electro Darna: order ${order.number} not sent after ${attempt + 1} tries (${problem}).`);
      return;
    }
    await ctx.scheduler.runAfter(delay, internal.darnaOrders.send, { orderId, attempt: attempt + 1 });
  },
});

export const idsSince = internalQuery({
  args: { since: v.number(), cursor: v.union(v.string(), v.null()) },
  handler: async (ctx, { since, cursor }) => {
    const { page, isDone, continueCursor } = await ctx.db
      .query("orders")
      .withIndex("by_creation_time", (q) => q.gte("_creationTime", since))
      .paginate({ numItems: RESEND_PAGE, cursor });
    return { ids: page.map((o) => o._id), isDone, continueCursor };
  },
});

/** Sends again every order created since `since` (ms), e.g. those placed before the keys were set. Safe to repeat. */
export const resend = internalAction({
  args: { since: v.number() },
  handler: async (ctx, { since }): Promise<number> => {
    let count = 0;
    let cursor: string | null = null;
    for (;;) {
      const batch: { ids: Doc<"orders">["_id"][]; isDone: boolean; continueCursor: string } = await ctx.runQuery(internal.darnaOrders.idsSince, { since, cursor });
      for (const orderId of batch.ids) await ctx.scheduler.runAfter(RESEND_SPACING_MS * count++, internal.darnaOrders.send, { orderId });
      if (batch.isDone) return count;
      cursor = batch.continueCursor;
    }
  },
});
