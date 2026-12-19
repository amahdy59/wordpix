import { z } from "zod";

export const TEXT_DOWNLOAD_CACHE = "wordpix-downloads-v1";
const manifestSchema = z
  .object({
    version: z.literal(1),
    urls: z.array(z.string().url()).min(1).max(10000),
  })
  .strict();
const manifestUrl = (unitId: string) => {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(unitId)) throw new Error("Invalid unit");
  return new URL(`/__wordpix_text_pack__/${unitId}`, location.origin).href;
};
function isModule(url: string) {
  const parsed = new URL(url);
  return (
    parsed.origin === location.origin && /\/assets\/.*\.(js|css|woff2?)$/.test(parsed.pathname)
  );
}

/** Read-only verification of every module recorded by a completed download. */
export async function inspectOfflineText(unitId: string): Promise<boolean> {
  if (typeof caches === "undefined") return false;
  try {
    const cache = await caches.open(TEXT_DOWNLOAD_CACHE);
    const response = await cache.match(manifestUrl(unitId));
    if (!response) return false;
    const parsed = manifestSchema.safeParse(await response.json());
    if (!parsed.success || !parsed.data.urls.every(isModule)) return false;
    for (const url of parsed.data.urls) {
      const saved = await cache.match(url);
      if (!saved?.ok || (await saved.blob()).size === 0) return false;
    }
    return true;
  } catch {
    return false;
  }
}

/** Metadata is written last. Cancellation and partial writes never publish readiness. */
export async function pinOfflineText(
  unitId: string,
  input: readonly string[],
  isCurrent: () => boolean
): Promise<boolean> {
  const urls = [...new Set(input.filter(isModule))];
  if (!urls.length) throw new Error("No text modules available");
  const cache = await caches.open(TEXT_DOWNLOAD_CACHE);
  for (const url of urls) {
    if (!isCurrent()) return false;
    const response = (await caches.match(url)) ?? (await fetch(url));
    if (!response.ok || (await response.clone().blob()).size === 0)
      throw new Error("Text download incomplete");
    await cache.put(url, response.clone());
    if (!isCurrent()) return false;
    const saved = await cache.match(url);
    if (!saved?.ok || (await saved.blob()).size === 0) throw new Error("Text storage incomplete");
  }
  if (!isCurrent()) return false;
  await cache.put(
    manifestUrl(unitId),
    new Response(JSON.stringify({ version: 1, urls }), {
      headers: { "Content-Type": "application/json" },
    })
  );
  return isCurrent();
}
