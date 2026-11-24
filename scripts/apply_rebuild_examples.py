"""Apply audited English/Arabic pedagogical examples to canonical bilingual unit files."""

from __future__ import annotations

import glob
import json
import os
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]
BILINGUAL_DIR = ROOT / "src" / "app" / "data" / "bilingual"
EXAMPLES_DIR = ROOT / "output" / "content-rebuild"
CANDIDATES_PATH = ROOT / "output" / "content-naturalness" / "remaining-example-candidates.json"


def main() -> None:
    # 1. Parse all rebuild examples
    rebuild: dict[str, tuple[str, str]] = {}
    for path in sorted(EXAMPLES_DIR.glob("examples-*.txt")):
        with path.open("r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line or "|" not in line:
                    continue
                parts = line.split("|")
                if len(parts) >= 3:
                    wid = parts[0].strip()
                    en = parts[1].strip()
                    ar = parts[2].strip()
                    rebuild[wid] = (en, ar)

    print(f"Loaded {len(rebuild)} unique rebuild examples.")

    # 2. Load candidate pairs
    candidates = json.loads(CANDIDATES_PATH.read_text(encoding="utf-8"))
    candidate_pairs = set((c["unitId"], c["wordId"]) for c in candidates)
    print(f"Loaded {len(candidate_pairs)} candidate pairs.")

    # 3. Apply updates
    files_modified = 0
    entries_updated = 0
    candidate_pairs_resolved = set()

    for fpath in sorted(BILINGUAL_DIR.glob("*.json")):
        unit_id = fpath.stem
        data = json.loads(fpath.read_text(encoding="utf-8"))
        changed = False

        for wid, entry in data.items():
            is_candidate = (unit_id, wid) in candidate_pairs
            lacks_example = not entry.get("exampleUsage")

            if (is_candidate or lacks_example) and wid in rebuild:
                new_en, new_ar = rebuild[wid]
                entry["exampleUsage"] = new_en
                entry["exampleArabic"] = new_ar
                entries_updated += 1
                changed = True
                if is_candidate:
                    candidate_pairs_resolved.add((unit_id, wid))

        if changed:
            fpath.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            files_modified += 1

    print(f"Files modified: {files_modified}")
    print(f"Entries updated: {entries_updated}")
    print(f"Candidate pairs resolved in bilingual files: {len(candidate_pairs_resolved)} / {len(candidate_pairs)}")

    unresolved = candidate_pairs - candidate_pairs_resolved
    if unresolved:
        print(f"Unresolved candidate pairs: {unresolved}")


if __name__ == "__main__":
    main()
