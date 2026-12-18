import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowLeft, Gift, Globe, Mail, MapPin, MessageCircle, Phone, User } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StoreImage } from "@/components/shared/store-image";
import { OrderStatusBadge } from "@/components/admin/order-status-badge";
import { getAdminOrder } from "@/server/queries/admin";
import { requireStaffPage } from "@/lib/session";
import { formatPrice } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { ORDER_TRANSITIONS } from "@/lib/constants";
import { OrderActions, OrderNoteForm, CustomerEditDialog } from "./order-actions";
import { AftercarePanel, PrintCardButton, TransferReceivedButton } from "./gift-panel";
import { recipientNotice, waLink, waNumber } from "@convex/lib/gift";
import { getSettings } from "@/server/queries/settings";

const RELATION: Record<string, string> = { MAMAN: "Maman", PAPA: "Papa", PARENTS: "Parents", FRATRIE: "Frère ou sœur", AUTRE: "Autre" };

export const metadata = { title: "Commande" };

export default async function OrderDetailPage({ params }: PageProps<"/[lang]/admin/orders/[id]">) {
  await requireStaffPage();
  const { id } = await params;
  const [order, settings] = await Promise.all([getAdminOrder(id), getSettings()]);
  if (!order) notFound();
  const waPhone = waNumber(order.phone);
  const gift = order.kind === "GIFT";
  const awaiting = order.paymentStatus === "AWAITING_TRANSFER";
  const transfer = order.paymentMethod === "BANK_TRANSFER";
  const payLabel = transfer
    ? `Virement de l'acheteur (${awaiting ? "en attente de virement" : order.paymentStatus === "PAID" ? "reçu" : order.paymentStatus === "REFUNDED" ? "remboursé" : "non payé"})`
    : `Paiement à la livraison${gift ? " par le destinataire" : ""} (${order.paymentStatus === "PAID" ? "payée" : order.paymentStatus === "REFUNDED" ? "remboursée" : "non payée"})`;
  const notice = (lang: "fr" | "ar") =>
    gift
      ? waLink(order.phone, recipientNotice(lang, { recipientName: order.fullName, buyerName: order.buyer?.name ?? "", city: order.city, recipientPays: !transfer, total: formatPrice(order.total, lang), store: settings.storeName, fromShop: true }))
      : null;

  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/admin/orders" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Commandes</Link>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-mono text-2xl font-bold">{order.number}</h1>
            <OrderStatusBadge status={order.status} />
            {gift ? <span className="inline-flex items-center gap-1 rounded-full bg-sun px-2.5 py-0.5 text-xs font-semibold text-night"><Gift className="size-3.5" aria-hidden /> Cadeau</span> : null}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">Passée le {formatDate(order.createdAt, { dateStyle: "full", timeStyle: "short" })}</p>
          <p className="text-sm font-medium">{payLabel}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {awaiting ? <TransferReceivedButton orderId={order.id} /> : null}
          <OrderActions orderId={order.id} allowed={awaiting ? ORDER_TRANSITIONS[order.status].filter((s) => s === "CANCELLED") : ORDER_TRANSITIONS[order.status]} />
        </div>
      </div>

      {order.feeToConfirm ? <p className="mb-4 flex items-start gap-2 rounded-lg bg-amber-100 p-3 text-sm text-amber-950"><AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> Aucun frais de livraison n&apos;était fixé pour cette ville au moment de la commande : confirmez les frais par téléphone (le total ne les inclut pas).</p> : null}
      {awaiting ? <p className="mb-4 flex items-start gap-2 rounded-lg bg-amber-100 p-3 text-sm text-amber-950"><AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> En attente de virement : vérifiez la réception sur le compte (référence {order.number}) avant de confirmer la commande.</p> : null}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          {gift ? (
            <Card>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
                <CardTitle>Carte à joindre au colis</CardTitle>
                {order.gift?.message ? <PrintCardButton to={`Pour ${order.fullName}`} message={order.gift.message} lang={order.gift.messageLang ?? "fr"} /> : null}
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {order.gift?.message ? (
                  <p dir={order.gift.messageLang === "ar" ? "rtl" : "ltr"} lang={order.gift.messageLang ?? "fr"} className="whitespace-pre-line rounded-lg bg-sun/30 p-4 font-heading text-lg leading-8">{order.gift.message}</p>
                ) : (
                  <p className="text-muted-foreground">Pas de message : aucune carte à écrire.</p>
                )}
                <ul className="space-y-1">
                  {order.gift?.relationship ? <li>Lien : <strong>{RELATION[order.gift.relationship]}</strong> de l&apos;acheteur</li> : null}
                  <li>{order.gift?.hidePrices ? <strong>Ne pas mettre les prix des articles dans le colis.</strong> : "Prix des articles : peuvent figurer dans le colis."}</li>
                  {!transfer ? <li>Montant à encaisser auprès du destinataire : <strong>{formatPrice(order.total)}</strong></li> : null}
                </ul>
              </CardContent>
            </Card>
          ) : null}
          <Card>
            <CardHeader><CardTitle>Articles</CardTitle></CardHeader>
            <CardContent>
              <ul className="divide-y">
                {order.items.map((it) => (
                  <li key={it.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 sm:flex-nowrap">
                    <span className="relative size-14 shrink-0 overflow-hidden rounded-lg border bg-white">
                      <StoreImage imageKey={it.imageKey} alt={it.name} fill sizes="56px" className="object-contain p-1" />
                    </span>
                    <div className="min-w-0 flex-1">
                      {it.product ? <Link href={`/admin/products/${it.productId}`} className="line-clamp-2 font-medium hover:underline">{it.name}</Link> : <span className="line-clamp-2 font-medium">{it.name}</span>}
                      <p className="text-xs text-muted-foreground">SKU {it.sku}{it.product ? ` · stock actuel ${it.product.stock}` : ""}</p>
                    </div>
                    <div className="flex w-full items-center justify-between gap-4 whitespace-nowrap ps-18 sm:w-auto sm:ps-0">
                      <span className="price text-sm text-muted-foreground">{formatPrice(it.unitPrice)} × {it.quantity}</span>
                      <span className="price min-w-20 text-end font-semibold">{formatPrice(it.lineTotal)}</span>
                    </div>
                  </li>
                ))}
              </ul>
              <dl className="mt-3 space-y-1.5 border-t pt-4 text-sm">
                <div className="flex justify-between"><dt className="text-muted-foreground">Sous-total</dt><dd className="tabular-nums">{formatPrice(order.subtotal)}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Livraison</dt><dd className="tabular-nums">{order.shippingFee ? formatPrice(order.shippingFee) : "Gratuite"}</dd></div>
                <div className="flex justify-between text-base font-bold"><dt>{transfer ? "Total (payé par virement)" : "Total à encaisser"}</dt><dd className="tabular-nums">{formatPrice(order.total)}</dd></div>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Historique</CardTitle></CardHeader>
            <CardContent className="space-y-5">
              <OrderNoteForm orderId={order.id} />
              <ol className="relative space-y-4 border-s ps-5">
                {order.events.map((e) => (
                  <li key={e.id} className="relative">
                    <span className="absolute -start-[25px] top-1.5 size-2.5 rounded-full bg-primary ring-4 ring-card" />
                    <div className="flex flex-wrap items-center gap-2">
                      {e.status ? <OrderStatusBadge status={e.status} /> : null}
                      <span className="text-sm">{e.message}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">{formatDate(e.createdAt, { dateStyle: "medium", timeStyle: "short" })}{e.user ? ` · ${e.user.name}` : ""}</p>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-3">
              <CardTitle>{gift ? "Destinataire (livraison)" : "Client"}</CardTitle>
              <CustomerEditDialog orderId={order.id} initial={{ fullName: order.fullName, phone: order.phone, city: order.city, address: order.address, internalNote: order.internalNote ?? "" }} />
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p className="flex items-center gap-2.5"><User className="size-4 text-muted-foreground" /> {order.fullName}</p>
              <p className="flex items-center gap-2.5"><Phone className="size-4 text-muted-foreground" /> <a href={`tel:${order.phone}`} className="font-mono text-brand-strong hover:underline">{order.phone}</a></p>
              <p className="flex items-start gap-2.5"><MapPin className="mt-0.5 size-4 text-muted-foreground" /> <span>{order.address}<br /><strong>{order.city}</strong></span></p>
              {order.email ? <p className="text-muted-foreground">{order.email}</p> : null}
              {order.user ? <p className="text-xs text-muted-foreground">Compte : {order.user.email}</p> : <p className="text-xs text-muted-foreground">Commande invité</p>}
              <div className="flex gap-2 pt-2">
                <a href={`tel:${order.phone}`} className="flex flex-1 items-center justify-center gap-2 rounded-lg border py-2 text-sm font-medium hover:bg-muted"><Phone className="size-4" /> Appeler</a>
                {!gift ? <a href={`https://wa.me/${waPhone}?text=${encodeURIComponent(`Bonjour ${order.fullName}, ${settings.storeName} vous contacte au sujet de votre commande ${order.number}.`)}`} target="_blank" rel="noopener noreferrer" className="flex flex-1 items-center justify-center gap-2 rounded-lg border py-2 text-sm font-medium text-[#0d6649] hover:bg-muted"><MessageCircle className="size-4" /> WhatsApp</a> : null}
              </div>
              {gift ? (
                <div className="space-y-2 border-t pt-3">
                  <p className="font-medium">Prévenir le destinataire</p>
                  <p className="text-xs text-muted-foreground">Ouvre WhatsApp avec un message prêt. Rien n&apos;est envoyé automatiquement.</p>
                  <div className="flex gap-2">
                    {(["fr", "ar"] as const).map((l) => {
                      const href = notice(l);
                      return href ? <a key={l} href={href} target="_blank" rel="noopener noreferrer" className="flex flex-1 items-center justify-center gap-2 rounded-lg border py-2 text-sm font-medium text-[#0d6649] hover:bg-muted"><MessageCircle className="size-4" /> {l === "fr" ? "En français" : "بالعربية"}</a> : null;
                    })}
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>
          {gift && order.buyer ? (
            <Card>
              <CardHeader><CardTitle>Acheteur (qui offre)</CardTitle></CardHeader>
              <CardContent className="space-y-3 text-sm">
                <p className="flex items-center gap-2.5"><User className="size-4 text-muted-foreground" /> {order.buyer.name}</p>
                <p className="flex items-center gap-2.5"><Phone className="size-4 text-muted-foreground" /> <a href={`tel:${order.buyer.phone}`} dir="ltr" className="font-mono text-brand-strong hover:underline">{order.buyer.phone}</a></p>
                <p className="flex items-center gap-2.5"><Globe className="size-4 text-muted-foreground" /> {order.buyer.country}</p>
                {order.buyer.email ? <p className="flex items-center gap-2.5"><Mail className="size-4 text-muted-foreground" /> {order.buyer.email}</p> : null}
                {waLink(order.buyer.phone, "") ? (
                  <a href={waLink(order.buyer.phone, `Bonjour ${order.buyer.name}, ${settings.storeName} vous contacte au sujet du cadeau ${order.number} pour ${order.fullName}.`)!} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-lg border py-2 text-sm font-medium text-[#0d6649] hover:bg-muted"><MessageCircle className="size-4" /> WhatsApp acheteur</a>
                ) : null}
                {order.trackToken ? <p className="break-all text-xs text-muted-foreground">Lien de suivi de l&apos;acheteur : <span dir="ltr">/suivi/{order.trackToken}</span></p> : null}
              </CardContent>
            </Card>
          ) : null}
          {gift ? (
            <Card>
              <CardHeader><CardTitle>Après la livraison</CardTitle></CardHeader>
              <CardContent>
                <AftercarePanel orderId={order.id} delivered={order.status === "DELIVERED"} initial={{ photoConsent: order.photoConsent, thankYouNote: order.thankYouNote ?? "", photoUrl: order.photoUrl }} />
              </CardContent>
            </Card>
          ) : null}
          {order.customerNote ? (
            <Card><CardHeader><CardTitle>Note du client</CardTitle></CardHeader><CardContent className="text-sm">{order.customerNote}</CardContent></Card>
          ) : null}
          {order.internalNote ? (
            <Card><CardHeader><CardTitle>Note interne</CardTitle></CardHeader><CardContent className="text-sm">{order.internalNote}</CardContent></Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
