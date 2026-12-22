import { test, expect, type Locator, type Page } from "@playwright/test";

/**
 * Layout checks that only mean something against the production build.
 *
 * Each of these catches a bug that has already shipped once: the Filters button
 * took the whole row and sat on top of the search box beside it, because a
 * shared `w-full` and an appended `w-auto` resolved the wrong way round in the
 * built stylesheet. jsdom has no layout at all, so a unit test cannot see it.
 */

const VIEWPORTS = [
  { name: "small phone", width: 320, height: 640 },
  { name: "phone", width: 390, height: 844 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1280, height: 800 },
] as const;

/** Where the filter row folds behind its button (Tailwind's md breakpoint). */
const FOLDS_BELOW = 768;

interface Box {
  label: string;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Every control in the filter bar that is actually on screen, and where it sits. */
async function visibleFilterControls(page: Page): Promise<Box[]> {
  return page
    .locator('section[aria-label="Filter videos"]')
    .evaluate((section) =>
      [...section.querySelectorAll<HTMLElement>("button, input, select, a")]
        // getClientRects is empty for display:none, which is how a folded-away
        // panel and the desktop-hidden Filters button disappear.
        .filter((el) => el.getClientRects().length > 0)
        .map((el) => {
          const r = el.getBoundingClientRect();
          const label =
            el.getAttribute("aria-label") ||
            el.textContent?.trim().slice(0, 24) ||
            el.tagName;
          return {
            label,
            left: r.left,
            right: r.right,
            top: r.top,
            bottom: r.bottom,
          };
        }),
    );
}

/** Two boxes share area, ignoring the sub-pixel seams that adjacent boxes have. */
function overlaps(a: Box, b: Box): boolean {
  const slack = 0.5;
  return (
    a.left < b.right - slack &&
    b.left < a.right - slack &&
    a.top < b.bottom - slack &&
    b.top < a.bottom - slack
  );
}

async function openLibrary(page: Page, url = "/") {
  await page.goto(url);
  await expect(
    page.locator('section[aria-label="Filter videos"]'),
  ).toBeVisible();
}

/** On a phone the three axes sit behind one button; open it so they are on screen. */
async function revealAxes(page: Page, width: number) {
  if (width < FOLDS_BELOW) {
    await page.getByRole("button", { name: /^Filters/ }).click();
  }
  await expect(page.getByRole("button", { name: /^Year/ })).toBeVisible();
}

async function expectNoSidewaysScroll(page: Page) {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth, "the page scrolls sideways").toBeLessThanOrEqual(
    innerWidth,
  );
}

/** Whether a press at the middle of this element would land on it. */
async function isOnTopAtCentre(target: Locator): Promise<boolean> {
  return target.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(
      r.left + r.width / 2,
      r.top + r.height / 2,
    );
    return hit !== null && el.contains(hit);
  });
}

for (const { name, width, height } of VIEWPORTS) {
  test.describe(`${name} (${width}px)`, () => {
    test.use({ viewport: { width, height } });

    test("filter controls sit clear of each other and inside the screen", async ({
      page,
    }) => {
      await openLibrary(page);
      await revealAxes(page, width);

      const controls = await visibleFilterControls(page);
      // Three axes, plus the Filters button where the row folds.
      expect(controls.length).toBe(width < FOLDS_BELOW ? 4 : 3);

      for (const box of controls) {
        expect(
          box.left,
          `${box.label} starts off the left edge`,
        ).toBeGreaterThanOrEqual(0);
        expect(
          box.right,
          `${box.label} runs off the right edge`,
        ).toBeLessThanOrEqual(width);
      }

      for (let i = 0; i < controls.length; i++) {
        for (let j = i + 1; j < controls.length; j++) {
          expect(
            overlaps(controls[i], controls[j]),
            `"${controls[i].label}" overlaps "${controls[j].label}"`,
          ).toBe(false);
        }
      }

      await expectNoSidewaysScroll(page);
    });

    test("the Filters button only exists where the row folds", async ({
      page,
    }) => {
      await openLibrary(page);
      const button = page.getByRole("button", { name: /^Filters/ });

      if (width < FOLDS_BELOW) {
        await expect(button).toBeVisible();
        // Folded: the axes are out of the way until it is pressed.
        await expect(page.getByRole("button", { name: /^Year/ })).toBeHidden();
      } else {
        await expect(button).toBeHidden();
        await expect(page.getByRole("button", { name: /^Year/ })).toBeVisible();
      }
    });

    test("every open list stays on screen", async ({ page }) => {
      await openLibrary(page);
      await revealAxes(page, width);

      for (const axis of [/^Year/, /^People/, /^Location/]) {
        await page.getByRole("button", { name: axis }).click();
        const list = page.locator('[role="group"][aria-labelledby]').first();
        await expect(list).toBeVisible();

        const box = await list.boundingBox();
        expect(box, "the list has no box").not.toBeNull();
        expect(
          box!.x,
          "the list starts off the left edge",
        ).toBeGreaterThanOrEqual(0);
        expect(
          box!.x + box!.width,
          "the list runs off the right edge",
        ).toBeLessThanOrEqual(width);

        await page.keyboard.press("Escape");
        await expect(list).toBeHidden();
      }
    });

    test("a full set of picks does not widen the page", async ({ page }) => {
      // The Filters button grows a badge as picks accumulate, which is exactly
      // when a row that was tight enough empty stops being.
      await openLibrary(
        page,
        "/?year=2019&year=2020&year=2021&person=Stephen&person=Michael",
      );
      await expectNoSidewaysScroll(page);

      const controls = await visibleFilterControls(page);
      for (const box of controls) {
        expect(
          box.right,
          `${box.label} runs off the right edge`,
        ).toBeLessThanOrEqual(width);
      }
    });

    test("the player's arrows sit at either side of a full-width video", async ({
      page,
    }) => {
      // The arrows once took part in the row's layout instead of floating over
      // it: both ended up at the right edge, Next clipped away, and the video
      // pushed off the left with its play button.
      await page.goto("/vids/sea-of-love");
      const dialog = page.getByRole("dialog");
      const video = dialog.locator("video");
      const previous = dialog.getByRole("button", { name: "Previous video" });
      const next = dialog.getByRole("button", { name: "Next video" });
      await expect(video).toBeAttached();

      const stage = (await video.locator("..").boundingBox())!;
      const picture = (await video.boundingBox())!;
      expect(
        Math.abs(picture.x - stage.x),
        "the video is not flush with the left of its frame",
      ).toBeLessThanOrEqual(1);
      expect(
        Math.abs(picture.width - stage.width),
        "the video does not fill its frame",
      ).toBeLessThanOrEqual(1);

      const middle = stage.x + stage.width / 2;
      const left = (await previous.boundingBox())!;
      const right = (await next.boundingBox())!;
      expect(left.x, "Previous is cut off").toBeGreaterThanOrEqual(stage.x);
      expect(left.x + left.width, "Previous is not on the left").toBeLessThan(
        middle,
      );
      expect(right.x, "Next is not on the right").toBeGreaterThan(middle);
      expect(right.x + right.width, "Next is cut off").toBeLessThanOrEqual(
        stage.x + stage.width,
      );

      for (const arrow of [previous, next]) {
        expect(
          await isOnTopAtCentre(arrow),
          "something is painted over an arrow",
        ).toBe(true);
      }

      await next.click();
      await expect(page).not.toHaveURL(/sea-of-love/);
      await previous.click();
      await expect(page).toHaveURL(/sea-of-love/);
    });
  });
}

test.describe("phone on its side (844x390)", () => {
  test.use({ viewport: { width: 844, height: 390 } });

  test("the header does not cover the player's Close button", async ({
    page,
  }) => {
    // The header once sat above the overlay. Only a short screen shows it: a
    // taller one centres the dialog clear of the header.
    await page.goto("/vids/sea-of-love");
    const dialog = page.getByRole("dialog");
    const close = dialog.getByRole("button", { name: "Close" });
    await expect(close).toBeVisible();

    expect(
      await isOnTopAtCentre(close),
      "something is painted over the Close button",
    ).toBe(true);

    // The page's own spacing once pushed the overlay down, leaving a strip of
    // header showing, and clickable, along the top.
    const headerShowsAtTop = await page.evaluate(
      () => document.elementFromPoint(100, 2)?.closest("header") !== null,
    );
    expect(headerShowsAtTop, "the overlay stops short of the top").toBe(false);

    await close.click();
    await expect(dialog).toBeHidden();
  });
});

test("anywhere on a card opens it, and closing returns to the same place", async ({
  page,
}) => {
  await openLibrary(page);
  const card = page.getByTestId("project-grid").locator("li").nth(12);
  await card.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => window.scrollY);
  expect(before).toBeGreaterThan(0);

  // Its top left corner, which is thumbnail: the link is only the title.
  await card.click({ position: { x: 20, y: 20 } });
  await expect(page.getByRole("dialog")).toBeVisible();

  for (const name of ["Copy link to this video", "Close"]) {
    const box = (await page.getByRole("button", { name }).boundingBox())!;
    expect(Math.min(box.width, box.height), `${name} is small`).toBeGreaterThanOrEqual(44);
  }

  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBe(before);
});

test("the first Tab reveals the skip link above the header", async ({
  page,
}) => {
  await openLibrary(page);
  const skipLink = page.getByRole("link", { name: "Skip to main content" });
  await expect(skipLink).not.toBeInViewport();

  await page.keyboard.press("Tab");
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeInViewport({ ratio: 1 });
  expect(
    await isOnTopAtCentre(skipLink),
    "the skip link is behind something",
  ).toBe(true);

  await page.keyboard.press("Enter");
  await expect(page.locator("#main-content")).toBeFocused();
  await expect(skipLink).not.toBeInViewport();
});

test("reduced motion stops transitions", async ({ page }) => {
  const cardTransition = () =>
    page
      .locator('[data-testid="project-grid"] article > div')
      .first()
      .evaluate((card) => getComputedStyle(card).transitionProperty);

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await openLibrary(page);
  expect(await cardTransition()).toBe("all");

  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await cardTransition()).toBe("none");
});
