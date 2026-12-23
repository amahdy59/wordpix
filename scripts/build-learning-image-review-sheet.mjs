import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

// Produces numbered contact sheets and exact context manifests for human or
// model-assisted inspection. The thumbnail alone is never an approval.
const directory = path.resolve(process.argv[2] ?? "output/learning-content-audit");
const unit = process.argv[3] ?? "bathroom";
const offset = Number(process.argv[4] ?? 0);
const size = Number(process.argv[5] ?? 24);
const filterArg = process.argv[6] ?? "";
if (!Number.isInteger(offset) || offset < 0 || !Number.isInteger(size) || size < 1 || size > 36)
  throw Error("Expected a nonnegative offset and a sheet size from 1–36");
const read = async (filename) =>
  JSON.parse(await fs.readFile(path.join(directory, filename), "utf8"));
const inventory = await read("images.json");
const decisions = await read("decisions.json").catch(() => ({}));
const probes = new Map();
const journal = await fs.readFile(path.join(directory, "image-probes.jsonl"), "utf8");
for (const line of journal.trim().split("\n").filter(Boolean)) {
  const probe = JSON.parse(line);
  probes.set(probe.url, probe);
}
const images = new Map();
for (const row of inventory) {
  const matchesTarget = unit.startsWith("track:")
    ? row.track === unit.slice(6)
    : row.unit === unit;
  if (!matchesTarget || row.status !== "Needs visual review" || decisions[row.revision]) continue;
  if (filterArg === "sentences" && !["Gap fill", "Sentence builder", "Scene question"].includes(row.kind)) continue;
  if (filterArg === "vocab" && !["Vocabulary", "Phrase"].includes(row.kind)) continue;
  if (filterArg === "lib" && !String(row.asset || "").includes("/library-images/")) continue;
  const probe = probes.get(row.asset);
  if (probe?.status !== "decoded") continue;
  const group = images.get(probe.sha256) ?? { probe, contexts: [] };
  group.contexts.push(row);
  images.set(probe.sha256, group);
}
const selected = [...images.values()].slice(offset, offset + size);
if (!selected.length) throw Error(`No decoded, pending images at offset ${offset} for ${unit}`);
const width = 360;
const height = 262;
const columns = 3;
const escape = (value) =>
  String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const tiles = await Promise.all(
  selected.map(async (item, index) => {
    const left = (index % columns) * width;
    const top = Math.floor(index / columns) * height;
    const input = await sharp(path.join(directory, "image-evidence", item.probe.sha256 + ".webp"))
      .resize(width - 10, height - 48, { fit: "contain", background: "#fff" })
      .png()
      .toBuffer();
    const detail = item.contexts[0];
    const label =
      Buffer.from(`<svg width="${width - 10}" height="42" xmlns="http://www.w3.org/2000/svg">
<text x="4" y="15" font-family="Arial" font-size="14">${offset + index} — ${escape(detail.subject)}</text>
<text x="4" y="32" font-family="Arial" font-size="11">${escape(detail.en.slice(0, 58))}</text>
</svg>`);
    return [
      { input, left, top },
      { input: label, left, top: top + height - 48 },
    ];
  })
);
const safeTarget = unit.replace(/[^a-z0-9_-]+/gi, "-") + (filterArg ? `-${filterArg}` : "");
const prefix = path.join(directory, `review-${safeTarget}-${offset}`);
await sharp({
  create: {
    width: width * columns,
    height: Math.ceil(selected.length / columns) * height,
    channels: 3,
    background: "#fff",
  },
})
  .composite(tiles.flat())
  .png()
  .toFile(prefix + ".png");
await fs.writeFile(
  prefix + ".json",
  JSON.stringify(
    selected.map((item, index) => ({ index: offset + index, ...item })),
    null,
    2
  ) + "\n"
);
console.log(
  `Created ${selected.length} tiles of ${images.size} decoded assets still pending review for ${unit}`
);
