import "server-only";
import { unstable_cache } from "next/cache";
import { buildSafe } from "@/lib/build-safe";
import { GIFT_GUIDES } from "@/lib/gifts";
import { TAGS } from "@/server/cache";
import { listProductsCached, navCategoriesCached, type ProductCardData } from "@/server/queries/catalog";

export type GiftPickData = {
  category: { id: string; slug: string; name: string; nameAr: string | null };
  fr: string;
  ar: string;
  products: ProductCardData[];
};

/**
 * For each gift guide, the real categories it points to and their in-stock products (best sellers
 * first). A category that no longer exists or has nothing in stock is left out, never filled in.
 * Uses the unguarded cached reads: `connection()` is not allowed inside `unstable_cache`.
 */
export const getGiftPicks = buildSafe(
  "getGiftPicks",
  unstable_cache(
    async (): Promise<Record<string, GiftPickData[]>> => {
      const roots = await navCategoriesCached();
      const bySlug = new Map<string, { id: string; slug: string; name: string; nameAr: string | null; children: string[] }>();
      for (const r of roots) {
        bySlug.set(r.slug, { id: r.id, slug: r.slug, name: r.name, nameAr: r.nameAr, children: r.children.map((c) => c.id) });
        for (const c of r.children) bySlug.set(c.slug, { id: c.id, slug: c.slug, name: c.name, nameAr: c.nameAr, children: [] });
      }
      const slugs = [...new Set(GIFT_GUIDES.flatMap((g) => g.picks.map((p) => p.category)))];
      const products = new Map<string, ProductCardData[]>();
      await Promise.all(
        slugs.map(async (slug) => {
          const c = bySlug.get(slug);
          if (!c) return;
          const r = await listProductsCached({ categoryId: c.id, includeChildCategories: c.children.length ? c.children : undefined, inStock: true, sort: "meilleures-ventes" });
          products.set(slug, r.items.slice(0, 8));
        }),
      );
      return Object.fromEntries(
        GIFT_GUIDES.map((g) => [
          g.slug,
          g.picks.flatMap((p) => {
            const c = bySlug.get(p.category);
            const items = products.get(p.category) ?? [];
            return c && items.length ? [{ category: { id: c.id, slug: c.slug, name: c.name, nameAr: c.nameAr }, fr: p.fr, ar: p.ar, products: items }] : [];
          }),
        ]),
      );
    },
    ["gift-picks", "v1"],
    { tags: [TAGS.catalog], revalidate: 600 },
  ),
);
