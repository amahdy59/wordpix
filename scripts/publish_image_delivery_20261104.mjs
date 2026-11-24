/** User-authorized additive image publication. Never overwrites or deletes an object. */
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { createRequire } from "node:module";
import sharp from "sharp";

const require = createRequire(import.meta.url);
const { loadEnv } = require("./lib/env.cjs");
const { createClient } = require("./lib/r2.cjs");
const { assertRecordingBucket } = require("./lib/recording_bucket.cjs");
if (process.argv.slice(2).some((a) => a !== "--execute")) throw Error("Only --execute is supported");
const root = "output/image-delivery-2026-11-04";
const sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
const raw = await fs.readFile(`${root}/intake.json`);
const intake = JSON.parse(raw);
const eligible = intake.rows.filter((r) => r.file && r.width >= 160 && r.height >= 160);
const files = [...new Map(eligible.map((r) => [r.key, r])).values()];
for (const row of intake.rows) {
  if (sha(await fs.readFile(path.join(intake.input, row.name))) !== row.sourceSha256)
    throw Error("Source changed: " + row.name);
}
for (const row of files) {
  if (!/^question-images\/v3\/shared\/supplied-20261104\/[a-f0-9]{64}\.webp$/.test(row.key) ||
      !row.file.startsWith(`${root}/prepared/`) || !row.key.endsWith(row.sha256 + ".webp")) throw Error("Invalid delivery identity");
  const data = await fs.readFile(row.file);
  const meta = await sharp(data).metadata();
  if (sha(data) !== row.sha256 || data.length !== row.bytes || meta.format !== "webp" ||
      meta.width !== row.width || meta.height !== row.height || Math.max(meta.width, meta.height) > 1280)
    throw Error("Changed encoded image: " + row.name);
}
console.log(JSON.stringify({ mode: process.argv.includes("--execute") ? "execute" : "dry-run", images: eligible.length,
  objects: files.length, sourceBytes: eligible.reduce((n,r)=>n+r.sourceBytes,0), deliveryBytes: files.reduce((n,r)=>n+r.bytes,0),
  excluded: intake.rows.filter((r)=>!eligible.includes(r)).map((r)=>r.name) }));
if (!process.argv.includes("--execute")) process.exit(0);
loadEnv();
if (process.env.WORDPIX_READ_ONLY_MEDIA === "1") throw Error("Publication disabled by WORDPIX_READ_ONLY_MEDIA");
const client = createClient(process.env, { requestTimeoutMs: 60000 });
await assertRecordingBucket(client);
const base = "https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev";
const receipt = { schemaVersion: 1, intakeSha256: sha(raw), authorization: "User request 2026-11-04: compress supplied images, preserve current files, upload compressed copies to R2 and link appropriately.",
  expectedFiles: files.length, verifiedFiles: 0, receipts: [] };
const receiptFile = "docs/media/PUBLISHED_IMAGE_DELIVERY_2026-11-04.json";
try {
  const saved = JSON.parse(await fs.readFile(receiptFile, "utf8"));
  if (saved.intakeSha256 !== receipt.intakeSha256) throw Error("Existing receipt belongs to another intake");
  // Reverify every object on restart; conditional uploads remain idempotent.
} catch (e) { if (e.code !== "ENOENT") throw e; }
for (let start = 0; start < files.length; start += 5) {
  const results = await Promise.allSettled(files.slice(start, start + 5).map(async (row) => {
    const data = await fs.readFile(row.file);
    const created = await client.putIfAbsent(row.key, data, { contentType: "image/webp", verifyChecksum: true });
    const [head, stored, response] = await Promise.all([
      client.head(row.key), client.get(row.key), fetch(`${base}/${row.key}`, {
        headers: { Origin: "https://amahdy59.github.io" }, signal: AbortSignal.timeout(60000) }),
    ]);
    if (Number(head?.["content-length"]) !== row.bytes || head?.["content-type"] !== "image/webp" ||
        !stored || sha(stored) !== row.sha256 || !response.ok || response.headers.get("content-type") !== "image/webp" ||
        !["*", "https://amahdy59.github.io"].includes(response.headers.get("access-control-allow-origin")) ||
        sha(Buffer.from(await response.arrayBuffer())) !== row.sha256) throw Error("Image verification failed: " + row.name);
    return { key: row.key, sourceName: row.name, sha256: row.sha256, bytes: row.bytes, created,
      checksumVerified: true, corsVerified: true, publicVerified: true, verifiedAt: new Date().toISOString() };
  }));
  receipt.receipts.push(...results.filter((r)=>r.status === "fulfilled").map((r)=>r.value));
  receipt.verifiedFiles = receipt.receipts.length;
  await fs.writeFile(receiptFile, JSON.stringify(receipt, null, 2) + "\n");
  const errors = results.filter((r)=>r.status === "rejected");
  if (errors.length) throw new AggregateError(errors.map((r)=>r.reason), "Publication incomplete; receipt saved");
  console.log(`Public/private checksums and CORS verified: ${receipt.verifiedFiles}/${files.length}`);
}
