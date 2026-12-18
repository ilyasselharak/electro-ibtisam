import { z } from "zod";
import { GIFT_MESSAGE_MAX, isBuyerPhone, normalizePhone, RELATIONSHIPS } from "@convex/lib/gift";
import { moroccanPhone } from "./common";

const items = z
  .array(z.object({ productId: z.string().min(1), quantity: z.number().int().min(1).max(10) }))
  .min(1, "Votre panier est vide")
  .max(50);

export const checkoutSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("SELF"),
    fullName: z.string().trim().min(3, "Nom complet requis").max(100),
    phone: moroccanPhone,
    email: z.union([z.literal(""), z.email("Email invalide")]).optional(),
    city: z.string().trim().min(2, "Ville requise").max(80),
    address: z.string().trim().min(8, "Adresse trop courte").max(300),
    note: z.string().trim().max(500).optional(),
    items,
    // Honeypot field: real users never fill it
    website: z.string().max(0).optional(),
  }),
  z.object({
    kind: z.literal("GIFT"),
    /** Recipient: the parcel goes to them. */
    fullName: z.string().trim().min(2, "Nom du destinataire requis").max(100),
    phone: moroccanPhone,
    city: z.string().trim().min(2, "Ville requise").max(80),
    address: z.string().trim().min(8, "Adresse trop courte").max(300),
    note: z.string().trim().max(500).optional(),
    relationship: z.enum(RELATIONSHIPS).optional(),
    message: z.string().trim().max(GIFT_MESSAGE_MAX, "Message trop long").optional(),
    messageLang: z.enum(["fr", "ar"]).optional(),
    hidePrices: z.boolean().optional(),
    buyerName: z.string().trim().min(2, "Nom requis").max(100),
    buyerPhone: z
      .string()
      .transform(normalizePhone)
      .refine(isBuyerPhone, "Numéro de téléphone invalide"),
    buyerEmail: z.union([z.literal(""), z.email("Email invalide")]).optional(),
    buyerCountry: z.string().trim().min(2, "Pays requis").max(60),
    payment: z.enum(["COD", "TRANSFER"]),
    items,
    website: z.string().max(0).optional(),
  }),
]);
export type CheckoutInput = z.input<typeof checkoutSchema>;

export const orderStatusUpdateSchema = z.object({
  orderId: z.string().min(1),
  status: z.enum(["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "RETURNED"]),
  message: z.string().trim().max(500).optional(),
});

export const trackOrderSchema = z.object({
  number: z.string().trim().min(4).max(20),
  phone: z.string().transform(normalizePhone).refine(isBuyerPhone, "Numéro de téléphone invalide"),
});

export const stockAdjustmentSchema = z.object({
  productId: z.string().min(1),
  delta: z.coerce.number().int().refine((v) => v !== 0, "La quantité ne peut pas être 0"),
  reason: z.enum(["RESTOCK", "ADJUSTMENT", "RETURN", "DAMAGE"]),
  note: z.string().trim().max(300).optional(),
});

export const settingsSchema = z.object({
  storeName: z.string().trim().min(2).max(60),
  tagline: z.string().trim().max(160),
  phone: z.string().trim().max(40),
  /** 06…, +212…, 00212… are all stored as 212…: wa.me only understands the international form. */
  whatsapp: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s.+-]/g, "").replace(/^00/, "").replace(/^0(?=[5-7]\d{8}$)/, "212"))
    .refine((v) => v === "" || /^\d{8,15}$/.test(v), "Numéro invalide (ex : 06 12 34 56 78)"),
  email: z.union([z.literal(""), z.email("E-mail invalide")]),
  address: z.string().trim().max(200),
  shippingFee: z.coerce.number().min(0).max(100_000),
  freeShippingThreshold: z.coerce.number().min(0).max(10_000_000),
  announcement: z.string().trim().max(160).optional(),
  facebookUrl: z.union([z.literal(""), z.url()]).optional(),
  instagramUrl: z.union([z.literal(""), z.url()]).optional(),
  tiktokUrl: z.union([z.literal(""), z.url()]).optional(),
  bankHolder: z.string().trim().max(120).optional(),
  bankName: z.string().trim().max(120).optional(),
  bankRib: z
    .string()
    .trim()
    .max(40)
    .refine((v) => v === "" || /^[\d ]{24,32}$/.test(v), "RIB : 24 chiffres")
    .optional(),
  bankIban: z
    .string()
    .trim()
    .transform((v) => v.replace(/\s+/g, "").toUpperCase())
    .refine((v) => v === "" || /^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(v), "IBAN invalide")
    .optional(),
  bankSwift: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine((v) => v === "" || /^[A-Z0-9]{8}([A-Z0-9]{3})?$/.test(v), "BIC/SWIFT invalide")
    .optional(),
  bankNote: z.string().trim().max(300).optional(),
});
export type SettingsInput = z.input<typeof settingsSchema>;
