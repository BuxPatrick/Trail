import { test, expect } from "@playwright/test";

// Deterministic signed-out checks. Authenticated lifecycle coverage is in smoke.spec.ts.
test.beforeEach(async ({ page }) => {
  await page.route("https://auth.example.com/**", (route) =>
    route.fulfill({ status: 401, contentType: "application/json", body: "{}" }),
  );
});

test("a visitor can reach signup from the landing page and return to login", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Sign in to Trail" }),
  ).toBeVisible();
  if (process.env.TRAIL_SCREENSHOT_DIR)
    await page.screenshot({
      path: `${process.env.TRAIL_SCREENSHOT_DIR}/trail-login-desktop.png`,
      fullPage: true,
    });
  await page.getByRole("link", { name: "Create an account" }).click();
  await expect(
    page.getByRole("heading", { name: "Create your Trail account" }),
  ).toBeVisible();
  await expect(page.getByLabel("Name")).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();
  await page.getByRole("link", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test("a signed-out visitor to a project is sent to login", async ({ page }) => {
  await page.goto("/projects/00000000-0000-0000-0000-000000000000");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("button", { name: "Sign in" })).toBeEnabled();
});
