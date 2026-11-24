"""
Synthesize an audio batch locally on disk and generate an interactive review player.
Zero cloud/R2 operations. Validates MP3 bytes, duration, and generates listenable HTML.

Usage:
  python scripts/synthesize_local_batch.py --batch=batch-01
  python scripts/synthesize_local_batch.py --batch=batch-01 --limit=50
  python scripts/synthesize_local_batch.py --batch=batch-01 --serve
"""
import argparse
import html
import http.server
import json
import os
import socketserver
import subprocess
import sys
import threading
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BATCHES_DIR = ROOT / "output" / "recorded-audio" / "batches"
RECORDINGS_DIR = ROOT / "output" / "recorded-audio" / "recordings"
SYNTHESIZER = ROOT / "scripts" / "synthesize_recorded_audio.py"


def resolve_batch_file(batch_arg: str) -> Path:
    if not batch_arg:
        batch_arg = "batch-01"
    if batch_arg.endswith(".json"):
        candidate = BATCHES_DIR / batch_arg
        if candidate.exists():
            return candidate
    # Match by ID prefix, excluding results and execution artifacts
    candidates = [
        f for f in BATCHES_DIR.glob("*.json")
        if f.name.startswith(batch_arg)
        and not f.name.endswith("-results.json")
        and not f.name.endswith("-exec.json")
    ]
    if candidates:
        candidates.sort(key=lambda x: len(x.name))
        return candidates[0]
    # Default to batch-01-vocab-and-sentences.json
    fallback = BATCHES_DIR / "batch-01-vocab-and-sentences.json"
    if fallback.exists():
        return fallback
    raise FileNotFoundError(f"Could not find batch matching: {batch_arg}")


def generate_player_html(batch_name: str, results: list, html_path: Path):
    clips_html = []
    for idx, item in enumerate(results, start=1):
        rel_audio_path = os.path.relpath(item["localPath"], html_path.parent).replace("\\", "/")
        sources_str = ", ".join(item.get("sources", []))
        duration = item.get("duration", 0)
        status = item.get("status", "unknown")
        
        escaped_text = html.escape(item["text"])
        escaped_sources = html.escape(sources_str)
        badge_color = "#027a48" if status in ("generated", "existing-local") else "#b42318"
        
        clip_card = f"""
        <article class="clip-card" id="clip-{idx}">
          <div class="clip-header">
            <span class="clip-num">#{idx}</span>
            <span class="clip-voice">{html.escape(item.get('voice', ''))}</span>
            <span class="clip-status" style="background:{badge_color}">{status}</span>
            <span class="clip-duration">{duration:.2f}s</span>
          </div>
          <p class="clip-text">{escaped_text}</p>
          <div class="audio-wrap">
            <audio controls preload="none" src="{rel_audio_path}"></audio>
          </div>
          <div class="clip-sources">Source: <code>{escaped_sources}</code></div>
        </article>
        """
        clips_html.append(clip_card)

    total_duration = sum(item.get("duration", 0) for item in results)
    
    html_content = f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>WordPix Local Audio QA &mdash; {html.escape(batch_name)}</title>
  <style>
    :root {{
      --bg: #f8fafc;
      --card-bg: #ffffff;
      --text: #0f172a;
      --muted: #475569;
      --primary: #0284c7;
      --border: #e2e8f0;
      --focus: #0284c7;
    }}
    * {{ box-sizing: border-box; }}
    body {{
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      line-height: 1.6;
      color: var(--text);
      background: var(--bg);
      margin: 0;
      padding: 24px;
    }}
    .container {{
      max-width: 960px;
      margin: 0 auto;
    }}
    header {{
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 24px;
      margin-bottom: 24px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.05);
    }}
    h1 {{
      margin: 0 0 8px 0;
      font-size: 1.5rem;
      font-weight: 700;
      color: var(--text);
    }}
    .stats-bar {{
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
      margin-top: 12px;
      font-size: 0.95rem;
      color: var(--muted);
    }}
    .stat-pill {{
      background: #f1f5f9;
      padding: 4px 12px;
      border-radius: 999px;
      font-weight: 500;
    }}
    .controls {{
      margin-top: 16px;
      display: flex;
      gap: 12px;
    }}
    input[type="search"] {{
      flex: 1;
      padding: 10px 16px;
      border: 2px solid var(--border);
      border-radius: 8px;
      font-size: 1rem;
      outline: none;
      min-height: 44px;
    }}
    input[type="search"]:focus-visible {{
      border-color: var(--focus);
      outline: 2px solid var(--focus);
    }}
    .clip-list {{
      display: flex;
      flex-direction: column;
      gap: 16px;
    }}
    .clip-card {{
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 16px 20px;
      box-shadow: 0 1px 2px rgba(0,0,0,0.04);
    }}
    .clip-header {{
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 8px;
    }}
    .clip-num {{
      font-weight: 700;
      color: var(--primary);
    }}
    .clip-voice {{
      font-size: 0.85rem;
      color: var(--muted);
    }}
    .clip-status {{
      color: #ffffff;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
    }}
    .clip-duration {{
      font-size: 0.85rem;
      color: var(--muted);
      margin-left: auto;
    }}
    .clip-text {{
      font-size: 1.15rem;
      font-weight: 500;
      margin: 8px 0 12px 0;
      color: #0f172a;
    }}
    .audio-wrap {{
      margin-bottom: 8px;
    }}
    audio {{
      width: 100%;
      height: 48px;
    }}
    .clip-sources {{
      font-size: 0.8rem;
      color: var(--muted);
    }}
    code {{
      background: #f1f5f9;
      padding: 2px 6px;
      border-radius: 4px;
      font-family: monospace;
    }}
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>{html.escape(batch_name)}</h1>
      <p>Offline QA listening player. Review exact pronunciation, natural cadence, stress, and clarity.</p>
      <div class="stats-bar">
        <span class="stat-pill">Clips: <strong>{len(results)}</strong></span>
        <span class="stat-pill">Total Audio: <strong>{total_duration:.1f}s ({total_duration/60:.1f} min)</strong></span>
        <span class="stat-pill">Saved to: <code>output/recorded-audio/recordings/</code></span>
      </div>
      <div class="controls">
        <input type="search" id="filterInput" placeholder="Filter clips by text or source..." aria-label="Filter audio clips">
      </div>
    </header>

    <main class="clip-list" id="clipList">
      {"".join(clips_html)}
    </main>
  </div>

  <script>
    const filterInput = document.getElementById('filterInput');
    const cards = document.querySelectorAll('.clip-card');
    filterInput.addEventListener('input', (e) => {{
      const query = e.target.value.toLowerCase().trim();
      cards.forEach(card => {{
        const text = card.querySelector('.clip-text').textContent.toLowerCase();
        const sources = card.querySelector('.clip-sources').textContent.toLowerCase();
        if (text.includes(query) || sources.includes(query)) {{
          card.style.display = '';
        }} else {{
          card.style.display = 'none';
        }}
      }});
    }});
  </script>
</body>
</html>
"""
    with open(html_path, "w", encoding="utf-8") as f:
        f.write(html_content)


def generate_master_index():
    batches = sorted([
        f for f in BATCHES_DIR.glob("batch-*.json")
        if not f.name.endswith("-results.json") and not f.name.endswith("-exec.json")
    ])
    cards = []
    total_all_clips = 0
    total_all_duration = 0
    for b in batches:
        player_html = BATCHES_DIR / f"{b.stem}-player.html"
        results_json = BATCHES_DIR / f"{b.stem}-results.json"
        status = "Pending"
        clip_count = 0
        duration_sec = 0
        if results_json.exists():
            try:
                with open(results_json, "r", encoding="utf-8") as f:
                    res = json.load(f)
                    clip_count = len(res)
                    duration_sec = sum(x.get("duration", 0) for x in res)
                    status = "Completed"
            except Exception:
                pass
        else:
            with open(b, "r", encoding="utf-8") as f:
                items = json.load(f)
                clip_count = len(items)

        total_all_clips += clip_count
        total_all_duration += duration_sec
        status_color = "#027a48" if status == "Completed" else "#b54708"
        link_markup = f'<a href="{player_html.name}" class="btn">Open Player</a>' if player_html.exists() else '<span class="disabled-btn">Not Generated</span>'

        cards.append(f"""
        <div class="batch-card">
          <div class="batch-info">
            <h2>{html.escape(b.stem)}</h2>
            <div class="batch-meta">
              <span class="badge" style="background:{status_color}">{status}</span>
              <span><strong>{clip_count:,}</strong> clips</span>
              <span><strong>{duration_sec/60:.1f}</strong> minutes</span>
            </div>
          </div>
          <div>{link_markup}</div>
        </div>
        """)

    index_html = f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>WordPix Local Audio QA &mdash; Curriculum Master Index</title>
  <style>
    :root {{
      --bg: #f8fafc;
      --card-bg: #ffffff;
      --text: #0f172a;
      --muted: #475569;
      --primary: #0284c7;
      --border: #e2e8f0;
      --focus: #0284c7;
    }}
    * {{ box-sizing: border-box; }}
    body {{
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      line-height: 1.6;
      color: var(--text);
      background: var(--bg);
      margin: 0;
      padding: 24px;
    }}
    .container {{
      max-width: 860px;
      margin: 0 auto;
    }}
    header {{
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 24px;
      margin-bottom: 24px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.05);
    }}
    h1 {{ margin: 0 0 8px 0; font-size: 1.6rem; }}
    .stats-bar {{
      display: flex;
      gap: 16px;
      margin-top: 12px;
      font-size: 0.95rem;
      color: var(--muted);
      flex-wrap: wrap;
    }}
    .stat-pill {{
      background: #f1f5f9;
      padding: 4px 12px;
      border-radius: 999px;
      font-weight: 500;
    }}
    .batch-list {{
      display: flex;
      flex-direction: column;
      gap: 16px;
    }}
    .batch-card {{
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 20px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      box-shadow: 0 1px 2px rgba(0,0,0,0.04);
    }}
    .batch-info h2 {{
      margin: 0 0 6px 0;
      font-size: 1.15rem;
    }}
    .batch-meta {{
      display: flex;
      align-items: center;
      gap: 12px;
      font-size: 0.9rem;
      color: var(--muted);
    }}
    .badge {{
      color: #ffffff;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
    }}
    .btn {{
      display: inline-block;
      background: var(--primary);
      color: #ffffff;
      padding: 8px 16px;
      border-radius: 6px;
      text-decoration: none;
      font-weight: 500;
      font-size: 0.95rem;
      min-height: 44px;
      line-height: 28px;
    }}
    .btn:hover {{
      background: #0369a1;
    }}
    .disabled-btn {{
      color: var(--muted);
      font-size: 0.9rem;
    }}
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>WordPix Local Audio QA &mdash; Curriculum Batches</h1>
      <p>Offline evaluation player index. Audio recordings are saved to <code>output/recorded-audio/recordings/</code>.</p>
      <div class="stats-bar">
        <span class="stat-pill">Total Batches: <strong>{len(batches)}</strong></span>
        <span class="stat-pill">Total Clips: <strong>{total_all_clips:,}</strong></span>
        <span class="stat-pill">Generated Audio: <strong>{total_all_duration/60:.1f} minutes</strong></span>
      </div>
    </header>
    <main class="batch-list">
      {"".join(cards)}
    </main>
  </div>
</body>
</html>
"""
    master_path = BATCHES_DIR / "index.html"
    with open(master_path, "w", encoding="utf-8") as f:
        f.write(index_html)
    print(f"[+] Master index updated: {master_path}")


def process_single_batch(batch_path: Path, limit: int = 0) -> Path:
    print(f"\n=======================================================")
    print(f"Loading batch: {batch_path.name}")
    with open(batch_path, "r", encoding="utf-8") as f:
        items = json.load(f)

    if limit > 0:
        items = items[:limit]
        print(f"Limiting to first {limit} clips for evaluation")

    total_clips = len(items)
    total_chars = sum(len(item["text"]) for item in items)
    print(f"Total clips to process: {total_clips} ({total_chars:,} characters)")

    # Write temporary slice file for synthesizer
    temp_input = BATCHES_DIR / f"{batch_path.stem}-exec.json"
    temp_results = BATCHES_DIR / f"{batch_path.stem}-results.json"
    with open(temp_input, "w", encoding="utf-8") as f:
        json.dump(items, f, indent=2, ensure_ascii=False)

    print(f"Starting local Edge TTS synthesis (concurrency=6)...")
    start_time = time.time()
    proc = subprocess.run(
        [sys.executable, str(SYNTHESIZER), str(temp_input), str(temp_results)],
        cwd=str(ROOT),
    )

    if proc.returncode != 0:
        print(f"Error during synthesis! Return code: {proc.returncode}", file=sys.stderr)
        sys.exit(proc.returncode)

    elapsed = time.time() - start_time
    print(f"Synthesis completed in {elapsed:.1f}s ({total_clips / max(1, elapsed):.1f} clips/s)")

    with open(temp_results, "r", encoding="utf-8") as f:
        results = json.load(f)

    # Generate the offline player HTML
    player_path = BATCHES_DIR / f"{batch_path.stem}-player.html"
    generate_player_html(batch_path.stem, results, player_path)
    print(f"[+] Local HTML Player created: {player_path}")

    # Clean up exec file
    temp_input.unlink(missing_ok=True)
    return player_path


def main():
    parser = argparse.ArgumentParser(description="Synthesize local audio batch")
    parser.add_argument("--batch", default="batch-01", help="Batch ID, filename, or 'all'")
    parser.add_argument("--limit", type=int, default=0, help="Optional limit for dry-run/preview")
    parser.add_argument("--serve", action="store_true", help="Start local review server after generation")
    parser.add_argument("--port", type=int, default=8768, help="Port for local review server")
    args = parser.parse_args()

    if args.batch.lower() == "all":
        batch_files = sorted([
            f for f in BATCHES_DIR.glob("batch-*.json")
            if not f.name.endswith("-results.json") and not f.name.endswith("-exec.json")
        ])
        print(f"Running synthesis for all {len(batch_files)} batches...")
        for b in batch_files:
            process_single_batch(b, args.limit)
    else:
        batch_path = resolve_batch_file(args.batch)
        process_single_batch(batch_path, args.limit)

    generate_master_index()

    if args.serve:
        print(f"\nStarting local listening server on http://127.0.0.1:{args.port}/index.html")
        print("Press Ctrl+C to stop.")
        os.chdir(str(BATCHES_DIR))
        Handler = http.server.SimpleHTTPRequestHandler
        with socketserver.TCPServer(("127.0.0.1", args.port), Handler) as httpd:
            try:
                httpd.serve_forever()
            except KeyboardInterrupt:
                print("\nServer stopped.")


if __name__ == "__main__":
    main()
