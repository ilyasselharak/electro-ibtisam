import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/store/breadcrumbs";
import { ProductRail } from "@/components/store/product-card";
import { SetGiftMode } from "@/components/store/set-gift-mode";
import { JsonLd } from "@/components/shared/json-ld";
import { Link } from "@/i18n/client";
import { localizePath, localName } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { getDictionary, getLocale } from "@/i18n/server";
import { GIFT_GUIDES, giftGuide } from "@/lib/gifts";
import { itemListJsonLd } from "@/lib/seo";
import { localizedMetadata } from "@/lib/seo-server";
import { getGiftPicks } from "@/server/queries/gifts";
import { getSeoSettings } from "@/server/queries/seo";

export const revalidate = 600;
export const dynamicParams = false;

export function generateStaticParams() {
  return GIFT_GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/idees-cadeaux/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const guide = giftGuide(slug);
  if (!guide) return {};
  const [locale, seo] = await Promise.all([getLocale(), getSeoSettings()]);
  const text = locale === "ar" ? guide.ar : guide.fr;
  return localizedMetadata({ title: text.metaTitle, description: text.metaDescription, path: `/idees-cadeaux/${slug}`, seo });
}

export default async function GiftGuidePage({ params }: PageProps<"/[lang]/idees-cadeaux/[slug]">) {
  const { slug } = await params;
  const guide = giftGuide(slug);
  if (!guide) notFound();
  const [picks, locale, seo] = await Promise.all([getGiftPicks(), getLocale(), getSeoSettings()]);
  const t = await getDictionary(locale);
  const ar = locale === "ar";
  const text = ar ? guide.ar : guide.fr;
  const sections = picks[slug] ?? [];
  const others = GIFT_GUIDES.filter((g) => g.slug !== slug);
  const listed = sections.flatMap((s) => s.products.slice(0, 4));
  return (
    <div>
      {/* Coming from a gift guide means a gift: the product pages open in "À offrir". */}
      <SetGiftMode />
      {seo.sdItemList && listed.length ? <JsonLd data={itemListJsonLd(listed.map((p) => ({ path: localizePath(locale, `/produit/${p.slug}`), name: localName(locale, p) })), seo)} /> : null}
      <div className="bg-sky">
        <div className="container-page pb-10 pt-6 sm:pb-14 sm:pt-10">
          <Breadcrumbs items={[{ name: t.gift.guidesTitle, path: "/idees-cadeaux" }, { name: text.name, path: `/idees-cadeaux/${slug}` }]} />
          <h1 className="display mt-4 max-w-4xl text-[2.1rem] sm:text-[3.2rem]">{text.title}</h1>
          <p className="mt-4 max-w-2xl text-[17px] leading-7 sm:text-lg sm:leading-8">{text.intro}</p>
          <div className="prose-store mt-4 max-w-2xl">{text.body.map((p) => <p key={p}>{p}</p>)}</div>
        </div>
      </div>
      {sections.length ? (
        sections.map((s) => {
          const name = localName(locale, s.category);
          const id = `pick-${s.category.slug}`;
          return (
            <section key={s.category.id} className="container-page py-9 sm:py-12" aria-labelledby={id}>
              <div className="mb-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-1">
                <h2 id={id} className="display text-[1.6rem] sm:text-[2.2rem]">{name}</h2>
                <Link href={`/categorie/${s.category.slug}`} className="py-1 text-[15px] font-medium underline decoration-2 underline-offset-4">{fmt(t.gift.seeCategory, { name })}</Link>
                <p className="w-full max-w-2xl leading-7 text-muted-foreground">{ar ? s.ar : s.fr}</p>
              </div>
              <ProductRail products={s.products} />
            </section>
          );
        })
      ) : (
        <p className="container-page py-12 text-muted-foreground">{t.gift.noProducts}</p>
      )}
      <section className="container-page pb-14" aria-labelledby="other-guides">
        <h2 id="other-guides" className="text-xl font-bold">{t.gift.otherGuides}</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {others.map((g) => <li key={g.slug}><Link href={`/idees-cadeaux/${g.slug}`} className="inline-flex min-h-11 items-center rounded-full border-2 border-night px-4 font-medium hover:bg-sky">{(ar ? g.ar : g.fr).name}</Link></li>)}
        </ul>
      </section>
    </div>
  );
}
