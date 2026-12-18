import { test, expect } from "@playwright/test";

for (const failure of ["token", "workspace"] as const) {
  test(`signup explains a ${failure} failure after the account has been created`, async ({
    page,
  }) => {
    let created = false;
    await page.route("https://auth.example.com/**", async (route) => {
      if (route.request().url().endsWith("/sign-up/email")) {
        created = true;
        return route.fulfill({
          json: {
            user: {
              id: "new-user",
              email: "new@example.com",
              name: "New User",
            },
            token: "session-fixture",
          },
        });
      }
      return route.fulfill(
        created && failure !== "token"
          ? { json: { token: "fixture-token" } }
          : { status: 401, json: { message: "Unauthorized" } },
      );
    });
    await page.route("http://127.0.0.1:5173/api/me", (route) =>
      route.fulfill({
        status: 503,
        json: {
          error: { code: "UNAVAILABLE", message: "Workspace unavailable" },
        },
      }),
    );
    await page.goto("/signup");
    await page.getByLabel("Name", { exact: true }).fill("New User");
    await page.getByLabel("Email", { exact: true }).fill("new@example.com");
    await page
      .getByLabel("Password", { exact: true })
      .fill("a sufficiently long password");
    await page
      .getByRole("button", { name: "Create account", exact: true })
      .click();
    await expect(page.getByRole("alert")).toContainText(
      "Your account was created",
    );
    await expect(
      page.getByRole("link", { name: "Sign in", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Create account", exact: true }),
    ).toBeEnabled();
    await expect(page).toHaveURL(/\/signup$/);
  });
}

test("sign-in reports provisioning failures without losing the form", async ({
  page,
}) => {
  let signedIn = false;
  await page.route("https://auth.example.com/**", (route) => {
    if (route.request().url().endsWith("/sign-in/email")) {
      signedIn = true;
      return route.fulfill({
        json: {
          user: { id: "u1", email: "user@example.com" },
          token: "session-fixture",
        },
      });
    }
    return route.fulfill(
      signedIn
        ? { json: { token: "fixture-token" } }
        : { status: 401, json: {} },
    );
  });
  await page.route("http://127.0.0.1:5173/api/me", (route) =>
    route.fulfill({
      status: 503,
      json: {
        error: { code: "UNAVAILABLE", message: "Workspace unavailable" },
      },
    }),
  );
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill("user@example.com");
  await page
    .getByLabel("Password", { exact: true })
    .fill("a sufficiently long password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText(
    "Please try signing in again",
  );
  await expect(page.getByLabel("Email", { exact: true })).toHaveValue(
    "user@example.com",
  );
  await expect(
    page.getByRole("button", { name: "Sign in", exact: true }),
  ).toBeEnabled();
});
