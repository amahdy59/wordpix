# Local Nadine recording plan

**Editorial hold, November 4:** the frozen snapshot includes mechanical story and
dialogue text. Generation is blocked by `editorial-hold.json` in the corpus folder.
Do not remove that hold or run the old bulk plan. See
[the content audit](CONTENT_NATURALNESS_AUDIT_2026-11-04.md). Existing clips and
receipts are preserved; only a separately reviewed replacement corpus may resume.

This standalone worker generates optional English recordings locally. It does
not upload media, change app playback, alter R2 references, replace ElevenLabs
recordings, or call OpenAI. No software release or voice selector is included.

The only model is `heygen-voice-1-turbo-free`, with Nadine voice ID
`83548de556df48ba8c09c42a57c51d85`. No command can select a paid model or Jonah.
HeyGen advertises free availability through November 30, 2026, with best-effort
capacity: <https://www.heygen.com/blog/heygen-voice-turbo>. The script refuses new
generation requests from December 1 UTC. This client guard cannot control a
provider changing its terms early; recheck the promotion before long runs.

## Recommended sequence

1. Freeze the existing English recording plan using `plan` below. This is a
   snapshot, not a fresh completeness audit. The November 2 plan contains
   96,316 English transcripts and 9,661,583 characters for one voice.
2. Generate the default twelve-clip pilot. Listen for missing words, pronunciation,
   speed, unnatural pauses, and clipped endings, including longer content.
3. If the pilot is suitable, run batches of 500–1,000 recordings. Keep the
   computer awake and connected. Review samples between batches and back up
   the entire output folder, including receipts and the frozen plan.
4. Finish before the promotion ends. At an assumed 20 successful requests/minute,
   the full snapshot takes at least about 80 hours, plus synthesis, download,
   validation, interruption and capacity delays. This is not an account quota.
   Raw WAV storage can be tens of GB; check free space before a long batch.
5. Run `verify` and review pronunciation quality before considering a separate
   app integration. Existing audio remains authoritative and unchanged.

## Commands (PowerShell, repository root)

Python must be available. Audio validation requires ffmpeg on PATH or the existing
`imageio-ffmpeg` Python dependency (`python -m pip install imageio-ffmpeg` if missing).

```powershell
# Offline planning: no API key and no generation requests.
python scripts/generate_heygen_nadine.py plan

# First run: asks for the key with hidden input if HEYGEN_API_KEY is unset.
# The key is never written into the plan, receipts, audio, or logs.
python scripts/generate_heygen_nadine.py run

# Each repeated run completes up to 500 additional clips, then exits.
python scripts/generate_heygen_nadine.py run --limit 500 --max-minutes 120

# A longer standalone run after the pilot has been reviewed.
python scripts/generate_heygen_nadine.py run --limit 1000 --max-minutes 240

python scripts/generate_heygen_nadine.py status
python scripts/generate_heygen_nadine.py verify
python scripts/generate_heygen_nadine.py review
python scripts/tests/heygen-nadine.test.py
```

Default pacing is at most 20 attempts/minute, one request at a time. Override
with `--requests-per-minute` (1–60) only if your account's actual capacity permits.
All failures stop the run; 429/5xx do not switch models or retry in a tight loop.
Wait and repeat the same command. No automatic provider top-ups are configured.

The script can run from a normal terminal after this chat ends; its direct
HeyGen requests do not consume Codex tokens. Building/debugging it in Codex does.

## Files and recovery

- `%USERPROFILE%/WordPixAudio/heygen-nadine/plan.json`: immutable English transcript snapshot, source
  checksum, voice/model profile, and original source labels. No R2 URLs copied.
- `%USERPROFILE%/WordPixAudio/heygen-nadine/clips/<prefix>/<hash>.wav`: original downloaded WAVs.
- `%USERPROFILE%/WordPixAudio/heygen-nadine/receipts/<prefix>/<hash>.json`: per-recording progress,
  completed-file checksum, measured duration and byte size. A pending render's
  URL is saved so download retries do not request speech again.

The output lives in your home folder, outside the repository and OneDrive. It also
avoids AppData redirection in Windows Store Python. The
`review` command builds `listen.html` there for listening in a browser without a
server. Rebuild it after each batch; it lists up to fifty completed takes from the
latest part of the plan. To use a larger local drive, set `WORDPIX_AUDIO_HOME`
to its parent folder before planning/running (the worker adds `heygen-nadine`).
Keep the same setting on future runs, or copy the entire corpus folder there first.
The worker stops before new work if less than 128 MiB remains. Identity hashes include the exact
transcript, voice, language and model; repeated text is generated once. The first
twelve entries sample several text lengths/source categories; remaining work
prioritizes vocabulary, then shorter texts. Source IDs stay in metadata; list
positions are never used as learner progress IDs.

Ctrl+C stops safely. Run the same command to resume. An OS lock prevents two
workers using this folder; it releases automatically on process exit. Each
completed receipt is saved atomically. The worker never overwrites an existing
WAV. `status` checks receipt identity, presence and size; `verify` additionally
checks SHA-256 and fully decodes every completed WAV. Completion means validated
media bytes, not human-verified pronunciation accuracy.

If the process dies before the generation response is saved, the same request
may be submitted again on resume. A stable idempotency header is sent, but provider
deduplication is not assumed. If a saved download URL expires, or an existing WAV
is corrupt, stop for manual review rather than deleting media or automatically
generating a replacement. Keep the original folder intact for diagnosis.

The worker uses the saved recording plan from `output/recorded-audio/plan.json`;
later content edits are intentionally not mixed into that frozen snapshot. A
future refreshed plan should be compared separately before adding new transcripts.
