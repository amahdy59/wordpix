/** Non-destructive intake: originals stay read-only; encoded copies are content addressed. */
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";

const input = process.argv.find((arg) => arg.startsWith("--input="))?.slice(8);
if (!input) throw Error("Use --input=<source directory>");
const root = "output/image-delivery-2026-11-04";
await fs.mkdir(`${root}/prepared`, { recursive: true });
await fs.mkdir(`${root}/sheets`, { recursive: true });
const sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
const read = async (p) => JSON.parse(await fs.readFile(p, "utf8"));
const inventory = await read("output/whole-app-image-audit-2026-11-02/inventory.json");
const briefs = (await Promise.all([
  read("docs/WHOLE_APP_IMAGE_BRIEFS_2026-11-03.json"),
  read("docs/IMAGE_AUDIT_FOLLOWUP_2026-11-03.json"),
])).flatMap((d) => d.briefs);
const names = (await fs.readdir(input, { withFileTypes: true }))
  .filter((f) => f.isFile()).map((f) => f.name).sort();
const rows = new Array(names.length);
let cursor = 0;
await Promise.all(Array.from({ length: 3 }, async () => {
  while (cursor < names.length) {
    const index = cursor++, name = names[index];
    const bytes = await fs.readFile(path.join(input, name));
    const row = { index: index + 1, name, sourceSha256: sha(bytes), sourceBytes: bytes.length };
    rows[index] = row;
    try {
      const meta = await sharp(bytes, { failOn: "warning" }).metadata();
      if (!meta.width || !meta.height || (meta.pages ?? 1) !== 1) throw Error("Not a single still image");
      // Auto orientation, no enlargement or cropping; retain transparency, strip private metadata.
      const base = sharp(bytes).rotate().resize({ width: 1280, height: 1280, fit: "inside", withoutEnlargement: true }).toColourspace("srgb");
      let data = await base.clone().webp({ quality: 88, effort: 6, smartSubsample: true }).toBuffer();
      const lossless = await base.clone().webp({ lossless: true, effort: 4 }).toBuffer();
      let encoding = "webp-q88";
      if (lossless.length <= data.length) { data = lossless; encoding = "webp-lossless"; }
      const final = await sharp(data).metadata();
      await sharp(data).raw().toBuffer();
      const hash = sha(data), key = `question-images/v3/shared/supplied-20261104/${hash}.webp`;
      const file = `${root}/prepared/${hash}.webp`;
      try { await fs.writeFile(file, data, { flag: "wx" }); }
      catch (e) { if (e.code !== "EEXIST" || sha(await fs.readFile(file)) !== hash) throw e; }
      const brief = briefs.find((b) => b.filename === name);
      let candidates = brief?.currentLocations.filter((u) => ["vocabulary", "unit-thumbnail"].includes(u.kind)) ?? [];
      const parts = name.replace(/\.[^.]+$/, "").split("--");
      if (!brief && parts.length === 2) {
        const [unitOrLesson, word] = parts;
        candidates = inventory.uses.filter((u) => u.track === "core" && u.kind === "vocabulary" && u.wordId === word && (u.unitId === unitOrLesson || u.lessonId === unitOrLesson));
      }
      Object.assign(row, { status: "encoded-awaiting-visual-review", sourceWidth: meta.width, sourceHeight: meta.height,
        file, key, sha256: hash, bytes: data.length, width: final.width, height: final.height, encoding,
        briefId: brief?.id ?? null, candidates });
      await sharp(data).resize(290, 240, { fit: "contain", background: "white" }).png().toFile(`${root}/sheets/tile-${row.index}.png`);
    } catch (e) { row.status = "invalid-image"; row.error = e.message; }
    if ((index + 1) % 25 === 0) console.log(`Prepared ${index + 1}/${names.length}`);
  }
}));
await fs.writeFile(`${root}/intake.json`, JSON.stringify({ input, rows }, null, 2) + "\n");
const esc = (s) => s.replace(/[<>&"]/g, (c) => ({"<":"&lt;",">":"&gt;","&":"&amp;",'"':"&quot;"})[c]);
for (let start = 0; start < rows.length; start += 20) {
  const batch = rows.slice(start, start + 20), parts = [];
  for (const [i, row] of batch.entries()) {
    const left = i % 5 * 300, top = Math.floor(i / 5) * 280;
    if (row.file) parts.push({ input: `${root}/sheets/tile-${row.index}.png`, left, top });
    const label = `${row.index} ${row.name}`;
    parts.push({ input: Buffer.from(`<svg width="300" height="40"><rect width="300" height="40" fill="white"/><text x="3" y="15" font-size="11" font-family="Arial">${esc(label.slice(0, 45))}</text><text x="3" y="31" font-size="11" font-family="Arial">${esc(label.slice(45))}${row.error ? " INVALID" : ""}</text></svg>`), left, top: top + 240 });
  }
  await sharp({ create: { width: 1500, height: Math.ceil(batch.length / 5) * 280, channels: 3, background: "white" } }).composite(parts).png().toFile(`${root}/sheets/review-${1 + start / 20}.png`);
}
const valid = rows.filter((r) => r.file);
console.log(JSON.stringify({ total: rows.length, valid: valid.length, invalid: rows.filter((r) => r.error).map(({name,error})=>({name,error})), originalBytes: valid.reduce((n,r)=>n+r.sourceBytes,0), compressedBytes: valid.reduce((n,r)=>n+r.bytes,0), matched: valid.filter((r)=>r.candidates.length).length, unmatched: valid.filter((r)=>!r.candidates.length).map((r)=>r.name) }));
