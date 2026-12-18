import { expect, test } from "@playwright/test";

test("every sitemap URL answers 200", async ({ request, isMobile }) => {
  test.skip(isMobile, "once");
  test.setTimeout(300_000);
  const xml = await (await request.get("/sitemap.xml")).text();
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  expect(urls.length).toBeGreaterThan(50);
  expect(urls).toContain("/idees-cadeaux");
  expect(urls).toContain("/ar/idees-cadeaux/pour-maman");
  expect(urls.some((u) => u.startsWith("/suivi"))).toBe(false);
  const bad: string[] = [];
  for (let i = 0; i < urls.length; i += 8) {
    const res = await Promise.all(urls.slice(i, i + 8).map(async (u) => [u, (await request.get(u, { maxRedirects: 0 })).status()] as const));
    for (const [u, s] of res) if (s !== 200) bad.push(`${s} ${u}`);
  }
  console.log(`sitemap: ${urls.length} URLs checked`);
  expect(bad).toEqual([]);
});
