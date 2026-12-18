import { test, expect, type Page } from "@playwright/test";

async function recovery(
  page: Page,
  { invalidCode = false, failSend = false } = {},
) {
  const requests: { path: string; body: Record<string, string> }[] = [];
  await page.route("https://auth.example.com/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/token"))
      return route.fulfill({ status: 401, json: {} });
    const body = route.request().postDataJSON();
    requests.push({ path, body });
    if (path.endsWith("/forget-password/email-otp"))
      return route.fulfill(
        failSend
          ? {
              status: 429,
              json: { code: "TOO_MANY_REQUESTS", message: "Too many attempts" },
            }
          : { json: { success: true } },
      );
    if (path.endsWith("/email-otp/reset-password"))
      return route.fulfill(
        invalidCode
          ? {
              status: 400,
              json: { code: "INVALID_OTP", message: "Invalid OTP" },
            }
          : { json: { success: true } },
      );
    if (path.endsWith("/sign-out"))
      return route.fulfill({ json: { success: true } });
    return route.fulfill({ status: 404, json: {} });
  });
  return requests;
}
async function requestCode(page: Page) {
  await page.goto("/login");
  await page
    .getByRole("link", { name: "Forgot password?", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Forgot your password?" }),
  ).toBeVisible();
  await page.getByLabel("Email", { exact: true }).fill("existing@example.com");
  await page
    .getByRole("button", { name: "Send reset code", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Set a new password" }),
  ).toBeVisible();
}

test("recovery sends an email code and resets the password through Neon", async ({
  page,
}) => {
  const requests = await recovery(page);
  await requestCode(page);
  expect(requests[0]?.body).toEqual({ email: "existing@example.com" });
  await expect(page.getByRole("status")).toContainText("If an account exists");
  await page.getByLabel("Reset code", { exact: true }).fill("123456");
  await page
    .getByLabel("New password", { exact: true })
    .fill("a stronger new password");
  await page
    .getByLabel("Confirm new password", { exact: true })
    .fill("a stronger new password");
  await page
    .getByRole("button", { name: "Reset password", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Password updated" }),
  ).toBeVisible();
  expect(
    requests.find((r) => r.path.endsWith("/email-otp/reset-password"))?.body,
  ).toEqual({
    email: "existing@example.com",
    otp: "123456",
    password: "a stronger new password",
  });
  await page
    .getByRole("link", { name: "Back to sign in", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Sign in to Trail" }),
  ).toBeVisible();
});

test("password mismatch stays local and invalid codes remain recoverable", async ({
  page,
}) => {
  const requests = await recovery(page, { invalidCode: true });
  await requestCode(page);
  await page.getByLabel("Reset code", { exact: true }).fill("123456");
  await page
    .getByLabel("New password", { exact: true })
    .fill("a stronger new password");
  await page
    .getByLabel("Confirm new password", { exact: true })
    .fill("a different new password");
  await page
    .getByRole("button", { name: "Reset password", exact: true })
    .click();
  await expect(page.getByRole("alert")).toHaveText(
    "The passwords do not match.",
  );
  expect(
    requests.filter((r) => r.path.endsWith("/email-otp/reset-password")),
  ).toHaveLength(0);
  await page
    .getByLabel("Confirm new password", { exact: true })
    .fill("a stronger new password");
  await page
    .getByRole("button", { name: "Reset password", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText(
    "incorrect or has expired",
  );
  await expect(
    page.getByRole("button", { name: "Reset password", exact: true }),
  ).toBeEnabled();
});

test("resend has a cooldown and the reset screen survives reload", async ({
  page,
}) => {
  await page.clock.install();
  const requests = await recovery(page);
  await requestCode(page);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Set a new password" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Resend code in/ }),
  ).toBeDisabled();
  await page.clock.fastForward(61000);
  await page.getByRole("button", { name: "Resend code", exact: true }).click();
  expect(
    requests.filter((r) => r.path.endsWith("/forget-password/email-otp")),
  ).toHaveLength(2);
  await expect(
    page.getByRole("button", { name: /Resend code in/ }),
  ).toBeDisabled();
});

test("request failures explain rate limits without claiming an email was sent", async ({
  page,
}) => {
  await recovery(page, { failSend: true });
  await page.goto("/forgot-password");
  await expect(
    page.getByRole("heading", { name: "Forgot your password?" }),
  ).toBeVisible();
  await page.getByLabel("Email", { exact: true }).fill("existing@example.com");
  await page
    .getByRole("button", { name: "Send reset code", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("Too many attempts");
  await expect(
    page.getByRole("heading", { name: "Forgot your password?" }),
  ).toBeVisible();
});

test("opening reset without requesting a code returns to email entry", async ({
  page,
}) => {
  await recovery(page);
  await page.goto("/reset-password");
  await expect(page).toHaveURL(/\/forgot-password$/);
  await expect(
    page.getByRole("heading", { name: "Forgot your password?" }),
  ).toBeVisible();
});
