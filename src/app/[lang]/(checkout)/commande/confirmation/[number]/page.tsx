import { connection } from "next/server";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { CheckCircle2, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StoreImage } from "@/components/shared/store-image";
import { CopyLink } from "@/components/store/copy-link";
import { WhatsAppIcon } from "@/components/store/whatsapp-button";
import { BankBox } from "../../checkout-form";
import { api } from "@convex/_generated/api";
import { recipientNotice, waLink } from "@convex/lib/gift";
import { Link } from "@/i18n/client";
import { localizePath } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { getDictionary, getLocale } from "@/i18n/server";
import { ar as arDict } from "@/i18n/dictionaries/ar";
import { fr as frDict } from "@/i18n/dictionaries/fr";
import { fetchAuthQuery } from "@/lib/convex";
import { LAST_ORDER_COOKIE } from "@/lib/constants";
import { formatPrice } from "@/lib/money";
import { localizedMetadata } from "@/lib/seo-server";
import { getSettings } from "@/server/queries/settings";

export async function generateMetadata() {
  const t = await getDictionary();
  return localizedMetadata({ title: t.checkout.confirmationTitle, path: "/commande/confirmation", noIndex: true });
}

export default async function ConfirmationPage({ params }: PageProps<"/[lang]/commande/confirmation/[number]">) {
  // Per request: reads the buyer's cookie and session.
  await connection();
  const { number } = await params;
  if (!/^EI\d{6}-[A-Z0-9]{4}$/.test(number)) notFound();
  const jar = await cookies();
  const [cookieNumber, token] = (jar.get(LAST_ORDER_COOKIE)?.value ?? "").split(".");
  // Details (PII) are only returned to the buyer's browser (cookie token) or the account owner
  const locale = await getLocale();
  const t = await getDictionary(locale);
  const price = (c: number) => formatPrice(c, locale);
  const [order, settings] = await Promise.all([
    fetchAuthQuery(api.orders.confirmation, { number, token: cookieNumber === number ? token : undefined }),
    getSettings(),
  ]);
  if (!order) notFound();

  if (!order.canSee) {
    return (
      <div className="container-page max-w-2xl py-10">
        <div className="space-y-4 rounded-xl bg-sky p-6 text-center sm:p-10">
          <h1 className="display text-[2rem] sm:text-[2.6rem]">{t.checkout.confirmationTitle}</h1>
          <p>{fmt(t.checkout.confirmationNumber, { number: "" })}<strong dir="ltr">{order.number}</strong></p>
          <p className="text-[15px]">{t.checkout.callConfirm}</p>
          <Button asChild className="h-12 rounded-full px-6"><Link href="/">{t.cart.continue}</Link></Button>
        </div>
      </div>
    );
  }

  const gift = order.kind === "GIFT";
  const recipientFirst = order.fullName.trim().split(/\s+/)[0] ?? order.fullName;
  const awaiting = order.paymentStatus === "AWAITING_TRANSFER";
  const trackPath = order.trackToken ? localizePath(locale, `/suivi/${order.trackToken}`) : null;
  const notice = (lang: "fr" | "ar") =>
    waLink(
      order.phone,
      recipientNotice(lang, {
        recipientName: order.fullName,
        buyerName: order.buyerName ?? "",
        city: order.city,
        recipientPays: order.paymentMethod === "CASH_ON_DELIVERY",
        total: formatPrice(order.total, lang),
        store: (lang === "ar" ? arDict : frDict).brand.name,
      }),
    );

  return (
    <div className="container-page max-w-3xl space-y-6 py-8 sm:py-12">
      <div className="rounded-xl bg-sky p-6 sm:p-10">
        <CheckCircle2 className="size-10 text-success" aria-hidden />
        <h1 className="display mt-3 text-[1.9rem] sm:text-[2.6rem]">{gift ? fmt(t.gift.confirmTitle, { name: recipientFirst }) : t.checkout.confirmationTitle}</h1>
        <p className="mt-2">{fmt(t.checkout.confirmationNumber, { number: "" })}<strong dir="ltr">{order.number}</strong></p>
        <p className="mt-3 text-[15px] leading-7">
          {gift
            ? fmt(t.gift.confirmText, { phone: order.buyerPhone ?? "", name: recipientFirst, city: order.city })
            : fmt(t.checkout.confirmationText, { phone: order.phone })}
        </p>
        {awaiting ? <p className="mt-3 font-semibold">{fmt(t.gift.awaitingTransfer, { amount: price(order.total) })}</p> : null}
      </div>

      {awaiting && settings.bank ? <BankBox bank={settings.bank} number={order.number} /> : null}

      {gift ? (
        <section className="rounded-xl border-2 border-night p-5 sm:p-7" aria-labelledby="notify-title">
          <h2 id="notify-title" className="text-xl font-bold">{fmt(t.gift.notifyTitle, { name: recipientFirst })}</h2>
          <p className="mt-1 text-[15px] text-muted-foreground">{t.gift.notifyText}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            {(["fr", "ar"] as const).map((l) => {
              const href = notice(l);
              return href ? (
                <a key={l} href={href} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center gap-2 rounded-full bg-success-strong px-5 font-semibold text-white">
                  <WhatsAppIcon className="size-5" /> {l === "fr" ? t.gift.notifyFr : t.gift.notifyAr}
                </a>
              ) : null;
            })}
          </div>
        </section>
      ) : null}

      {trackPath ? (
        <section className="rounded-xl bg-mist p-5 sm:p-7" aria-labelledby="track-title">
          <h2 id="track-title" className="text-xl font-bold">{t.gift.trackLinkTitle}</h2>
          <p className="mt-1 text-[15px] leading-7">{t.gift.trackLinkText}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href={`/suivi/${order.trackToken}`} className="inline-flex h-12 items-center rounded-full bg-night px-5 font-semibold text-night-foreground">{t.gift.openTracking}</Link>
            <CopyLink path={trackPath} className="inline-flex h-12 items-center gap-2 rounded-full border-2 border-night px-5 font-semibold" />
          </div>
        </section>
      ) : null}

      <section className="rounded-xl border p-4 sm:p-5">
        <ul className="divide-y">
          {order.items.map((it) => (
            <li key={it.id} className="flex items-center gap-3 py-2.5">
              <span className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-white">
                <StoreImage imageKey={it.imageKey} alt={it.name} fill sizes="48px" className="object-contain p-0.5" />
              </span>
              <span className="flex-1 text-sm">{it.name} <span className="text-muted-foreground">× {it.quantity}</span></span>
              <span className="text-sm font-semibold price whitespace-nowrap">{price(it.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <dl className="space-y-1.5 border-t pt-3 text-sm">
          <div className="flex justify-between gap-4"><dt>{t.cart.shipping}</dt><dd>{order.feeToConfirm ? t.cart.feeToConfirm : order.shippingFee ? price(order.shippingFee) : t.cart.free}</dd></div>
          <div className="flex justify-between gap-4 text-base font-bold">
            <dt>{gift ? (order.paymentMethod === "BANK_TRANSFER" ? t.gift.totalTransfer : t.gift.totalRecipient) : t.checkout.totalToPay}</dt>
            <dd className="price whitespace-nowrap">{price(order.total)}</dd>
          </div>
        </dl>
        <div className="mt-3 border-t pt-3 text-sm">
          <p className="font-semibold">{t.checkout.deliveryTo}</p>
          {/* The recipient's address and phone are not repeated here: they stay with the shop. */}
          <p className="text-muted-foreground">{gift ? `${order.fullName}, ${order.city}` : `${order.fullName}, ${order.address}, ${order.city}`}</p>
        </div>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button asChild className="h-12 rounded-full px-6"><Link href="/">{t.cart.continue}</Link></Button>
      </div>
      {settings.phone ? (
        <p className="flex items-center gap-2 text-sm">
          <Phone className="size-4" aria-hidden /> {t.checkout.question} <span dir="ltr">{settings.phone}</span>
        </p>
      ) : null}
    </div>
  );
}
