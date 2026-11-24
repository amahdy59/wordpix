"""
Slice the WordPix audio recording plan into clean, manageable local batches.
Each batch is saved locally in output/recorded-audio/batches/ ready for
offline synthesis and QA before any Cloudflare R2 upload.
"""
import json
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PLAN_PATH = ROOT / "output" / "recorded-audio" / "plan.json"
BATCHES_DIR = ROOT / "output" / "recorded-audio" / "batches"
RECORDINGS_DIR = ROOT / "output" / "recorded-audio" / "recordings"


def prepare_item(row: dict) -> dict:
    lang = row.get("language", "en")
    voice = "ar-SA-ZariyahNeural" if lang == "ar" else "en-US-JennyNeural"
    edge_key = row["edgeKey"]
    local_path = str(RECORDINGS_DIR / Path(edge_key))
    return {
        "text": row["text"],
        "language": lang,
        "sources": row.get("sources", []),
        "keys": row.get("keys", []),
        "existingKey": row.get("existingKey"),
        "edgeKey": edge_key,
        "voice": voice,
        "localPath": local_path,
    }


def is_tier1(item: dict) -> bool:
    for s in item.get("sources", []):
        prefix = s.split(":")[0]
        if prefix in (
            "vocabulary",
            "sentence",
            "word-details",
            "word",
            "story",
            "reading",
            "hadith-speak",
        ):
            return True
    return False


def is_cloze(item: dict) -> bool:
    return any(s.startswith("cloze:") for s in item.get("sources", []))


def main():
    if not PLAN_PATH.exists():
        print(f"Error: plan file not found at {PLAN_PATH}", file=sys.stderr)
        sys.exit(1)

    print(f"Loading recording plan from {PLAN_PATH}...")
    with open(PLAN_PATH, "r", encoding="utf-8") as f:
        plan = json.load(f)

    total_rows = len(plan["rows"])
    missing_rows = [row for row in plan["rows"] if not row.get("existingKey")]
    print(f"Total plan candidates: {total_rows}")
    print(f"Already recorded in R2: {total_rows - len(missing_rows)}")
    print(f"Missing candidates to batch: {len(missing_rows)}")

    # Classify missing items into tiers
    tier1_items = [prepare_item(m) for m in missing_rows if is_tier1(m)]
    tier1_keys = set(m["edgeKey"] for m in tier1_items)

    remaining = [m for m in missing_rows if m["edgeKey"] not in tier1_keys]
    cloze_items = [prepare_item(m) for m in remaining if is_cloze(m)]
    cloze_keys = set(m["edgeKey"] for m in cloze_items)

    construction_items = [
        prepare_item(m) for m in remaining if m["edgeKey"] not in cloze_keys
    ]

    # Split large tiers into sub-batches (~1,300 items max)
    mid_cloze = (len(cloze_items) + 1) // 2
    cloze_part1 = cloze_items[:mid_cloze]
    cloze_part2 = cloze_items[mid_cloze:]

    mid_const = (len(construction_items) + 1) // 2
    const_part1 = construction_items[:mid_const]
    const_part2 = construction_items[mid_const:]

    batches = [
        {
            "id": "batch-01",
            "name": "batch-01-vocab-and-sentences.json",
            "title": "Batch 1: Core Vocabulary & Contextual Example Sentences",
            "description": "Full authentic human sentences, vocabulary definitions, and story phrases. Highest pedagogical priority.",
            "items": tier1_items,
        },
        {
            "id": "batch-02",
            "name": "batch-02-cloze-part1.json",
            "title": "Batch 2: Contextual Cloze Blanks (Part 1)",
            "description": "First half of fill-in-the-blank assessment targets derived from the new natural sentences.",
            "items": cloze_part1,
        },
        {
            "id": "batch-03",
            "name": "batch-03-cloze-part2.json",
            "title": "Batch 3: Contextual Cloze Blanks (Part 2)",
            "description": "Second half of fill-in-the-blank assessment targets derived from the new natural sentences.",
            "items": cloze_part2,
        },
        {
            "id": "batch-04",
            "name": "batch-04-construction-part1.json",
            "title": "Batch 4: Sentence Builder Chunks (Part 1)",
            "description": "Multi-token construction tiles for sentence assembly exercises (A1–B1 units).",
            "items": const_part1,
        },
        {
            "id": "batch-05",
            "name": "batch-05-construction-part2.json",
            "title": "Batch 5: Sentence Builder Chunks (Part 2)",
            "description": "Multi-token construction tiles for sentence assembly exercises (B2–C1 units).",
            "items": const_part2,
        },
    ]

    BATCHES_DIR.mkdir(parents=True, exist_ok=True)
    RECORDINGS_DIR.mkdir(parents=True, exist_ok=True)

    manifest_summary = []

    for b in batches:
        out_file = BATCHES_DIR / b["name"]
        with open(out_file, "w", encoding="utf-8") as f:
            json.dump(b["items"], f, indent=2, ensure_ascii=False)

        total_chars = sum(len(item["text"]) for item in b["items"])
        summary_entry = {
            "id": b["id"],
            "filename": b["name"],
            "title": b["title"],
            "description": b["description"],
            "clips": len(b["items"]),
            "characters": total_chars,
            "path": str(out_file),
        }
        manifest_summary.append(summary_entry)
        print(
            f"  [+] {b['id']} -> {b['name']}: {len(b['items'])} clips ({total_chars:,} chars)"
        )

    manifest_path = BATCHES_DIR / "manifest.json"
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(
            {
                "generatedAt": os.popen("date /T").read().strip() if os.name == "nt" else "",
                "totalMissingClips": len(missing_rows),
                "batches": manifest_summary,
            },
            f,
            indent=2,
            ensure_ascii=False,
        )

    print(f"\nManifest successfully written to: {manifest_path}")
    print(f"All 5 batches saved in: {BATCHES_DIR}")


if __name__ == "__main__":
    main()
