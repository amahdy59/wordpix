import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const language of ["en", "ar"] as const) {
  test(`learning journey and enlarged practice controls (${language})`, async ({ page }) => {
    await page.addInitScript(
      (lang) => localStorage.setItem("wordpix:interface-lang", lang),
      language
    );
    await page.goto("./#/learn");
    const current = page.locator('button[aria-current="step"]');
    await expect(current).toHaveCount(1);
    await current.scrollIntoViewIfNeeded();
    await expect(current).toBeVisible();
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag22aa", "wcag2aaa"])
      .analyze();
    expect(result.violations).toEqual([]);
    await current.click();
    await expect(page).toHaveURL(/lesson-entry|learn\//);

    await page.goto("./#/settings");
    await page.getByRole("button", { name: /150%|١٥٠٪|١٥٠%/ }).click();
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("./#/practice");
      const group = page.getByRole("radiogroup");
      await group.scrollIntoViewIfNeeded();
      await expect(group.getByRole("radio")).toHaveCount(4);
      const bounds = await group.getByRole("radio").evaluateAll((buttons) =>
        buttons.every((button) => {
          const b = button.getBoundingClientRect();
          const spans = [...button.querySelectorAll("span")];
          return (
            b.width >= 44 &&
            b.height >= 44 &&
            button.scrollHeight <= button.clientHeight + 2 &&
            spans.every((span) => {
              const r = span.getBoundingClientRect();
              return (
                r.left >= b.left && r.right <= b.right && r.top >= b.top && r.bottom <= b.bottom
              );
            })
          );
        })
      );
      expect(bounds).toBe(true);
      await expect(page.locator(".wp-bottom-tabs a:visible")).toHaveCount(5);
      expect(
        await page.locator(".wp-bottom-tabs a:visible").evaluateAll((links) =>
          links.every((link) => {
            const r = link.getBoundingClientRect();
            return r.width >= 44 && r.height >= 44;
          })
        )
      ).toBe(true);
    }
  });
}
