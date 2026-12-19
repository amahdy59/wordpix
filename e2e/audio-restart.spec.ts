import { mkdtempSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import en from "../src/i18n/en.json" with { type: "json" };
import ar from "../src/i18n/ar.json" with { type: "json" };
import { chromium, test, expect, type BrowserContext } from "@playwright/test";

async function observe(context: BrowserContext, lang: "en" | "ar") {
  await context.addInitScript((language) => {
    localStorage.setItem("wordpix:interface-lang", language);
    const events: string[] = [];
    Object.assign(window, { recordedPlayback: events });
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      this.addEventListener("playing", () => events.push(this.currentSrc), { once: true });
      return play.call(this);
    };
  }, lang);
}
for (const language of ["en", "ar"] as const) {
  test(`saved recording survives a browser restart offline (${language})`, async ({
    browserName,
  }, info) => {
    expect(browserName).toBe("chromium");
    test.setTimeout(180000);
    const base = `http://localhost:${process.env.WORDPIX_E2E_PORT ?? "6173"}/wordpix/`;
    const copy = language === "en" ? en : ar;
    const profile = mkdtempSync(join(tmpdir(), "wordpix-audio-"));
    let context = await chromium.launchPersistentContext(profile, {
      headless: true,
      serviceWorkers: "allow",
      viewport: { width: 390, height: 844 },
    });
    try {
      await observe(context, language);
      let page = await context.newPage();
      await page.goto(base + "#/settings");
      await expect(page.getByRole("heading", { level: 1, name: copy.settings.title })).toBeVisible({
        timeout: 30000,
      });
      await page.evaluate(async () => {
        await navigator.serviceWorker.ready;
      });
      await page.reload();
      await expect
        .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)))
        .toBe(true);
      await page.getByLabel(copy.reviewUpdate.offlineTitle).selectOption("bathroom");
      await page.getByRole("button", { name: copy.reviewUpdate.downloadText, exact: true }).click();
      await expect(
        page.getByRole("status").filter({ hasText: copy.reviewUpdate.offline_ready })
      ).toBeVisible({ timeout: 45000 });
      await page.goto(base + "#/learn/bathroom/study/learn/learn-essential");
      const listen = page.getByRole("button", {
        name: copy.study.listenTo.replace("{label}", "Toilet"),
        exact: true,
      });
      await listen.click();
      await page.waitForFunction(() =>
        (window as unknown as { recordedPlayback: string[] }).recordedPlayback.some((x) =>
          x.startsWith("https:")
        )
      );
      await expect
        .poll(() =>
          page.evaluate(async () => {
            const db = await new Promise<IDBDatabase>((resolve, reject) => {
              const r = indexedDB.open("wordpix_offline_db");
              r.onsuccess = () => resolve(r.result);
              r.onerror = () => reject(r.error);
            });
            try {
              return await new Promise<number>((resolve, reject) => {
                const r = db.transaction("audio_cache").objectStore("audio_cache").count();
                r.onsuccess = () => resolve(r.result);
                r.onerror = () => reject(r.error);
              });
            } finally {
              db.close();
            }
          })
        )
        .toBeGreaterThan(0);
      await context.close();
      context = await chromium.launchPersistentContext(profile, {
        headless: true,
        serviceWorkers: "allow",
        viewport: { width: 390, height: 844 },
      });
      await observe(context, language);
      await context.setOffline(true);
      page = await context.newPage();
      await page.goto(base + "#/learn/bathroom/study/learn/learn-essential", {
        waitUntil: "domcontentloaded",
      });
      await page
        .getByRole("button", {
          name: copy.study.listenTo.replace("{label}", "Toilet"),
          exact: true,
        })
        .click();
      await page.waitForFunction(() =>
        (window as unknown as { recordedPlayback: string[] }).recordedPlayback.some((x) =>
          x.startsWith("blob:")
        )
      );
      await page.screenshot({ path: info.outputPath("offline-restart.png") });
    } finally {
      await context.close();
    }
  });
}
