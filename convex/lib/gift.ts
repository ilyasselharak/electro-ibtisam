// Gift orders: rules shared by the checkout (Next), the order transaction (Convex) and Admin.
// Pure: no Convex imports.

export const RELATIONSHIPS = ["MAMAN", "PAPA", "PARENTS", "FRATRIE", "AUTRE"] as const;
export type Relationship = (typeof RELATIONSHIPS)[number];

/** Card message: short enough to be written by hand on a card. */
export const GIFT_MESSAGE_MAX = 240;

/** Countries offered for the buyer; "Autre" accepts any text. Morocco covers family in another city. */
export const BUYER_COUNTRIES = [
  "Maroc", "France", "Espagne", "Italie", "Belgique", "Pays-Bas", "Allemagne", "Royaume-Uni", "Suisse",
  "Canada", "États-Unis", "Émirats arabes unis", "Arabie saoudite", "Qatar", "Autre",
] as const;

export const BUYER_COUNTRIES_AR: Record<(typeof BUYER_COUNTRIES)[number], string> = {
  Maroc: "المغرب",
  France: "فرنسا",
  Espagne: "إسبانيا",
  Italie: "إيطاليا",
  Belgique: "بلجيكا",
  "Pays-Bas": "هولندا",
  Allemagne: "ألمانيا",
  "Royaume-Uni": "المملكة المتحدة",
  Suisse: "سويسرا",
  Canada: "كندا",
  "États-Unis": "الولايات المتحدة",
  "Émirats arabes unis": "الإمارات",
  "Arabie saoudite": "السعودية",
  Qatar: "قطر",
  Autre: "بلد آخر",
};

/** Moroccan mobile or landline, local form: 0 + [5-7] + 8 digits. */
export const MOROCCAN_PHONE = /^0[5-7]\d{8}$/;

/** "+33 6 12-34.56.78", "0033612345678" → "+33612345678"; "06 12 34 56 78" → "0612345678". */
export function normalizePhone(raw: string) {
  const v = raw.trim().replace(/[\s().-]/g, "").replace(/^00/, "+");
  if (/^\+212[5-7]\d{8}$/.test(v)) return `0${v.slice(4)}`;
  return v;
}

/** Buyer phone: a Moroccan number or any international number (+ and 8 to 15 digits). */
export function isBuyerPhone(v: string) {
  return MOROCCAN_PHONE.test(v) || /^\+[1-9]\d{7,14}$/.test(v);
}

/** wa.me wants digits only, country code first: 0612345678 → 212612345678. */
export function waNumber(phone: string) {
  const v = normalizePhone(phone);
  if (MOROCCAN_PHONE.test(v)) return `212${v.slice(1)}`;
  return v.replace(/^\+/, "");
}

/** Unguessable token for the private tracking link: 32 random bytes, base64url (43 characters). */
export function newTrackToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export const TRACK_TOKEN = /^[A-Za-z0-9_-]{43}$/;

const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

/**
 * Polite message the buyer (or the shop) can send from their own WhatsApp to tell the recipient
 * a parcel is coming. Nothing is sent automatically: it only pre-fills a wa.me link.
 */
export function recipientNotice(
  lang: "fr" | "ar",
  o: { recipientName: string; buyerName: string; city: string; recipientPays: boolean; total: string; store: string; fromShop?: boolean },
) {
  const r = firstName(o.recipientName);
  const b = firstName(o.buyerName);
  if (lang === "ar") {
    const who = o.fromShop ? `معكم ${o.store}. ${b} أرسل لكم هدية` : `أنا ${b}. أرسلت لكم هدية مع ${o.store}`;
    const pay = o.recipientPays ? ` المبلغ الذي يُدفع عند الاستلام: ${o.total}.` : " الهدية مدفوعة، لا شيء يُدفع عند الاستلام.";
    return `السلام عليكم ${r}، ${who}، ستصل إلى ${o.city} في الأيام القادمة. سيتصل بكم الموزع قبل المرور.${pay} شكراً!`;
  }
  const who = o.fromShop ? `ici ${o.store}. ${b} vous a envoyé un cadeau` : `c'est ${b}. Je vous ai envoyé un cadeau avec ${o.store}`;
  const pay = o.recipientPays ? ` Le montant à régler à la livraison est de ${o.total}.` : " Il est déjà payé, il n'y a rien à régler à la livraison.";
  return `Bonjour ${r}, ${who}. Il arrivera à ${o.city} dans les prochains jours, et le livreur vous appellera avant de passer.${pay} Merci !`;
}

export function waLink(phone: string, text: string) {
  const n = waNumber(phone);
  return /^\d{8,15}$/.test(n) ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : null;
}
