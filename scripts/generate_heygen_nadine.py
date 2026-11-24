"""Local-only, resumable Nadine recordings using only HeyGen's promotional model."""
import argparse
from contextlib import contextmanager
from datetime import datetime, timezone
import getpass
import hashlib
import html
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.parse import urlparse
from urllib.request import build_opener, HTTPRedirectHandler, Request
import uuid
import wave

ROOT = Path(__file__).resolve().parents[1]
# Avoid OneDrive and Windows Store Python's AppData filesystem redirection.
OUTPUT = Path(os.environ.get("WORDPIX_AUDIO_HOME", Path.home() / "WordPixAudio")) / "heygen-nadine"
MODEL = "heygen-voice-1-turbo-free"
VOICE = "83548de556df48ba8c09c42a57c51d85"
END = datetime(2026, 12, 1, tzinfo=timezone.utc)
API = "https://api.heygen.com/v3/models/audio/tts"
PROFILE = {"model": MODEL, "voice_id": VOICE, "language": "en"}
MAX_AUDIO_BYTES = 64 * 1024 * 1024


class StopRun(RuntimeError):
    """Stop safely without changing provider, model, or existing recordings."""


def digest(value):
    return hashlib.sha256(value).hexdigest()


def encoded(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True).encode("utf-8")


def payload(item):
    return {**PROFILE, "text": item["text"]}


def identity(text):
    return digest(encoded(payload({"text": text})))


def utc_now():
    return datetime.now(timezone.utc)


def check_promotion(now=None):
    if (now or utc_now()) >= END:
        raise StopRun("Promotion cutoff reached. No API request sent; paid models are disabled.")


def check_editorial_hold(directory=OUTPUT):
    if (directory / "editorial-hold.json").exists():
        raise StopRun("Editorial hold: this snapshot contains unreviewed content. No generation request sent. See docs/CONTENT_NATURALNESS_AUDIT_2026-11-04.md.")


def save_json(target, value):
    target.parent.mkdir(parents=True, exist_ok=True)
    temporary = target.with_name(target.name + ".tmp-" + uuid.uuid4().hex)
    try:
        with temporary.open("xb") as handle:
            handle.write(encoded(value))
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(temporary, target)
    finally:
        temporary.unlink(missing_ok=True)


@contextmanager
def run_lock(directory):
    """OS lock is released even if the worker crashes; no stale-PID override."""
    directory.mkdir(parents=True, exist_ok=True)
    with (directory / "worker.lock").open("a+b") as handle:
        if handle.tell() == 0:
            handle.write(b"0")
            handle.flush()
        handle.seek(0)
        try:
            if os.name == "nt":
                import msvcrt
                msvcrt.locking(handle.fileno(), msvcrt.LK_NBLCK, 1)
            else:
                import fcntl
                fcntl.flock(handle.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError:
            raise StopRun("Another worker holds this output folder. Wait for it to finish.") from None
        try:
            yield
        finally:
            handle.seek(0)
            if os.name == "nt":
                msvcrt.locking(handle.fileno(), msvcrt.LK_UNLCK, 1)
            else:
                fcntl.flock(handle.fileno(), fcntl.LOCK_UN)


def make_plan(source):
    rows = source.get("rows")
    if not isinstance(rows, list):
        raise StopRun("Input must be a recording plan with a rows array.")
    unique = {}
    for row in rows:
        if not isinstance(row, dict) or row.get("language") != "en":
            continue
        text = row.get("text")
        if not isinstance(text, str) or not text.strip() or len(text) > 5000:
            raise StopRun("Invalid English text or over 5,000 characters; review the source plan.")
        key = identity(text)
        sources = row.get("sources", [])
        if not isinstance(sources, list) or not all(isinstance(s, str) for s in sources):
            raise StopRun("Invalid source metadata.")
        if key not in unique:
            unique[key] = {"id": key, "text": text, "sources": sources}
    if not unique:
        raise StopRun("Input has no English recordings.")
    items = list(unique.values())
    # A small first run samples real words, sentences, dialogue, and passages.
    pilot = []
    for low, high, count in [(1, 25, 3), (26, 120, 3), (121, 350, 3), (351, 1000, 3)]:
        candidates = [i for i in items if low <= len(i["text"]) <= high]
        seen_sources = set()
        for item in candidates:
            category = (item["sources"] or [""])[0].split(":")[0]
            if category not in seen_sources:
                pilot.append(item)
                seen_sources.add(category)
                if len(seen_sources) == count:
                    break
    pilot_ids = {i["id"] for i in pilot}
    remaining = sorted((i for i in items if i["id"] not in pilot_ids),
                       key=lambda i: (not any(s.startswith("vocabulary:") for s in i["sources"]), len(i["text"]), i["id"]))
    return {"version": 1, "profile": PROFILE, "sourceGeneratedAt": source.get("generatedAt"),
            "items": pilot + remaining}


def prepare(source_path, directory=OUTPUT):
    raw = source_path.read_bytes()
    plan = make_plan(json.loads(raw))
    plan["sourceSha256"] = digest(raw)
    target = directory / "plan.json"
    if target.exists():
        current = load_plan(directory)
        if current["sourceSha256"] != plan["sourceSha256"]:
            raise StopRun("A different snapshot is already frozen here; existing plan was preserved.")
        return current
    save_json(target, plan)
    return plan


def load_plan(directory=OUTPUT):
    target = directory / "plan.json"
    if not target.exists():
        raise StopRun("Run the plan command first (no API calls).")
    plan = json.loads(target.read_text(encoding="utf-8"))
    if plan.get("version") != 1 or plan.get("profile") != PROFILE or not plan.get("items"):
        raise StopRun("Invalid plan or a different model/voice; refusing to run.")
    seen = set()
    for item in plan["items"]:
        if (not isinstance(item.get("text"), str) or not item["text"].strip()
                or len(item["text"]) > 5000 or item.get("id") != identity(item["text"])
                or item["id"] in seen):
            raise StopRun("Plan integrity check failed.")
        seen.add(item["id"])
    return plan


def paths(directory, item):
    key = item["id"]
    return (directory / "clips" / key[:2] / (key + ".wav"),
            directory / "receipts" / key[:2] / (key + ".json"))


def validate_audio(file):
    if not file.is_file() or file.stat().st_size < 512 or file.stat().st_size > MAX_AUDIO_BYTES:
        raise StopRun("Missing, empty, or oversized WAV recording.")
    try:
        with wave.open(str(file), "rb") as audio:
            frames = audio.getnframes()
            expected = frames * audio.getnchannels() * audio.getsampwidth()
            actual = 0
            has_signal = False
            silence = 128 if audio.getsampwidth() == 1 else 0
            while chunk := audio.readframes(65536):
                actual += len(chunk)
                has_signal |= any(b != silence for b in chunk)
            duration = frames / audio.getframerate()
            if expected != actual or duration < .1 or not has_signal:
                raise StopRun("Truncated, silent, or empty WAV; not marked complete.")
    except (wave.Error, EOFError):
        raise StopRun("Invalid PCM WAV; not marked complete.") from None
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        try:
            import imageio_ffmpeg
            ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
        except ImportError:
            raise StopRun("Install imageio-ffmpeg or provide ffmpeg on PATH.") from None
    result = subprocess.run([ffmpeg, "-hide_banner", "-loglevel", "error", "-i", str(file),
                             "-f", "null", "-"], capture_output=True, timeout=120)
    if result.returncode or result.stderr:
        raise StopRun("WAV decoding failed; existing files were preserved.")
    return {"bytes": file.stat().st_size, "sha256": digest(file.read_bytes()), "duration": duration}


def allowed_audio_url(url):
    try:
        parsed = urlparse(url)
        host = parsed.hostname or ""
        allowed = any(host == d or host.endswith("." + d) for d in ("heygen.ai", "heygen.com"))
        if parsed.scheme != "https" or not allowed or parsed.username or parsed.password or parsed.port not in (None, 443):
            raise ValueError()
    except (ValueError, TypeError):
        raise StopRun("Untrusted audio URL; refusing to download.") from None
    return url


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise StopRun("Unexpected redirect; refusing to forward credentials or download.")


def request_audio(item, key):
    """No configurable endpoint/model and no paid fallback, including on errors."""
    check_promotion()
    request = Request(API, data=encoded(payload(item)), method="POST",
                      headers={"X-Api-Key": key, "Content-Type": "application/json",
                               "Idempotency-Key": item["id"]})
    try:
        with build_opener(NoRedirect()).open(request, timeout=90) as response:
            raw = response.read(1024 * 1024 + 1)
            if len(raw) > 1024 * 1024:
                raise StopRun("Oversized generation response.")
            body = json.loads(raw)
    except HTTPError as error:
        # Never print response bodies, request headers, URLs, or credentials.
        code = error.code
        error.close()
        raise StopRun(f"HeyGen HTTP {code}. Run stopped; no paid fallback. Retry later for 429/5xx.") from None
    except (URLError, TimeoutError, OSError):
        raise StopRun("HeyGen network failure. Progress saved; rerun to resume.") from None
    except (ValueError, TypeError):
        raise StopRun("Invalid generation response.") from None
    data = body.get("data") if isinstance(body, dict) else None
    if not isinstance(data, dict) or not isinstance(data.get("audio_url"), str):
        raise StopRun("Generation response has no audio URL; run stopped.")
    return allowed_audio_url(data["audio_url"])


def download(url, temporary):
    try:
        with build_opener(NoRedirect()).open(allowed_audio_url(url), timeout=90) as response, temporary.open("xb") as handle:
            size = 0
            while chunk := response.read(65536):
                size += len(chunk)
                if size > MAX_AUDIO_BYTES:
                    raise StopRun("Audio exceeds local size limit.")
                handle.write(chunk)
            handle.flush()
            os.fsync(handle.fileno())
    except (HTTPError, URLError, TimeoutError, OSError):
        raise StopRun("Audio download failed. Render URL saved for retry; no regeneration requested.") from None


def process_item(item, key, directory=OUTPUT):
    audio, receipt_path = paths(directory, item)
    receipt = json.loads(receipt_path.read_text(encoding="utf-8")) if receipt_path.exists() else None
    if receipt and (receipt.get("id") != item["id"] or receipt.get("profile") != PROFILE):
        raise StopRun("Receipt identity mismatch; refusing to replace it.")
    if receipt and receipt.get("status") not in {"requesting", "rendered", "complete"}:
        raise StopRun("Unknown receipt state; preserved for manual review.")
    if receipt and receipt.get("status") == "complete":
        actual = validate_audio(audio)
        if actual["sha256"] != receipt.get("sha256"):
            raise StopRun("Completed recording changed on disk; preserved for manual review.")
        return False
    if audio.exists() and not (receipt and receipt.get("status") == "rendered"):
        raise StopRun("Unowned local recording exists; refusing to overwrite it.")
    if shutil.disk_usage(directory).free < MAX_AUDIO_BYTES * 2:
        raise StopRun("Less than 128 MiB free. Run stopped before requesting or downloading more audio.")
    if not receipt or receipt.get("status") != "rendered":
        receipt = {"id": item["id"], "profile": PROFILE, "status": "requesting"}
        save_json(receipt_path, receipt)
        url = request_audio(item, key)
        receipt = {**receipt, "status": "rendered", "audio_url": url}
        save_json(receipt_path, receipt)
    if not audio.exists():
        audio.parent.mkdir(parents=True, exist_ok=True)
        temporary = audio.with_name(audio.name + ".tmp-" + uuid.uuid4().hex)
        try:
            download(receipt["audio_url"], temporary)
            validate_audio(temporary)
            # Exclusive atomic publication: an existing take is never overwritten.
            os.link(temporary, audio)
        finally:
            temporary.unlink(missing_ok=True)
    details = validate_audio(audio)
    save_json(receipt_path, {"id": item["id"], "profile": PROFILE, "status": "complete",
                             "completedAt": utc_now().isoformat(), **details})
    return True


def status(plan, directory=OUTPUT, verify=False):
    complete = 0
    rendered = 0
    receipt_ids = {p.stem for p in (directory / "receipts").glob("*/*.json")}
    for item in plan["items"]:
        audio, receipt_path = paths(directory, item)
        if item["id"] not in receipt_ids:
            continue
        receipt = json.loads(receipt_path.read_text(encoding="utf-8"))
        if receipt.get("id") != item["id"] or receipt.get("profile") != PROFILE:
            raise StopRun("Receipt identity mismatch.")
        if receipt.get("status") not in {"requesting", "rendered", "complete"}:
            raise StopRun("Unknown receipt state; manual review required.")
        if receipt.get("status") == "complete":
            if not audio.exists() or audio.stat().st_size != receipt.get("bytes"):
                raise StopRun("Completed recording missing or size changed; manual review required.")
            if verify and validate_audio(audio)["sha256"] != receipt.get("sha256"):
                raise StopRun("Completed recording checksum changed.")
            complete += 1
        elif receipt.get("status") == "rendered":
            rendered += 1
    result = {"clips": len(plan["items"]), "characters": sum(len(i["text"]) for i in plan["items"]),
              "complete": complete, "renderedAwaitingDownload": rendered,
              "remaining": len(plan["items"]) - complete, "sourceGeneratedAt": plan["sourceGeneratedAt"],
              "model": MODEL, "voice": "Nadine", "output": str(directory)}
    print(json.dumps(result, indent=2), flush=True)
    return result


def create_review(plan, directory=OUTPUT):
    sections = []
    receipt_ids = {p.stem for p in (directory / "receipts").glob("*/*.json")}
    for item in reversed(plan["items"]):
        audio, receipt_path = paths(directory, item)
        if item["id"] not in receipt_ids:
            continue
        receipt = json.loads(receipt_path.read_text(encoding="utf-8"))
        if receipt.get("status") != "complete":
            continue
        label = f"Nadine recording {item['id'][:12]}"
        relative = audio.relative_to(directory).as_posix()
        sections.append(f'<section><h2>{html.escape(label)}</h2><p>{html.escape(item["text"])}</p>'
                        f'<audio controls preload="none" aria-label="{label}" src="{relative}"></audio>'
                        f'<p><a href="{relative}" download>Download WAV</a></p></section>')
        if len(sections) == 50:
            break
    page = ('<!doctype html><html lang="en"><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1">'
            '<title>Nadine local recordings</title><style>'
            'body{font:18px/1.6 system-ui,sans-serif;color:#17243a;background:white;max-width:900px;margin:32px auto;padding:0 20px}'
            'section{border-top:2px solid #67758a;padding:20px 0}audio{width:100%;min-height:54px}'
            'a{display:inline-flex;min-height:44px;align-items:center;color:#003d85}'
            ':focus-visible{outline:3px solid #003d85;outline-offset:4px}</style>'
            '<h1>Nadine local recordings</h1><p>Up to 50 completed entries from the latest part of the plan. '
            'Review exact wording, pronunciation, pace, and clipped endings. '
            'Validated audio bytes do not establish pronunciation quality. Original app recordings are unchanged.</p>'
            + ''.join(reversed(sections)) + '</html>')
    target = directory / "listen.html"
    target.write_text(page, encoding="utf-8")
    print(f"Listening page: {target}", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=["plan", "run", "status", "verify", "review"])
    parser.add_argument("--input", type=Path, default=ROOT / "output/recorded-audio/plan.json")
    parser.add_argument("--limit", type=int, default=12, help="Maximum new completions this run (default: 12)")
    parser.add_argument("--requests-per-minute", type=int, default=20)
    parser.add_argument("--max-minutes", type=int, default=30)
    args = parser.parse_args()
    if args.limit < 1 or not 1 <= args.requests_per_minute <= 60 or args.max_minutes < 1:
        parser.error("Positive limits required; requests per minute must be between 1 and 60.")
    with run_lock(OUTPUT):
        if args.command == "plan":
            plan = prepare(args.input.resolve())
        else:
            plan = load_plan()
        summary = status(plan, verify=args.command == "verify")
        if args.command == "review":
            create_review(plan)
        if args.command != "run" or not summary["remaining"]:
            return
        check_editorial_hold()
        check_promotion()
        key = os.environ.get("HEYGEN_API_KEY") or getpass.getpass("HeyGen API key (hidden, not saved): ")
        if not key.strip():
            raise StopRun("HEYGEN_API_KEY is empty.")
        started = time.monotonic()
        last_attempt = 0.0
        completed = 0
        for item in plan["items"]:
            audio, receipt_path = paths(OUTPUT, item)
            if receipt_path.exists():
                receipt = json.loads(receipt_path.read_text(encoding="utf-8"))
                if receipt.get("status") == "complete":
                    # Full hash/decode checks on explicit verify, size check in status.
                    continue
            if completed >= args.limit or time.monotonic() - started >= args.max_minutes * 60:
                break
            check_promotion()
            delay = 60 / args.requests_per_minute - (time.monotonic() - last_attempt)
            if delay > 0:
                time.sleep(delay)
            if time.monotonic() - started >= args.max_minutes * 60:
                break
            last_attempt = time.monotonic()
            if process_item(item, key):
                completed += 1
                print(f"Saved {completed}/{args.limit}: {item['id'][:12]}", flush=True)
        status(plan)
        create_review(plan)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("Stopped. Progress is saved; rerun the same command to resume.", file=sys.stderr)
        sys.exit(130)
    except (StopRun, OSError, ValueError, KeyError, subprocess.SubprocessError) as error:
        # Do not expose raw third-party exceptions, which may contain signed URLs.
        print(str(error) if isinstance(error, StopRun) else "Local input, storage, or validation error; progress preserved.", file=sys.stderr)
        sys.exit(1)
