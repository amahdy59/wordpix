import { expect, test } from "@playwright/test";

test("onboarding keeps the starting action visible while goal choices scroll", async ({ page }) => {
  await page.goto("/#/onboarding/language", { waitUntil: "domcontentloaded" });
  const start = page.getByRole("button", { name: /start learning/i });
  await expect(start).toBeVisible();
  await expect
    .poll(async () => {
      const box = await start.boundingBox();
      return box ? box.y + box.height <= page.viewportSize()!.height : false;
    })
    .toBe(true);

  await page
    .locator('[role="group"][aria-labelledby="goal-group-heading"]')
    .scrollIntoViewIfNeeded();
  const box = await start.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.y + box!.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()!.width
  );
});

test("Home exposes the learning map beside the next lesson and review status", async ({ page }) => {
  await page.goto("/#/home", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("button", { name: "Start lesson" })).toBeVisible();
  await expect(page.getByText("Reviews follow your first lesson")).toBeVisible();
  await page.getByText(/Suggested vocabulary for your 10-minute daily plan/).click();
  await expect(page.getByText("Suggested daily word target")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Your courses" })).toBeVisible();
  await page.getByRole("button", { name: "View learning map" }).click();
  await expect(page).toHaveURL(/#\/learn$/);
  await expect(page.getByRole("button", { name: "Map" })).toBeVisible();
});

test("a new learner opens the selected starting unit without extra intro screens", async ({
  page,
}) => {
  await page.goto("/#/onboarding", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: /get started/i }).click();
  await expect(page).toHaveURL(/#\/onboarding\/language$/);
  await page.getByText("Intermediate", { exact: true }).click();
  await expect(page.getByRole("radio", { name: /B1/ })).toBeChecked();
  await page.getByRole("button", { name: /start learning/i }).click();
  await expect(page).toHaveURL(/#\/learn\/business-communication/);
});
