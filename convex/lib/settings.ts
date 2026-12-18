import type { Doc } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

/**
 * Contact details, delivery fees and bank details are unknown until Admin → Paramètres is filled:
 * empty values are hidden on the site, and a fee of 0 that was never saved is shown as
 * "confirmed by phone", never as "free".
 */
export const DEFAULT_SETTINGS = {
  storeName: "Electro Ibtisam",
  tagline: "L'électroménager qui fait sourire ceux qui le reçoivent",
  phone: "",
  whatsapp: "",
  email: "",
  address: "",
  shippingFee: 0,
  freeShippingThreshold: 0,
};

export type BankDetails = { holder: string; bankName: string | null; rib: string | null; iban: string | null; swift: string | null; note: string | null };

export type StoreSettings = Omit<
  Doc<"settings">,
  "_id" | "_creationTime" | "updatedAt" | "announcement" | "facebookUrl" | "instagramUrl" | "tiktokUrl" | "codEnabled" | "acceptUnlistedCities" | "bankHolder" | "bankName" | "bankRib" | "bankIban" | "bankSwift" | "bankNote"
> & {
  codEnabled: boolean;
  acceptUnlistedCities: boolean;
  announcement: string | null;
  facebookUrl: string | null;
  instagramUrl: string | null;
  tiktokUrl: string | null;
  /** True once Admin → Paramètres has been saved: the default delivery fee is then a real figure. */
  feeConfigured: boolean;
  /** Bank transfer details, or null when the holder or the account number is missing. */
  bank: BankDetails | null;
};

const clean = (v: string | undefined | null) => (v?.trim() ? v.trim() : null);

export function bankOf(s: Partial<Doc<"settings">> | null | undefined): BankDetails | null {
  const holder = clean(s?.bankHolder);
  const rib = clean(s?.bankRib);
  const iban = clean(s?.bankIban);
  if (!holder || (!rib && !iban)) return null;
  return { holder, bankName: clean(s?.bankName), rib, iban, swift: clean(s?.bankSwift), note: clean(s?.bankNote) };
}

export async function readSettings(ctx: QueryCtx | MutationCtx): Promise<StoreSettings> {
  const s = await ctx.db.query("settings").first();
  const base = { ...DEFAULT_SETTINGS, facebookUrl: undefined, instagramUrl: undefined, tiktokUrl: undefined, ...(s ?? {}) };
  return {
    storeName: base.storeName,
    tagline: base.tagline,
    phone: base.phone,
    whatsapp: base.whatsapp,
    email: base.email,
    address: base.address,
    shippingFee: base.shippingFee,
    freeShippingThreshold: base.freeShippingThreshold,
    announcement: s?.announcement ?? null,
    facebookUrl: base.facebookUrl ?? null,
    instagramUrl: base.instagramUrl ?? null,
    tiktokUrl: base.tiktokUrl ?? null,
    codEnabled: s?.codEnabled ?? true,
    acceptUnlistedCities: s?.acceptUnlistedCities ?? true,
    feeConfigured: Boolean(s),
    bank: bankOf(s),
  };
}
