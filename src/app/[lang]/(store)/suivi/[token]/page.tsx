import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { StoreImage } from "@/components/shared/store-image";
import { GiftTag } from "@/components/store/gift-tag";
import { api } from "@convex/_generated/api";
import { TRACK_TOKEN } from "@convex/lib/gift";
import { fmt } from "@/i18n/fmt";
import { LANG_TAG } from "@/i18n/config";
import { getDictionary, getLocale } from "@/i18n/server";
import { publicQuery } from "@/lib/convex";
import { cn } from "@/lib/utils";

// Private page: reachable only with the 43-character token of the order, never indexed or cached.
export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return { title: t.gift.trackMetaTitle, robots: { index: false, follow: false }, referrer: "no-referrer" };
}

export default async function TrackingPage({ params }: PageProps<"/[lang]/suivi/[token]">) {
  await connection();
  const { token } = await params;
  if (!TRACK_TOKEN.test(token)) notFound();
  const order = await publicQuery(api.orders.trackByToken, { token });
  if (!order) notFound();
  const locale = await getLocale();
  const t = await getDictionary(locale);
  const gift = order.kind === "GIFT";
  const date = (ms: number) => new Intl.DateTimeFormat(LANG_TAG[locale], { dateStyle: "medium" }).format(new Date(ms));
  const reached = (s: string) => order.events.find((e) => e.status === s)?.createdAt ?? null;
  const transfer = order.paymentMethod === "BANK_TRANSFER";
  const stopped = order.status === "CANCELLED" || order.status === "RETURNED";

  const steps = [
    { label: t.gift.stepReceived, at: order.createdAt, done: true },
    ...(transfer ? [{ label: order.paymentStatus === "AWAITING_TRANSFER" ? t.gift.waitingTransfer : t.gift.stepTransfer, at: null, done: order.paymentStatus !== "AWAITING_TRANSFER" }] : []),
    { label: t.gift.stepConfirmed, at: reached("CONFIRMED"), done: ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"].includes(order.status) },
    { label: t.gift.stepShipped, at: reached("SHIPPED"), done: ["SHIPPED", "DELIVERED"].includes(order.status) },
    { label: t.gift.stepDelivered, at: reached("DELIVERED"), done: order.status === "DELIVERED" },
  ];

  return (
    <div className="container-page max-w-3xl space-y-8 py-8 sm:py-12">
      <header>
        <h1 className="display text-[2rem] sm:text-[2.8rem]">{gift ? fmt(t.gift.trackGiftTitle, { name: order.recipientFirstName }) : t.gift.trackSelfTitle}</h1>
        <p className="mt-2 text-muted-foreground">{fmt(t.gift.trackOrder, { number: order.number, date: date(order.createdAt) })}</p>
        <p className="mt-1 font-medium">{fmt(t.gift.trackTo, { city: order.city })}</p>
      </header>

      {stopped ? (
        <p className="rounded-xl bg-mist p-5 font-medium">{order.status === "CANCELLED" ? t.gift.cancelled : t.gift.returned}</p>
      ) : (
        <ol className="grid gap-4 sm:grid-cols-[repeat(auto-fit,minmax(0,1fr))]" aria-label={t.gift.trackMetaTitle}>
          {steps.map((s) => (
            <li key={s.label} className={cn("flex items-center gap-3 sm:flex-col sm:items-start", !s.done && "opacity-55")} aria-current={undefined}>
              <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-night", s.done && "bg-night text-night-foreground")}>{s.done ? <Check className="size-5" aria-hidden /> : null}</span>
              <span>
                <span className="block font-semibold">{s.label}</span>
                {s.at ? <span className="block text-sm text-muted-foreground">{date(s.at)}</span> : null}
              </span>
            </li>
          ))}
        </ol>
      )}

      {order.status === "DELIVERED" && (order.photoUrl || order.thankYouNote) ? (
        <section className="space-y-5 rounded-xl bg-sky p-5 sm:p-7" aria-labelledby="smile-title">
          <h2 id="smile-title" className="display text-[1.6rem] sm:text-[2rem]">{order.photoUrl ? t.gift.smileTitle : t.gift.deliveredText}</h2>
          {order.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- private Convex storage URL, not for the image optimiser
            <img src={order.photoUrl} alt={t.gift.smileAlt} className="max-h-[70vh] w-full rounded-xl bg-white object-contain" />
          ) : null}
          {order.thankYouNote ? (
            <blockquote>
              <p className="font-semibold">{fmt(t.gift.thanksTitle, { name: order.recipientFirstName })}</p>
              <p className="mt-1 whitespace-pre-line text-lg leading-8">{order.thankYouNote}</p>
            </blockquote>
          ) : null}
        </section>
      ) : null}

      {gift && order.message ? (
        <section aria-labelledby="card-title" className="pt-6">
          <h2 id="card-title" className="mb-8 text-xl font-bold">{t.gift.yourCard}</h2>
          <GiftTag className="max-w-md" to={fmt(t.gift.previewTo, { name: order.recipientFirstName })} message={order.message} messageLang={order.messageLang} />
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
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
