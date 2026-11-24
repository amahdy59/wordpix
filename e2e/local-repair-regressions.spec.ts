import { test, expect } from "@playwright/test";
import { waitForStyles } from "./waitForStyles";
import { installCurriculumThumbnailFixture } from "./curriculumThumbnailFixture";

for (const track of ["business", "conversation"]) {
  test(`${track} reload restores question, unsubmitted choice and stable option order in real learner storage`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await installCurriculumThumbnailFixture(page);
    await page.goto(`/#/${track}/unit-01`);
    await waitForStyles(page);
    await page.getByText("All steps", { exact: true }).click();
    await page
      .getByRole("button", {
        name: track === "business" ? /Step 5 of 8.*Quiz/i : /Step 5 of 7.*Quiz/i,
      })
      .click();
    const options = page.getByRole("radio");
    await options.first().click();
    await page.getByRole("button", { name: /Check answer/i }).click();
    await page.getByRole("button", { name: /Next question/i }).click();
    const prompt = await page.locator("[data-question-prompt]").innerText();
    const order = await options.allTextContents();
    const choice = options.last();
    const name = await choice.getAttribute("aria-label");
    await choice.click();
    await expect(choice).toHaveAttribute("aria-checked", "true");
    // Wait for the real IndexedDB checkpoint, not an artificial localStorage fixture.
    await expect
      .poll(() =>
        page.evaluate(async (track) => {
          const db = await new Promise<IDBDatabase>((resolve, reject) => {
            const r = indexedDB.open("wordpix_offline_db", 3);
            r.onsuccess = () => resolve(r.result);
            r.onerror = () => reject(r.error);
          });
          try {
            return await new Promise<number>((resolve, reject) => {
              const r = db
                .transaction("learner_state")
                .objectStore("learner_state")
                .get("primary_state");
              r.onsuccess = () =>
                resolve(
                  r.result?.[track + "Progress"]?.["unit-01"]?.quizAttempt?.currentQuestionIndex === 1 && Object.keys(r.result?.[track + "Progress"]?.["unit-01"]?.quizAttempt?.draftAnswers ?? {}).length === 2 ? 1 : -1
                );
              r.onerror = () => reject(r.error);
            });
          } finally {
            db.close();
          }
        }, track)
      )
      .toBe(1);
    await page.reload();
    await waitForStyles(page);
    await expect(page.locator("[data-question-prompt]")).toHaveText(prompt);
    await expect(page.getByRole("radio", { name: name!, exact: true })).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(await page.getByRole("radio").allTextContents()).toEqual(order);
    await expect(page.getByRole("button", { name: /Check answer/i })).toBeEnabled();
    for (let question = 2; question <= 10; question++) {
      await page.getByRole("radio").first().click();
      await page.getByRole("button", { name: /Check answer/i }).click();
      await page.getByRole("button", { name: question === 10 ? /View results/i : /Next question/i }).click();
    }
    await expect(page.getByRole("heading", { name: /Quiz completed/i })).toBeVisible();
    const historyCount = () => page.evaluate(async track => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => { const r = indexedDB.open("wordpix_offline_db", 3); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
      try { return await new Promise<number>((resolve, reject) => { const r = db.transaction("learner_state").objectStore("learner_state").get("primary_state"); r.onsuccess = () => resolve(r.result?.[track + "Progress"]?.["unit-01"]?.quizHistory?.length ?? 0); r.onerror = () => reject(r.error); }); } finally { db.close(); }
    }, track);
    await expect.poll(historyCount).toBe(1);
    await page.reload();
    await expect(page.getByRole("heading", { name: /Quiz completed/i })).toBeVisible();
    await expect.poll(historyCount).toBe(1);
    expect(errors).toEqual([]);

  });
}

test("Arabic opening-question support is reachable and shows the actual translation", async ({
  page,
}) => {
  await installCurriculumThumbnailFixture(page);
  await page.goto("/#/conversation/unit-01");
  await waitForStyles(page);
  await page.getByRole("button", { name: /Arabic translation/i }).click();
  await expect(
    page.getByText("هل يمكنك العيش من دون هاتفك الذكي لمدة شهر؟", { exact: false })
  ).toBeVisible();
  await expect(page.getByText("ما أصعب شيء سيكون عليك فعله من دون هاتفك؟")).toBeVisible();
});

test("Pronunciation controls and main navigation reflow in Arabic with 200% text", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(() => {
    localStorage.setItem("wordpix:interface-lang", "ar");
    localStorage.setItem(
      "wordpix:learner:v2",
      JSON.stringify({
        version: 4,
        preferences: { theme: "dark" },
        accessibility: { reduceMotion: true, autoPlayAudio: false },
      })
    );
  });
  await page.goto("/#/pronunciation/lesson-01");
  await waitForStyles(page);
  await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
  const main = page.getByRole("main");
  const controls = await main.getByRole("button").all();
  for (const button of controls) {
    if (!(await button.isVisible())) continue;
    const rect = await button.boundingBox();
    expect(rect?.x).toBeGreaterThanOrEqual(-1);
    expect((rect?.x ?? 0) + (rect?.width ?? 0)).toBeLessThanOrEqual(321);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true
  );
});


test("all five main destinations stay reachable without covering enlarged-text content", async ({ page }) => {
  await page.setViewportSize({width:320,height:568});
  await page.goto("/#/learn");
  await waitForStyles(page);
  await expect(page.getByRole("heading", {level:1})).toBeVisible({timeout:30000});
  await page.evaluate(() => document.documentElement.style.fontSize="200%");
  const navigation = page.getByRole("navigation", { name: "Main navigation", exact: true });
  const summary = navigation.locator("summary");
  await summary.click();
  for (const name of ["Home","Learn","Practice","Library","Profile"]) await expect(navigation.getByRole("link",{name,exact:true})).toBeVisible();
  await navigation.getByRole("link",{name:"Practice",exact:true}).focus();
  await page.keyboard.press("Escape");
  await expect(summary).toBeFocused();
  await expect(navigation.locator("details")).not.toHaveAttribute("open");
  expect(await page.getByRole("main").evaluate(element => element.scrollWidth <= element.clientWidth+1)).toBe(true);
});


test("Pronunciation uses one controller row when the content width supports it", async ({ page }) => {
  await page.setViewportSize({width:638,height:900});
  await page.goto("/#/pronunciation/lesson-01");
  await waitForStyles(page);
  const previous=page.getByRole("button",{name:"Previous word pair",exact:true});
  const model=page.getByRole("button",{name:"Play model pronunciation",exact:true});
  const speed=page.getByRole("button",{name:"Playback: Normal",exact:true});
  const start=page.getByRole("button",{name:"Start listening",exact:true});
  const rectangles=await Promise.all([previous,model,speed,start].map(control=>control.boundingBox()));
  expect(Math.max(...rectangles.map(rect=>rect!.y))-Math.min(...rectangles.map(rect=>rect!.y))).toBeLessThan(2);
  for(const rect of rectangles) { expect(rect!.width).toBeGreaterThanOrEqual(44); expect(rect!.height).toBeGreaterThanOrEqual(44); }
});
