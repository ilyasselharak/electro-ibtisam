import type { Metadata } from "next";
import { StandingPhoto } from "@/components/shared/standing-photo";
import { Breadcrumbs } from "@/components/store/breadcrumbs";
import { Link } from "@/i18n/client";
import { localName } from "@/i18n/config";
import { getDictionary, getLocale } from "@/i18n/server";
import { GIFT_GUIDES, type GiftGuide } from "@/lib/gifts";
import { localizedMetadata } from "@/lib/seo-server";
import { getGiftPicks } from "@/server/queries/gifts";
import { getSeoSettings } from "@/server/queries/seo";

export const revalidate = 600;

export async function generateMetadata(): Promise<Metadata> {
  const [t, seo] = await Promise.all([getDictionary(), getSeoSettings()]);
  return localizedMetadata({ title: t.gift.guidesMetaTitle, description: t.gift.guidesMetaDescription, path: "/idees-cadeaux", seo });
}

export default async function GiftGuidesPage() {
  const [picks, locale] = await Promise.all([getGiftPicks(), getLocale()]);
  const t = await getDictionary(locale);
  const ar = locale === "ar";
  const group = (kind: GiftGuide["kind"], title: string, id: string) => (
    <section aria-labelledby={id} className="mt-10 sm:mt-14">
      <h2 id={id} className="display text-[1.7rem] sm:text-[2.3rem]">{title}</h2>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
        {GIFT_GUIDES.filter((g) => g.kind === kind).map((g) => {
          const text = ar ? g.ar : g.fr;
          const items = picks[g.slug] ?? [];
          const photo = items[0]?.products[0]?.images[0];
          return (
            <li key={g.slug} className="group relative grid grid-cols-[minmax(0,1fr)_6.5rem] gap-4 rounded-xl bg-mist p-4 transition-colors hover:bg-sky sm:p-5">
              <div className="min-w-0">
                <h3 className="text-xl font-bold"><Link href={`/idees-cadeaux/${g.slug}`} className="after:absolute after:inset-0 group-hover:underline">{text.name}</Link></h3>
                <p className="mt-1 leading-6 text-muted-foreground">{text.intro}</p>
                <p className="mt-2 text-sm">{items.map((p) => localName(locale, p.category)).join(ar ? "، " : ", ")}</p>
              </div>
              <span className="block h-24 self-end">{photo ? <StandingPhoto imageKey={photo.key} className="object-center" /> : null}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
  return (
    <div className="container-page py-6 sm:py-10">
      <Breadcrumbs items={[{ name: t.gift.guidesTitle, path: "/idees-cadeaux" }]} />
      <h1 className="display mt-4 text-[2.2rem] sm:text-[3.2rem]">{t.gift.guidesTitle}</h1>
      <p className="mt-3 max-w-2xl text-[17px] leading-7">{t.gift.guidesIntro}</p>
      {group("recipient", t.gift.byRecipient, "by-recipient")}
      {group("occasion", t.gift.byOccasion, "by-occasion")}
    </div>
  );
}
