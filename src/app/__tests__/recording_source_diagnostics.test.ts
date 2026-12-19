import { beforeEach, it, expect } from "vitest";
import { recordingSource } from "../analytics/recordingSource";
import { readDiagnostics, recordDiagnostic } from "../analytics/localDiagnostics";
import { setDevicePreference } from "../shared/devicePreferences";
beforeEach(() => localStorage.clear());
it("records only approved recording families with consent", () => {
  expect(recordingSource("https://cdn.example/audio/heygen-v1/nadine/private.mp3")).toBe("heygen");
  expect(recordingSource("https://cdn.example/audio/edge-v1/voice/private.mp3")).toBe("edge");
  const event = {
    version: 1,
    occurredAt: new Date().toISOString(),
    event: {
      name: "media_failed",
      properties: {
        category: "audio",
        recordingSource: "heygen",
        url: "private-url",
        text: "private-text",
      },
    },
  };
  recordDiagnostic(event);
  expect(readDiagnostics()).toEqual([]);
  setDevicePreference("diagnostics-consent", true);
  recordDiagnostic(event);
  expect(readDiagnostics()[0].event.properties).toEqual({
    category: "audio",
    recordingSource: "heygen",
  });
  expect(JSON.stringify(readDiagnostics())).not.toContain("private");
});
