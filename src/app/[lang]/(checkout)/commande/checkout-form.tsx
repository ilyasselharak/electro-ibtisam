"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertTriangle, CheckCircle2, Gift, Landmark, Loader2, ShieldCheck, ShoppingBag, Truck, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { GiftTag } from "@/components/store/gift-tag";
import { OrderSummary } from "@/components/store/order-summary";
import { GiftModeSwitch } from "@/components/store/product-buy-box";
import { usePrice } from "@/components/store/price";
import { waHref } from "@/components/store/contact-links";
import { WhatsAppIcon } from "@/components/store/whatsapp-button";
import { cartSubtotal, useCart } from "@/hooks/use-cart";
import { useCartQuote } from "@/hooks/use-cart-quote";
import { useMounted } from "@/hooks/use-mounted";
import { Link, useI18n, useLocalePath } from "@/i18n/client";
import { serverError as translateError } from "@/i18n/server-errors";
import { fmt, plural } from "@/i18n/fmt";
import { createOrder } from "@/server/actions/checkout";
import type { DeliveryConfigData } from "@/server/queries/delivery";
import type { BankDetails } from "@convex/lib/settings";
import { BUYER_COUNTRIES, BUYER_COUNTRIES_AR, GIFT_MESSAGE_MAX, isBuyerPhone, MOROCCAN_PHONE, normalizePhone, RELATIONSHIPS } from "@convex/lib/gift";
import { MOROCCAN_CITIES } from "@/lib/constants";
import { cn } from "@/lib/utils";

const OTHER = "__other__";

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? <p id={id} className="text-xs font-medium text-destructive" role="alert">{message}</p> : null;
}

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return v;
}

/** Bank details as published in Admin → Paramètres (never pre-filled). */
export function BankBox({ bank, number }: { bank: BankDetails; number?: string }) {
  const { t } = useI18n();
  const rows = [
    [t.gift.holder, bank.holder],
    [t.gift.bank, bank.bankName],
    [t.gift.rib, bank.rib],
    [t.gift.iban, bank.iban],
    [t.gift.swift, bank.swift],
  ].filter((r): r is [string, string] => Boolean(r[1]));
  return (
    <div className="rounded-xl border-2 border-night bg-white p-4 text-[15px]">
      <p className="flex items-center gap-2 font-semibold"><Landmark className="size-5" aria-hidden /> {t.gift.transferDetails}</p>
      <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted-foreground">{k}</dt>
            <dd dir="ltr" className="break-all text-start font-medium rtl:text-right">{v}</dd>
          </div>
        ))}
      </dl>
      {bank.note ? <p className="mt-3 whitespace-pre-line text-sm">{bank.note}</p> : null}
      <p className="mt-3 text-sm font-medium">{number ? fmt(t.gift.transferRef, { number }) : t.gift.transferRefLater}</p>
    </div>
  );
}

type Props = {
  defaults: { fullName: string; email: string; phone: string };
  config: DeliveryConfigData;
  whatsapp: string;
  bank: BankDetails | null;
};

export function CheckoutForm({ defaults, config, whatsapp, bank }: Props) {
  const { t, locale } = useI18n();
  const price = usePrice();
  const router = useRouter();
  const lp = useLocalePath();
  const mounted = useMounted();
  const lines = useCart((s) => s.lines);
  const storedMode = useCart((s) => s.mode);
  const clear = useCart((s) => s.clear);
  const gift = (mounted ? storedMode : "gift") === "gift";
  const [pending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const zones = config.zones;
  const [citySelect, setCitySelect] = useState("");

  const schema = useMemo(
    () =>
      z
        .object({
          kind: z.enum(["SELF", "GIFT"]),
          fullName: z.string().trim().max(100),
          phone: z.string().trim(),
          email: z.string().trim().optional(),
          city: z.string().trim().min(2, t.checkout.errors.city).max(80),
          address: z.string().trim().min(8, t.checkout.errors.address).max(300),
          note: z.string().max(500).optional(),
          relationship: z.enum(RELATIONSHIPS).or(z.literal("")).optional(),
          message: z.string().max(GIFT_MESSAGE_MAX, t.gift.errors.message).optional(),
          messageLang: z.enum(["fr", "ar"]),
          hidePrices: z.boolean(),
          buyerName: z.string().trim().max(100).optional(),
          buyerPhone: z.string().trim().optional(),
          buyerEmail: z.string().trim().optional(),
          buyerCountry: z.string().optional(),
          payment: z.enum(["COD", "TRANSFER"]),
          website: z.string().optional(),
        })
        .superRefine((v, ctx) => {
          const add = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
          const email = z.email();
          if (!MOROCCAN_PHONE.test(normalizePhone(v.phone))) add("phone", v.kind === "GIFT" ? t.gift.errors.recipientPhone : t.checkout.errors.phone);
          if (v.kind === "SELF") {
            if (v.fullName.length < 3) add("fullName", t.checkout.errors.fullName);
            if (v.email && !email.safeParse(v.email).success) add("email", t.checkout.errors.email);
            return;
          }
          if (v.fullName.length < 2) add("fullName", t.gift.errors.recipientName);
          if ((v.buyerName ?? "").length < 2) add("buyerName", t.gift.errors.buyerName);
          if (!isBuyerPhone(normalizePhone(v.buyerPhone ?? ""))) add("buyerPhone", t.gift.errors.buyerPhone);
          if ((v.buyerCountry ?? "").length < 2) add("buyerCountry", t.gift.errors.country);
          if (v.buyerEmail && !email.safeParse(v.buyerEmail).success) add("buyerEmail", t.checkout.errors.email);
        }),
    [t],
  );
  type FormIn = z.input<typeof schema>;
  type FormOut = z.output<typeof schema>;

  const form = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(schema),
    defaultValues: {
      kind: "GIFT",
      fullName: "",
      phone: "",
      email: defaults.email,
      city: "",
      address: "",
      note: "",
      relationship: "",
      message: "",
      messageLang: locale,
      hidePrices: false,
      buyerName: defaults.fullName,
      buyerPhone: defaults.phone,
      buyerEmail: defaults.email,
      buyerCountry: "",
      payment: "COD",
      website: "",
    },
    mode: "onTouched",
  });
  const { errors } = form.formState;

  // The form follows the "À offrir / Pour moi" switch; a buyer's own details move to the right place.
  useEffect(() => {
    if (!mounted) return;
    form.setValue("kind", gift ? "GIFT" : "SELF");
    form.clearErrors();
    if (!gift && !form.getValues("fullName") && defaults.fullName) form.setValue("fullName", defaults.fullName);
    if (!gift && !form.getValues("phone") && defaults.phone) form.setValue("phone", defaults.phone);
  }, [gift, mounted, form, defaults]);

  const city = form.watch("city") ?? "";
  const payment = form.watch("payment");
  const message = form.watch("message") ?? "";
  const messageLang = form.watch("messageLang");
  const recipientName = form.watch("fullName") ?? "";
  const buyerName = form.watch("buyerName") ?? "";
  const debouncedCity = useDebounced(city.trim(), 250);
  const { data: quote, isFetching, isEmpty } = useCartQuote(debouncedCity);
  const d = quote?.delivery;
  const cityChosen = Boolean(d?.cityChosen);
  const codPossible = config.codEnabled && (!cityChosen || !d || d.cod);
  const transfer = gift && payment === "TRANSFER" && Boolean(bank);
  const blocked = cityChosen && d && !d.deliverable ? true : transfer ? false : !codPossible;

  // Cash on delivery unavailable but bank transfer published: offer the transfer.
  useEffect(() => {
    if (gift && bank && !codPossible && payment === "COD") form.setValue("payment", "TRANSFER");
    if ((!bank || !gift) && payment === "TRANSFER") form.setValue("payment", "COD");
  }, [gift, bank, codPossible, payment, form]);

  const waLink = () => {
    const text = fmt(t.checkout.whatsappCheckoutText, {
      city: city || "…",
      lines: lines.map((l) => `• ${l.name} x${l.quantity} : ${price(l.price * l.quantity)}`).join("\n"),
      total: price(cartSubtotal(lines)),
    });
    return waHref(whatsapp, text);
  };

  function onSubmit(v: FormOut) {
    if (blocked) return;
    setServerError(null);
    const items = lines.map((l) => ({ productId: l.productId, quantity: l.quantity }));
    startTransition(async () => {
      const res = await createOrder(
        v.kind === "GIFT"
          ? {
              kind: "GIFT",
              fullName: v.fullName,
              phone: normalizePhone(v.phone),
              city: v.city,
              address: v.address,
              note: v.note,
              relationship: v.relationship || undefined,
              message: v.message?.trim() || undefined,
              messageLang: v.messageLang,
              hidePrices: v.hidePrices,
              buyerName: v.buyerName ?? "",
              buyerPhone: v.buyerPhone ?? "",
              buyerEmail: v.buyerEmail ?? "",
              buyerCountry: v.buyerCountry ?? "",
              payment: transfer ? "TRANSFER" : "COD",
              items,
              website: v.website,
            }
          : { kind: "SELF", fullName: v.fullName, phone: normalizePhone(v.phone), email: v.email ?? "", city: v.city, address: v.address, note: v.note, items, website: v.website },
      );
      if (!res.ok) {
        setServerError(translateError(res.error, locale));
        if (res.fieldErrors) for (const [k, msg] of Object.entries(res.fieldErrors)) if (msg?.[0]) form.setError(k as keyof FormIn, { message: msg[0] });
        toast.error(translateError(res.error, locale));
        return;
      }
      clear();
      router.replace(lp(`/commande/confirmation/${res.data.number}`));
    });
  }

  if (!mounted) return <div className="h-96" aria-busy />;

  if (isEmpty) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-xl bg-mist p-10 text-center">
        <ShoppingBag className="size-10 text-muted-foreground" aria-hidden />
        <p className="text-lg font-semibold">{t.checkout.emptyCart}</p>
        <Button asChild className="h-12 rounded-full px-6"><Link href="/idees-cadeaux">{t.cart.discover}</Link></Button>
      </div>
    );
  }

  const eta = d?.eta ? (d.eta.min === d.eta.max ? plural(locale, d.eta.min, t.checkout.sameDays) : plural(locale, d.eta.max, t.checkout.days, { min: d.eta.min, max: d.eta.max })) : null;
  const field = "h-13 rounded-full text-base md:text-base";
  const ltrField = cn(field, "text-start rtl:text-right");
  const submitLabel = pending ? t.checkout.placing : gift ? t.gift.place : t.checkout.place;
  const section = "space-y-5 border-t-2 border-night pt-5";
  const h2 = "text-xl font-bold";
  const totalLabel = gift ? (transfer ? t.gift.totalTransfer : t.gift.totalRecipient) : undefined;

  const cityField = (
    <div className="space-y-1.5">
      <Label htmlFor={zones.length ? "city-select" : "city"}>{t.checkout.city} *</Label>
      {zones.length ? (
        <>
          <select
            id="city-select"
            value={citySelect}
            onChange={(e) => {
              setCitySelect(e.target.value);
              form.setValue("city", e.target.value === OTHER ? "" : e.target.value, { shouldValidate: e.target.value !== OTHER, shouldTouch: true });
            }}
            className={cn("w-full border border-input bg-background px-3 shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50", field)}
            aria-invalid={!!errors.city}
            aria-describedby="err-city"
          >
            <option value="" disabled>{t.checkout.cityPlaceholder}</option>
            {zones.map((z) => <option key={z.city} value={z.city}>{locale === "ar" && z.cityAr ? z.cityAr : z.city}</option>)}
            {config.acceptUnlistedCities ? <option value={OTHER}>{t.checkout.otherCity}</option> : null}
          </select>
          {citySelect === OTHER ? <Input id="city" autoComplete="address-level2" placeholder={t.checkout.cityOther} aria-label={t.checkout.cityOther} className={cn(field, "mt-2")} aria-invalid={!!errors.city} {...form.register("city")} /> : null}
        </>
      ) : (
        <>
          <Input id="city" list="cities" autoComplete={gift ? "off" : "address-level2"} placeholder={t.checkout.cityPlaceholder} className={field} aria-invalid={!!errors.city} aria-describedby="err-city" {...form.register("city")} />
          <datalist id="cities">{MOROCCAN_CITIES.map((c) => <option key={c} value={c} />)}</datalist>
        </>
      )}
      <FieldError id="err-city" message={errors.city?.message} />
      <div aria-live="polite" className="pt-1 text-sm">
        {!cityChosen ? (
          <p className="flex items-center gap-2 text-muted-foreground"><Truck className="size-4 shrink-0" aria-hidden /> {t.checkout.pickCity}</p>
        ) : d && !d.deliverable ? (
          <p className="flex items-start gap-2 text-destructive"><AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> {t.checkout.deliveryUnavailable}</p>
        ) : quote && quote.shippingFee !== null ? (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <CheckCircle2 className="size-4 shrink-0 text-success" aria-hidden />
            <span className="font-medium">{!d?.feeKnown ? t.checkout.feeByPhone : quote.shippingFee === 0 ? t.checkout.deliveryFree : fmt(t.checkout.deliveryFee, { fee: price(quote.shippingFee) })}</span>
            {eta ? <span className="text-muted-foreground">{fmt(t.checkout.deliveryTime, { time: eta })}</span> : null}
          </p>
        ) : null}
      </div>
    </div>
  );

  const addressFields = (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="address">{gift ? t.gift.recipientAddress : t.checkout.address} *</Label>
        <Textarea id="address" rows={2} autoComplete={gift ? "off" : "street-address"} placeholder={t.checkout.addressPlaceholder} className="rounded-xl text-base md:text-base" aria-invalid={!!errors.address} aria-describedby="err-address" {...form.register("address")} />
        <FieldError id="err-address" message={errors.address?.message} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="note">{t.checkout.note}</Label>
        <Textarea id="note" rows={2} placeholder={t.checkout.notePlaceholder} className="rounded-xl text-base md:text-base" {...form.register("note")} />
      </div>
    </>
  );

  const unavailable = (
    <div className="space-y-3 rounded-xl bg-mist p-4 text-[15px]">
      <p className="flex items-start gap-2"><AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> {!config.codEnabled ? t.checkout.noPayment : d && !d.deliverable ? t.checkout.deliveryUnavailable : t.checkout.codUnavailable}</p>
      {waLink() ? (
        <Button asChild className="h-11 rounded-full bg-success-strong text-white hover:bg-success-strong/90">
          <a href={waLink()!} target="_blank" rel="noopener noreferrer"><WhatsAppIcon className="size-5" /> {t.checkout.orderWhatsappInstead}</a>
        </Button>
      ) : null}
    </div>
  );

  const radio = (value: "COD" | "TRANSFER", title: string, text: string, Icon: typeof Wallet, disabled?: boolean) => (
    <label className={cn("flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring", payment === value ? "border-night bg-mist" : "border-border", disabled && "cursor-not-allowed opacity-50")}>
      <input type="radio" value={value} disabled={disabled} className="mt-1 size-4 accent-[var(--night)]" {...form.register("payment")} />
      <Icon className="mt-0.5 size-6 shrink-0" aria-hidden />
      <span><span className="block font-semibold">{title}</span><span className="block text-sm text-muted-foreground">{text}</span></span>
    </label>
  );

  return (
    <form id="checkout-form" onSubmit={form.handleSubmit(onSubmit, () => toast.error(t.checkout.errors.fix))} noValidate className="grid grid-cols-[minmax(0,1fr)] gap-6 pb-28 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-10 lg:pb-0">
      <div className="space-y-10">
        <GiftModeSwitch className="max-w-md" />

        {gift ? (
          <>
            <section className={section} aria-labelledby="sec-recipient">
              <h2 id="sec-recipient" className={h2}>{t.gift.recipientTitle}</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="fullName">{t.gift.recipientName} *</Label>
                  <Input id="fullName" autoComplete="off" className={field} aria-invalid={!!errors.fullName} aria-describedby="err-fullName" {...form.register("fullName")} />
                  <FieldError id="err-fullName" message={errors.fullName?.message} />
                </div>
                <fieldset className="space-y-2 sm:col-span-2">
                  <legend className="text-sm font-medium">{t.gift.relationshipLabel}</legend>
                  <div className="flex flex-wrap gap-2">
                    {RELATIONSHIPS.map((r) => (
                      <label key={r} className="cursor-pointer has-[:focus-visible]:rounded-full has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring">
                        <input type="radio" value={r} className="peer sr-only" {...form.register("relationship")} />
                        <span className="inline-flex min-h-11 items-center rounded-full border-2 border-night px-4 text-[15px] font-medium peer-checked:bg-night peer-checked:text-night-foreground">{t.gift.relationships[r]}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="phone">{t.gift.recipientPhone} *</Label>
                  <Input id="phone" type="tel" inputMode="tel" dir="ltr" autoComplete="off" placeholder="06 12 34 56 78" className={ltrField} aria-invalid={!!errors.phone} aria-describedby="hint-phone err-phone" {...form.register("phone")} />
                  {errors.phone ? <FieldError id="err-phone" message={errors.phone.message} /> : <p id="hint-phone" className="text-xs text-muted-foreground">{t.gift.recipientPhoneHint}</p>}
                </div>
              </div>
              {cityField}
              {addressFields}
            </section>

            <section className={section} aria-labelledby="sec-card">
              <h2 id="sec-card" className={h2}>{t.gift.cardTitle}</h2>
              <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <div className="space-y-3">
                  <Label htmlFor="message" className="sr-only">{t.gift.cardTitle}</Label>
                  <Textarea
                    id="message"
                    rows={4}
                    maxLength={GIFT_MESSAGE_MAX}
                    dir={messageLang === "ar" ? "rtl" : "ltr"}
                    lang={messageLang}
                    placeholder={t.gift.cardPlaceholder}
                    className="rounded-xl text-base md:text-base"
                    aria-describedby="hint-message count-message err-message"
                    {...form.register("message")}
                  />
                  <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
                    <p id="hint-message">{fmt(t.gift.cardHint, { max: GIFT_MESSAGE_MAX })}</p>
                    <p id="count-message" aria-live="polite">{fmt(t.gift.cardLeft, { n: GIFT_MESSAGE_MAX - message.length })}</p>
                  </div>
                  <FieldError id="err-message" message={errors.message?.message} />
                  <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <legend className="mb-1 text-sm font-medium">{t.gift.cardLang}</legend>
                    {(["fr", "ar"] as const).map((l) => (
                      <label key={l} className="inline-flex min-h-11 cursor-pointer items-center gap-2">
                        <input type="radio" value={l} className="size-4 accent-[var(--night)]" {...form.register("messageLang")} />
                        <span lang={l}>{l === "fr" ? "Français" : "العربية"}</span>
                      </label>
                    ))}
                  </fieldset>
                </div>
                <div className="px-2 sm:px-0">
                  <p className="mb-7 text-sm font-medium">{t.gift.previewTitle}</p>
                  <GiftTag
                    to={fmt(t.gift.previewTo, { name: recipientName.trim() || "…" })}
                    message={message.trim() || null}
                    placeholder={t.gift.previewEmpty}
                    from={buyerName.trim() ? fmt(t.gift.previewFrom, { name: buyerName.trim() }) : null}
                    messageLang={messageLang}
                  />
                </div>
              </div>
              <label className="flex cursor-pointer items-start gap-3">
                <input type="checkbox" className="mt-1 size-4.5 accent-[var(--night)]" aria-describedby="hint-hide" {...form.register("hidePrices")} />
                <span>
                  <span className="block font-medium">{t.gift.hidePrices}</span>
                  {!transfer ? <span id="hint-hide" className="block text-sm text-muted-foreground">{t.gift.hidePricesCod}</span> : null}
                </span>
              </label>
            </section>

            <section className={section} aria-labelledby="sec-buyer">
              <h2 id="sec-buyer" className={h2}>{t.gift.buyerTitle}</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="buyerName">{t.gift.buyerName} *</Label>
                  <Input id="buyerName" autoComplete="name" className={field} aria-invalid={!!errors.buyerName} aria-describedby="err-buyerName" {...form.register("buyerName")} />
                  <FieldError id="err-buyerName" message={errors.buyerName?.message} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="buyerPhone">{t.gift.buyerPhone} *</Label>
                  <Input id="buyerPhone" type="tel" inputMode="tel" dir="ltr" autoComplete="tel" placeholder="+33 6 12 34 56 78" className={ltrField} aria-invalid={!!errors.buyerPhone} aria-describedby="hint-buyerPhone err-buyerPhone" {...form.register("buyerPhone")} />
                  {errors.buyerPhone ? <FieldError id="err-buyerPhone" message={errors.buyerPhone.message} /> : <p id="hint-buyerPhone" className="text-xs text-muted-foreground">{t.gift.buyerPhoneHint}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="buyerCountry">{t.gift.buyerCountry} *</Label>
                  <select id="buyerCountry" className={cn("w-full border border-input bg-background px-3 shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50", field)} aria-invalid={!!errors.buyerCountry} aria-describedby="err-buyerCountry" {...form.register("buyerCountry")}>
                    <option value="" disabled>{t.gift.countryPlaceholder}</option>
                    {BUYER_COUNTRIES.map((c) => <option key={c} value={c}>{locale === "ar" ? BUYER_COUNTRIES_AR[c] : c}</option>)}
                  </select>
                  <FieldError id="err-buyerCountry" message={errors.buyerCountry?.message} />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="buyerEmail">{t.gift.buyerEmail}</Label>
                  <Input id="buyerEmail" type="email" dir="ltr" autoComplete="email" className={ltrField} aria-invalid={!!errors.buyerEmail} aria-describedby="err-buyerEmail" {...form.register("buyerEmail")} />
                  <FieldError id="err-buyerEmail" message={errors.buyerEmail?.message} />
                </div>
              </div>
            </section>

            <section className="space-y-3 border-t-2 border-night pt-5" aria-labelledby="sec-payment">
              <h2 id="sec-payment" className={h2}>{t.gift.whoPays}</h2>
              {d && cityChosen && !d.deliverable ? (
                unavailable
              ) : (
                <div className="grid gap-3" role="radiogroup" aria-labelledby="sec-payment">
                  {codPossible ? radio("COD", t.gift.payRecipient, t.gift.payRecipientText, Wallet) : null}
                  {bank ? radio("TRANSFER", t.gift.payTransfer, t.gift.payTransferText, Landmark) : null}
                  {!codPossible && !bank ? unavailable : null}
                  {transfer && bank ? <BankBox bank={bank} /> : null}
                </div>
              )}
            </section>
          </>
        ) : (
          <>
            <section className={section} aria-labelledby="sec-contact">
              <h2 id="sec-contact" className={h2}>{t.checkout.contact}</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="fullName">{t.checkout.fullName} *</Label>
                  <Input id="fullName" autoComplete="name" className={field} aria-invalid={!!errors.fullName} aria-describedby="err-fullName" {...form.register("fullName")} />
                  <FieldError id="err-fullName" message={errors.fullName?.message} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="phone">{t.checkout.phone} *</Label>
                  <Input id="phone" type="tel" inputMode="tel" dir="ltr" autoComplete="tel" placeholder="06 12 34 56 78" className={ltrField} aria-invalid={!!errors.phone} aria-describedby="hint-phone err-phone" {...form.register("phone")} />
                  {errors.phone ? <FieldError id="err-phone" message={errors.phone.message} /> : <p id="hint-phone" className="text-xs text-muted-foreground">{t.checkout.phoneHint}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="email">{t.checkout.email}</Label>
                  <Input id="email" type="email" dir="ltr" autoComplete="email" className={ltrField} aria-invalid={!!errors.email} aria-describedby="err-email" {...form.register("email")} />
                  <FieldError id="err-email" message={errors.email?.message} />
                </div>
              </div>
            </section>
            <section className={section} aria-labelledby="sec-delivery">
              <h2 id="sec-delivery" className={h2}>{t.checkout.delivery}</h2>
              <div className="grid gap-4">
                {cityField}
                {addressFields}
              </div>
            </section>
            <section className="space-y-3 border-t-2 border-night pt-5" aria-labelledby="sec-payment">
              <h2 id="sec-payment" className={h2}>{t.checkout.payment}</h2>
              {!blocked ? (
                <div className="flex items-start gap-3 rounded-xl border-2 border-night bg-mist p-4">
                  <Wallet className="mt-0.5 size-6 shrink-0" aria-hidden />
                  <div>
                    <p className="font-semibold">{t.checkout.codLabel}</p>
                    <p className="text-sm text-muted-foreground">{t.checkout.codText}</p>
                  </div>
                </div>
              ) : (
                unavailable
              )}
            </section>
          </>
        )}
        {/* Honeypot: real users never fill it */}
        <input type="text" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden {...form.register("website")} />
      </div>

      <aside className="lg:sticky lg:top-6 lg:self-start" aria-labelledby="sec-summary">
        <div className="space-y-5 rounded-xl bg-mist p-5 sm:p-7">
          <h2 id="sec-summary" className="flex flex-wrap items-center gap-x-2 text-xl font-bold">
            {gift ? <Gift className="size-5" aria-hidden /> : null}
            {gift ? t.gift.cartGift : t.checkout.summary} <span className="text-sm font-normal text-muted-foreground">({plural(locale, lines.reduce((s, l) => s + l.quantity, 0), t.checkout.items)})</span>
          </h2>
          <OrderSummary quote={quote} loading={isFetching} totalLabel={totalLabel} />
          {serverError ? <p className="rounded-md bg-destructive/10 p-3 text-sm font-medium text-destructive" role="alert">{serverError}</p> : null}
          <Button type="submit" disabled={pending || blocked || !quote?.lines.length} className={cn("hidden h-14 w-full rounded-full text-base font-semibold lg:flex", gift && "bg-sun text-night hover:bg-sun-strong")}>
            {pending ? <Loader2 className="animate-spin" /> : gift ? <Gift aria-hidden /> : null} {submitLabel}
          </Button>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li className="flex items-start gap-2"><ShieldCheck className="size-4 shrink-0 text-success" aria-hidden /> {t.checkout.callConfirm}</li>
            {!gift ? <li className="flex items-start gap-2"><Wallet className="size-4 shrink-0 text-success" aria-hidden /> {t.checkout.noOnlinePayment}</li> : null}
          </ul>
          <p className="text-xs text-muted-foreground"><Link href="/conditions-generales" className="underline">{t.checkout.terms}</Link></p>
        </div>
      </aside>

      {/* Mobile: total and confirm always reachable */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-muted-foreground">{totalLabel ?? (quote?.shippingFee !== null && quote ? t.checkout.total : t.cart.subtotal)}</p>
            <p className="font-heading text-lg font-bold price whitespace-nowrap">{quote ? price(quote.total) : "…"}</p>
          </div>
          <Button type="submit" disabled={pending || blocked || !quote?.lines.length} className={cn("h-12 shrink-0 rounded-full px-6 text-base max-[359px]:px-4 max-[359px]:text-[15px]", gift && "bg-sun text-night hover:bg-sun-strong")}>
            {pending ? <Loader2 className="animate-spin" /> : null} {submitLabel}
          </Button>
        </div>
      </div>
    </form>
  );
}
