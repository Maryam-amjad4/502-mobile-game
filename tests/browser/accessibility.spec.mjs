import { test, expect } from "@playwright/test";

test("browser-only: reduced motion, repeated draw, and paused bot on Rules", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("http://localhost:8081");
  await page.getByRole("button", { name: "Play vs Bot", exact: true }).click();
  await expect(
    page.getByText("Your hand · 7 cards · Swipe for more", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Draw 1", exact: true }).dblclick();
  await expect(
    page.getByText("Your hand · 8 cards · Swipe for more", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.getByRole("button", { name: "How to Play", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "How to Play", exact: true }),
  ).toBeVisible();
  await page.waitForTimeout(1000);
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Bot's turn", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Your hand · 8 cards · Swipe for more", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Bot's turn", exact: true }),
  ).not.toBeVisible({ timeout: 4000 });
  expect(errors).toEqual([]);
});
