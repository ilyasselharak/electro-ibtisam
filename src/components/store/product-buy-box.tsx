"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Gift, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AddToCartButton } from "@/components/store/add-to-cart-button";
import { QuantityStepper } from "@/components/store/cart-sheet";
import { usePrice } from "@/components/store/price";
import { waHref as waLink } from "@/components/store/contact-links";
import { WhatsAppIcon } from "@/components/store/whatsapp-button";
import { useCart, type CartLine, type CartMode } from "@/hooks/use-cart";
import { useMounted } from "@/hooks/use-mounted";
import { useI18n, useLocalePath } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import { cn } from "@/lib/utils";

type Props = { product: Omit<CartLine, "quantity">; whatsapp: string; url: string };

/** "À offrir" or "Pour moi": the choice belongs to the whole order, so it lives in the cart. */
export function GiftModeSwitch({ className }: { className?: string }) {
  const { t } = useI18n();
  const mounted = useMounted();
  const stored = useCart((s) => s.mode);
  const setMode = useCart((s) => s.setMode);
  const mode: CartMode = mounted ? stored : "gift";
  const option = (value: CartMode, label: string, Icon: typeof Gift) => (
    <label
      className={cn(
        "relative flex min-h-13 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full px-4 text-[15px] font-semibold transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
        mode === value ? (value === "gift" ? "bg-sun text-night" : "bg-night text-night-foreground") : "text-foreground hover:bg-sky",
      )}
    >
      <input type="radio" name="gift-mode" value={value} checked={mode === value} onChange={() => setMode(value)} className="sr-only" />
      <Icon className="size-5" aria-hidden /> {label}
    </label>
  );
  return (
    <fieldset className={className}>
      <legend className="mb-2 text-sm font-medium">{t.gift.modeLabel}</legend>
      <div className="flex gap-1 rounded-full border-2 border-night bg-white p-1">
        {option("gift", t.gift.modeGift, Gift)}
        {option("self", t.gift.modeSelf, User)}
      </div>
      <p className="mt-2 text-sm text-muted-foreground" aria-live="polite">{mode === "gift" ? t.gift.giftHint : t.gift.selfHint}</p>
    </fieldset>
  );
}

export function ProductBuyBox({ product, whatsapp, url }: Props) {
  const { t } = useI18n();
  const price = usePrice();
  const [qty, setQty] = useState(1);
  const router = useRouter();
  const lp = useLocalePath();
  const mounted = useMounted();
  const add = useCart((s) => s.add);
  const setOpen = useCart((s) => s.setOpen);
  const stored = useCart((s) => s.mode);
  const gift = (mounted ? stored : "gift") === "gift";
  const outOfStock = product.maxQuantity <= 0;

  function buyNow() {
    add(product, qty);
    setOpen(false);
    router.push(lp("/commande"));
  }

  const waHref = (q: number) =>
    waLink(
      whatsapp,
      outOfStock ? fmt(t.product.whatsappQuestion, { name: product.name, url }) : fmt(t.product.whatsappOrderText, { name: product.name, qty: q, total: price(product.price * q), url }),
    );
  const wa = waHref(qty);
  const primary = gift ? t.gift.offerNow : t.product.buyNow;

  return (
    <>
      <div className="space-y-3">
        {!outOfStock ? (
          <>
            <GiftModeSwitch />
            <Button type="button" onClick={buyNow} className={cn("h-14 w-full rounded-full text-base font-semibold", gift ? "bg-sun text-night hover:bg-sun-strong" : "bg-night text-night-foreground hover:bg-brand-strong")}>
              {gift ? <Gift aria-hidden /> : null} {primary}
            </Button>
            <div className="flex items-center gap-2.5">
              <QuantityStepper value={qty} max={product.maxQuantity} onChange={setQty} />
              <AddToCartButton product={product} quantity={qty} className="flex-1 border-2 border-night bg-white text-night hover:bg-mist" />
            </div>
          </>
        ) : (
          <div className="flex items-center gap-2.5">
            <AddToCartButton product={product} className="flex-1" />
          </div>
        )}
        {wa ? (
          <a href={wa} target="_blank" rel="noopener noreferrer" className="flex h-12 items-center justify-center gap-2 rounded-full text-base font-semibold text-success-strong hover:bg-mist">
            <WhatsAppIcon className="size-5" /> {outOfStock ? t.product.askWhatsapp : t.product.orderWhatsapp}
          </a>
        ) : null}
      </div>

      {/* Sticky purchase bar on mobile (the floating WhatsApp bubble hides while it is present). */}
      {!outOfStock ? (
        <div className="has-sticky-cta fixed inset-x-0 bottom-0 z-40 border-t bg-background p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs text-muted-foreground">{product.name}</p>
              <p className="price text-lg font-bold">{price(product.price)}</p>
            </div>
            <Button type="button" onClick={buyNow} className={cn("h-12 shrink-0 rounded-full px-5 text-base font-semibold", gift ? "bg-sun text-night hover:bg-sun-strong" : "")}>
              {gift ? <Gift aria-hidden /> : null} {gift ? t.gift.offerShort : t.product.buyNow}
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
}
