import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { CDN, digest } from "./lib/media_catalog.mjs";

// Read-only R2 verification and deduplicated visual-review evidence, with
// checkpointed results. Never infer relevance from a successful fetch.
const directory = path.resolve(process.argv[2] ?? "output/learning-content-audit");
const limit = process.argv[3] ? Number(process.argv[3]) : Infinity;
if (!(limit > 0)) throw Error("Expected a positive probe limit");
const rows = JSON.parse(await fs.readFile(path.join(directory, "images.json"), "utf8"));
const evidenceDirectory = path.join(directory, "image-evidence");
await fs.mkdir(evidenceDirectory, { recursive: true });
const journal = path.join(directory, "image-probes.jsonl");
const prior = await fs.readFile(journal, "utf8").catch((error) => {
  if (error.code !== "ENOENT") throw error;
  return "";
});
const latest = new Map();
for (const line of prior.split("\n").filter(Boolean)) {
  const row = JSON.parse(line);
  latest.set(row.url, row);
}

const uses = new Map();
for (const row of rows) {
  if (!row.asset?.startsWith(CDN + "/") || row.role === "Rejected source") continue;
  const group = uses.get(row.asset) ?? [];
  group.push(row);
  uses.set(row.asset, group);
}
const priority = (group) =>
  group.some((row) => row.role === "Fallback" || row.role.startsWith("Responsive"))
    ? 0
    : group.some((row) => row.kind === "Gap fill" || row.kind === "Sentence builder")
      ? 1
      : 2;
const queue = [...uses.entries()].sort((a, b) => priority(a[1]) - priority(b[1]));
const pending = queue.filter(([url]) => latest.get(url)?.status !== "decoded").slice(0, limit);
const checkedAt = new Date().toISOString();
const write = async (filename, value) =>
  fs.writeFile(path.join(directory, filename), JSON.stringify(value, null, 2) + "\n");

async function probe(url) {
  let status;
  try {
    const response = await fetch(url, {
      headers: { Origin: "https://amahdy59.github.io" },
      signal: AbortSignal.timeout(30000),
    });
    status = response.status;
    if (!response.ok) return { url, checkedAt, status: "http-error", http: status };
    const bytes = Buffer.from(await response.arrayBuffer());
    const sha256 = digest(bytes);
    const { width, height, format } = await sharp(bytes).metadata();
    if (!width || !height) throw Error("No image dimensions");
    const thumbnail = path.join(evidenceDirectory, sha256 + ".webp");
    try {
      await fs.access(thumbnail);
    } catch {
      await sharp(bytes)
        .resize(384, 320, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82 })
        .toFile(thumbnail);
    }
    return {
      url,
      checkedAt,
      status: "decoded",
      http: status,
      bytes: bytes.length,
      sha256,
      etag: response.headers.get("etag"),
      cors: response.headers.get("access-control-allow-origin"),
      contentType: response.headers.get("content-type"),
      width,
      height,
      format,
    };
  } catch (error) {
    return { url, checkedAt, status: "probe-error", http: status, error: String(error) };
  }
}

for (let start = 0; start < pending.length; start += 8) {
  const batch = await Promise.all(pending.slice(start, start + 8).map(([url]) => probe(url)));
  await fs.appendFile(journal, batch.map((row) => JSON.stringify(row)).join("\n") + "\n");
  for (const row of batch) latest.set(row.url, row);
  if (start % 400 === 0)
    console.log(`${start + batch.length}/${pending.length} probes in this run`);
}

const active = queue.map(([url, group]) => ({
  ...(latest.get(url) ?? { url, status: "pending" }),
  contexts: group.map((row) => ({
    id: row.id,
    revision: row.revision,
    track: row.track,
    unit: row.unit,
    lesson: row.lesson,
    subject: row.subject,
    kind: row.kind,
    en: row.en,
    answer: row.answer,
    role: row.role,
  })),
}));
await write("image-asset-review-queue.json", active);
const statuses = Object.groupBy(active, (item) => item.status);
const summary = {
  assets: active.length,
  byStatus: Object.fromEntries(Object.entries(statuses).map(([key, value]) => [key, value.length])),
  distinctDecodedImages: new Set(active.filter((item) => item.sha256).map((item) => item.sha256))
    .size,
  decodedContextUses: active
    .filter((item) => item.status === "decoded")
    .reduce((sum, item) => sum + item.contexts.length, 0),
};
await write("image-probe-summary.json", summary);
console.log(summary);
