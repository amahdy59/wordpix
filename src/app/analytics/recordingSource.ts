export type RecordingSource = "reviewed" | "heygen" | "edge" | "legacy" | "local" | "unknown";

/** Only fixed categories leave this helper. Content, URLs and IDs never enter diagnostics. */
export function recordingSource(value: string): RecordingSource {
  if (value.startsWith("blob:")) return "local";
  try {
    const path = new URL(value, "https://local.invalid").pathname;
    if (path.includes("/audio/heygen-v1/")) return "heygen";
    if (path.includes("/audio/edge-v1/")) return "edge";
    if (/\/audio\/(additional|reviewed)/.test(path)) return "reviewed";
    if (/\/audio\//.test(path)) return "legacy";
  } catch {
    /* invalid media has no known category */
  }
  return "unknown";
}
