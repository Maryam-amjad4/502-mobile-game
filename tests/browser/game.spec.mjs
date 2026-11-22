import { test, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";

test("browser-only: real UI full match, suit/penalty responses, replay and pending history", async ({
  page,
}) => {
  await mkdir("docs/evidence", { recursive: true });
  const capture = async (name) => {
    await page.waitForTimeout(650);
    await page.screenshot({ path: `docs/evidence/${name}` });
  };
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://localhost:8081");
  await expect(
    page.getByRole("heading", { name: "Card duel", exact: true }),
  ).toBeVisible();
  await capture("web-home.png");
  await page.getByRole("button", { name: "Play vs Bot", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Round 1", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("You 0 · Bot 0", { exact: true })).toBeVisible();
  await capture("web-table.png");
  await page.setViewportSize({ width: 320, height: 640 });
  const draw = page.getByRole("button", { name: "Draw 1", exact: true });
  const box = await draw.boundingBox();
  expect(box.y + box.height).toBeLessThanOrEqual(640);
  await page.setViewportSize({ width: 390, height: 844 });
  const invalid = page
    .getByRole("button", { name: /unavailable; tap for explanation/ })
    .first();
  if (await invalid.count()) {
    await invalid.click();
    await expect(page.getByText(/Unavailable action/)).toBeVisible();
    await expect(
      page.getByText("You 0 · Bot 0", { exact: true }),
    ).toBeVisible();
  }
  let moves = 0,
    rounds = 0,
    suits = 0,
    effects = 0;
  for (let i = 0; i < 700; i++) {
    if (
      await page
        .getByRole("button", { name: "Play again", exact: true })
        .count()
    )
      break;
    const next = page.getByRole("button", { name: "Next round", exact: true });
    const radios = page.getByRole("radio");
    const plays = page.getByRole("button", { name: /, playable, play card$/ });
    const response = page.getByRole("button", {
      name: /^(Draw \d+|Accept skip|Pass · no cards available)$/,
    });
    if (await next.count()) {
      rounds++;
      await capture("web-round.png");
      console.log("Continuing a round from the real UI");
      await next.click();
    } else if (await radios.count()) {
      suits++;
      await capture("web-suit.png");
      await radios.first().click();
      await page.getByRole("button", { name: /^Call / }).click();
    } else if (await plays.count()) {
      if (
        await page
          .getByRole("button", { name: /^(Draw [2-9]\d*|Accept skip)$/ })
          .count()
      ) {
        effects++;
        await capture("web-effect.png");
      }
      await plays.first().click();
      moves++;
    } else if (await response.count()) {
      const label = await response.innerText();
      if (label !== "Draw 1") {
        effects++;
        await capture("web-effect.png");
      }
      await response.click();
      moves++;
    }
    await page.waitForTimeout(700); // Native bot pacing is cosmetic; observe actual committed UI.
  }
  await expect(
    page.getByRole("button", { name: "Play again", exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/Could not save/)).toBeVisible();
  await capture("web-match.png");
  console.log(
    JSON.stringify({
      browserOnly: true,
      moves,
      roundsContinued: rounds,
      suitCalls: suits,
      penaltyOrSkipChoices: effects,
    }),
  );
  await page.getByRole("button", { name: "History", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Not yet synced", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(/^History unavailable.*Firebase is not configured/),
  ).toBeVisible();
  await capture("web-history-pending.png");
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await page.getByRole("button", { name: "Play again", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Round 1", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("You 0 · Bot 0", { exact: true })).toBeVisible();
  await page.goto("http://localhost:8081/history");
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Not yet synced", exact: true }),
  ).toBeVisible();
  // Direct route after reload has fresh in-memory game state; pending metadata persists.
  await page.goto("http://localhost:8081");
  await page.getByRole("button", { name: "Play vs Bot", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Round 1", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("You 0 · Bot 0", { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
  console.log(
    JSON.stringify({
      browserOnly: true,
      moves,
      roundsContinued: rounds,
      suitCalls: suits,
      penaltyOrSkipChoices: effects,
    }),
  );
});
