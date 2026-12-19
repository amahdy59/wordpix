import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import en from "../src/i18n/en.json" with { type: "json" };
import ar from "../src/i18n/ar.json" with { type: "json" };
import { disableNarrationForContentTest } from "./audioFixture";

const routes = [
  "home",
  "learn",
  "practice",
  "library",
  "profile",
  "settings",
  "release-notes",
  "pronunciation",
  "pronunciation/lesson-01",
  "hadith",
  "hadith/lesson-1",
  "conversation",
  "business",
  "learn/bathroom/study/learn/learn-essential",
  "learn/bathroom/study/practice/practice-session",
];
for (const language of ["en", "ar"] as const) {
  test(`main flows, themes and accessibility (${language})`, async ({ page }, info) => {
    test.setTimeout(240000);
    const copy = language === "ar" ? ar : en;
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(
      (lang) => localStorage.setItem("wordpix:interface-lang", lang),
      language
    );
    await disableNarrationForContentTest(page);
    for (const route of routes) {
      await page.goto(`./#/${route}`, { waitUntil: "domcontentloaded" });
      await expect(page.getByRole("main")).toBeVisible();
      await expect(page.getByRole("main").getByRole("heading").first()).toBeVisible({
        timeout: 30000,
      });
      await expect(page.locator("html")).toHaveAttribute("dir", language === "ar" ? "rtl" : "ltr");
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)
      ).toBe(true);
      const scan = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "wcag2aaa"])
        .analyze();
      expect(scan.violations, `${language} ${route}`).toEqual([]);
      await page.screenshot({ path: info.outputPath(route.replaceAll("/", "-") + ".png") });
    }
    for (const theme of ["light", "dark"] as const) {
      await page.goto("./#/settings");
      await page
        .getByRole("group", { name: copy.settings.themeMode, exact: true })
        .getByRole("button", { name: copy.settings.theme[theme], exact: true })
        .click();
      if (theme === "dark") await expect(page.locator("html")).toHaveClass(/dark/);
      else await expect(page.locator("html")).not.toHaveClass(/dark/);
      for (const route of ["learn", "practice", "library", "profile", "settings"]) {
        await page.goto(`./#/${route}`);
        await expect(page.getByRole("main").getByRole("heading").first()).toBeVisible({
          timeout: 30000,
        });
        const scan = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag22aa", "wcag2aaa"])
          .analyze();
        expect(scan.violations, `${language} ${theme} ${route}`).toEqual([]);
      }
    }
    await page.goto("./#/settings");
    const contrast = page.getByRole("button", { name: new RegExp(copy.settings.highContrast) });
    if ((await contrast.getAttribute("aria-pressed")) !== "true") await contrast.click();
    const scan = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag22aa", "wcag2aaa"])
      .analyze();
    expect(scan.violations).toEqual([]);
    await page.getByRole("button", { name: copy.savedAudio.check, exact: true }).click();
    await expect(
      page
        .getByRole("status")
        .filter({ hasText: language === "ar" ? /تسجيل محفوظ/ : /saved recordings/ })
    ).toBeVisible();
    expect(errors).toEqual([]);
  });
  test(`text sizes and keyboard navigation (${language})`, async ({ page }, info) => {
    test.setTimeout(180000);
    await page.addInitScript(
      (lang) => localStorage.setItem("wordpix:interface-lang", lang),
      language
    );
    await disableNarrationForContentTest(page);
    for (const size of [100, 125, 150]) {
      await page.goto("./#/settings");
      const label = String(size)
        .replaceAll("1", language === "ar" ? "١" : "1")
        .replaceAll("0", language === "ar" ? "٠" : "0")
        .replaceAll("2", language === "ar" ? "٢" : "2")
        .replaceAll("5", language === "ar" ? "٥" : "5");
      await page.getByRole("button", { name: new RegExp(`^(${size}%|${label}[%٪])$`) }).click();
      for (const width of [320, 360, 390, 430, 768, 1366]) {
        await page.setViewportSize({ width, height: width < 700 ? 844 : 900 });
        await page.goto("./#/practice");
        const group = page.getByRole("radiogroup");
        await group.scrollIntoViewIfNeeded();
        await expect(group.getByRole("radio")).toHaveCount(4);
        const bounds = await group.getByRole("radio").evaluateAll((es) =>
          es.every((e) => {
            const b = e.getBoundingClientRect();
            return (
              b.width >= 44 &&
              b.height >= 44 &&
              [...e.querySelectorAll("span")].every((s) => {
                const r = s.getBoundingClientRect();
                return (
                  r.left >= b.left - 1 &&
                  r.right <= b.right + 1 &&
                  r.top >= b.top - 1 &&
                  r.bottom <= b.bottom + 1
                );
              })
            );
          })
        );
        expect(bounds, `${language} ${width} ${size}`).toBe(true);
        const first = group.getByRole("radio").first();
        await first.focus();
        await page.keyboard.press(language === "ar" ? "ArrowLeft" : "ArrowRight");
        await expect(group.getByRole("radio").nth(1)).toBeFocused();
        await expect(group.getByRole("radio").nth(1)).toHaveAttribute("aria-checked", "true");
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)
        ).toBe(true);
        if (size === 150 && (width === 320 || width === 1366))
          await page.screenshot({ path: info.outputPath(`${width}-${size}.png`) });
      }
    }
    await page.goto("./#/learn");
    const current = page.locator('button[aria-current="step"]');
    await current.scrollIntoViewIfNeeded();
    await current.focus();
    await expect(current).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/learn\//);
  });
}
