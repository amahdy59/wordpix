import { test, expect } from "@playwright/test";

for (const unit of ["bathroom", "numbers-counting"]) {
  test(`study loads one bounded scenario shard for ${unit}`, async ({ page }) => {
    const requests = new Set<string>();
    page.on("request", (request) => {
      if (/curriculum-scenarios-\d+-\d+-/.test(request.url())) requests.add(request.url());
    });
    await page.goto(`/wordpix/#/learn/${unit}/study/learn/learn-essential`);
    await expect(page.getByRole("searchbox")).toBeVisible({ timeout: 30000 });
    expect(requests.size).toBe(1);
    await expect(page.locator("#study-content")).toBeVisible();
  });
}

test("study remains usable when its optional scenario shard is unavailable", async ({ page }) => {
  await page.route(/curriculum-scenarios-\d+-\d+-.*\.js/, (route) => route.abort());
  await page.goto("/wordpix/#/learn/bathroom/study/learn/learn-essential");
  await expect(page.getByRole("searchbox")).toBeVisible({ timeout: 30000 });
  await expect(page.locator("#study-content")).toBeVisible();
  await expect(page.getByRole("button", { name: /listen to toilet/i })).toBeVisible();
});
