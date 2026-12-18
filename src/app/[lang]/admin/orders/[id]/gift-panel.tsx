"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Camera, Loader2, Printer, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { attachDeliveryPhoto, confirmOrderTransfer, deleteDeliveryPhoto, deliveryPhotoUploadUrl, saveOrderAftercare } from "@/server/actions/orders";

const MAX_BYTES = 8 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

export function TransferReceivedButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await confirmOrderTransfer(orderId);
          if (res.ok) {
            toast.success("Virement enregistré comme reçu");
            router.refresh();
          } else toast.error(res.error);
        })
      }
    >
      {pending ? <Loader2 className="animate-spin" /> : null} Virement reçu
    </Button>
  );
}

/** Opens a print view with the card message only (no prices, no address). */
export function PrintCardButton({ to, message, lang }: { to: string; message: string; lang: "fr" | "ar" }) {
  return (
    <Button
      type="button"
      variant="outline"
      onClick={() => {
        const w = window.open("", "_blank", "width=640,height=480");
        if (!w) return;
        const doc = w.document;
        doc.title = "Carte";
        const style = doc.createElement("style");
        style.textContent = "body{font-family:Georgia,serif;margin:48px;color:#1c2559}p{font-size:22px;line-height:1.6;white-space:pre-line}h1{font-size:18px;font-weight:600}";
        doc.head.appendChild(style);
        const box = doc.createElement("div");
        box.dir = lang === "ar" ? "rtl" : "ltr";
        box.lang = lang;
        const h = doc.createElement("h1");
        h.textContent = to;
        const p = doc.createElement("p");
        p.textContent = message;
        box.append(h, p);
        doc.body.appendChild(box);
        w.focus();
        w.print();
      }}
    >
      <Printer /> Imprimer la carte
    </Button>
  );
}

export function AftercarePanel({ orderId, delivered, initial }: { orderId: string; delivered: boolean; initial: { photoConsent: boolean; thankYouNote: string; photoUrl: string | null } }) {
  const router = useRouter();
  const [consent, setConsent] = useState(initial.photoConsent);
  const [note, setNote] = useState(initial.thankYouNote);
  const [pending, start] = useTransition();
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const savedConsent = initial.photoConsent;

  function save() {
    start(async () => {
      const res = await saveOrderAftercare(orderId, { photoConsent: consent, thankYouNote: note });
      if (res.ok) {
        toast.success(!consent && initial.photoUrl ? "Accord retiré, photo supprimée" : "Enregistré");
        router.refresh();
      } else toast.error(res.error);
    });
  }

  async function upload(file: File) {
    if (!TYPES.includes(file.type) || file.size > MAX_BYTES) {
      toast.error("Photo JPEG, PNG ou WebP, 8 Mo au maximum.");
      return;
    }
    setUploading(true);
    try {
      const r = await deliveryPhotoUploadUrl(orderId);
      if (!r.ok) throw new Error(r.error);
      const res = await fetch(r.data.url, { method: "POST", headers: { "Content-Type": file.type }, body: file });
      if (!res.ok) throw new Error("Envoi de la photo impossible.");
      const { storageId } = (await res.json()) as { storageId: string };
      const a = await attachDeliveryPhoto(orderId, storageId);
      if (!a.ok) throw new Error(a.error);
      toast.success("Photo ajoutée");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Envoi impossible.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="space-y-4 text-sm">
      <label className="flex cursor-pointer items-start gap-3">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-4.5 accent-[var(--night)]" />
        <span>
          <span className="block font-medium">Le destinataire accepte la photo</span>
          <span className="block text-muted-foreground">Demandez-lui à la livraison. Sans son accord, aucune photo n&apos;est prise ni montrée. Décocher supprime la photo.</span>
        </span>
      </label>
      <div className="space-y-1.5">
        <Label htmlFor="thanks">Mot de remerciement du destinataire (facultatif)</Label>
        <Textarea id="thanks" rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ses mots, tels qu'il ou elle les a dits." />
        <p className="text-xs text-muted-foreground">Montré à l&apos;acheteur sur son lien de suivi, une fois la commande livrée.</p>
      </div>
      <Button type="button" variant="outline" disabled={pending} onClick={save}>{pending ? <Loader2 className="animate-spin" /> : null} Enregistrer</Button>

      <div className="space-y-3 border-t pt-4">
        <p className="font-medium">La photo du sourire</p>
        {initial.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- private Convex storage URL
          <img src={initial.photoUrl} alt="Photo de la livraison" className="max-h-72 w-full rounded-lg bg-muted object-contain" />
        ) : null}
        {!savedConsent ? (
          <p className="text-muted-foreground">Cochez et enregistrez l&apos;accord du destinataire pour ajouter une photo.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className="sr-only" id="delivery-photo" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
            <Button type="button" disabled={uploading} onClick={() => fileRef.current?.click()}>
              {uploading ? <Loader2 className="animate-spin" /> : <Camera />} {initial.photoUrl ? "Remplacer la photo" : "Ajouter la photo"}
            </Button>
            {initial.photoUrl ? (
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={() =>
                  start(async () => {
                    const res = await deleteDeliveryPhoto(orderId);
                    if (res.ok) router.refresh();
                    else toast.error(res.error);
                  })
                }
              >
                <Trash2 /> Supprimer
              </Button>
            ) : null}
          </div>
        )}
        <p className="text-xs text-muted-foreground">{delivered ? "Visible par l'acheteur sur son lien de suivi." : "Visible par l'acheteur seulement après « Marquer livrée »."}</p>
      </div>
    </div>
  );
}
