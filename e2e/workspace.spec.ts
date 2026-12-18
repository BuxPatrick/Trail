import { test, expect, type Page } from "@playwright/test";
const projects = [
  {
    id: "p1",
    key: "STU",
    name: "Studio website",
    description: "A thoughtful new home for our ideas.",
    workspaceId: "w1",
  },
  {
    id: "p2",
    key: "APP",
    name: "The everyday app",
    description: "Small moments. Better experiences.",
    workspaceId: "w1",
  },
  {
    id: "p3",
    key: "IDE",
    name: "Ideas in motion",
    description: "Make space for what comes next.",
    workspaceId: "w1",
  },
];
const initialTasks = [
  {
    id: "t1",
    key: "STU-1",
    projectId: "p1",
    projectName: "Studio website",
    title: "Find the right first impression",
    description: "Explore a warmer, more welcoming direction for the homepage.",
    status: "in_progress",
    priority: "high",
  },
  {
    id: "t2",
    key: "APP-1",
    projectId: "p2",
    projectName: "The everyday app",
    title: "A simpler way to get started",
    description: "Make the first few steps feel effortless.",
    status: "todo",
    priority: "medium",
  },
  {
    id: "t3",
    key: "IDE-1",
    projectId: "p3",
    projectName: "Ideas in motion",
    title: "Give the next big idea some space",
    description: "Gather inspiration and sketch a few possibilities.",
    status: "backlog",
    priority: "low",
  },
  {
    id: "t4",
    key: "STU-2",
    projectId: "p1",
    projectName: "Studio website",
    title: "Bring the story to life",
    description: "Waiting for the final photography selection.",
    status: "blocked",
    priority: "urgent",
  },
  {
    id: "t5",
    key: "APP-2",
    projectId: "p2",
    projectName: "The everyday app",
    title: "Make the little details count",
    description: "A last look at the small things that make it feel right.",
    status: "in_progress",
    priority: "medium",
  },
].map((t, i) => ({
  ...t,
  number: i + 1,
  assigneeId: "u1",
  reporterId: "u1",
  createdAt: "2026-12-17T12:00:00Z",
}));
async function workspace(page: Page, failUpdate = false) {
  let tasks = initialTasks.map((t) => ({ ...t }));
  await page.route("https://auth.example.com/**", (route) =>
    route.fulfill({ json: { token: "browser-fixture" } }),
  );
  await page.route("http://127.0.0.1:5173/api/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/api/me")
      return route.fulfill({
        json: {
          id: "u1",
          displayName: "Patrick Asamoah",
          email: "patrick@example.com",
        },
      });
    if (path === "/api/me/tasks")
      return route.fulfill({
        json: tasks.filter((t) => t.status !== "done" && t.status !== "closed"),
      });
    if (path === "/api/projects") {
      if (route.request().method() === "POST")
        return route.fulfill({
          json: { ...projects[0], name: route.request().postDataJSON().name },
        });
      return route.fulfill({ json: projects });
    }
    if (path.startsWith("/api/tickets/")) {
      const id = path.split("/").at(-1);
      if (route.request().method() === "PATCH") {
        if (failUpdate)
          return route.fulfill({
            status: 500,
            json: { error: { code: "FAILED", message: "Please try again." } },
          });
        tasks = tasks.map((t) =>
          t.id === id ? { ...t, ...route.request().postDataJSON() } : t,
        );
      }
      return route.fulfill({ json: tasks.find((t) => t.id === id) });
    }
    const projectId = path.split("/")[3];
    return route.fulfill({
      json: path.endsWith("/tickets")
        ? tasks.filter((t) => t.projectId === projectId)
        : projects.find((p) => p.id === projectId),
    });
  });
}

test("project tiles, search, filters, and completed task updates", async ({
  page,
}) => {
  await workspace(page);
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Your projects" }),
  ).toBeVisible();
  await expect(page.locator(".project-tile")).toHaveCount(3);
  await expect(page.locator(".task-card")).toHaveCount(5);
  if (process.env.TRAIL_SCREENSHOT_DIR)
    await page.screenshot({
      path: `${process.env.TRAIL_SCREENSHOT_DIR}/trail-workspace-desktop.png`,
      fullPage: true,
    });
  await page.getByRole("button", { name: "Needs attention" }).click();
  await expect(page.locator(".task-card")).toHaveCount(1);
  await expect(
    page.getByRole("link", { name: "Bring the story to life", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "All tasks", exact: true }).click();
  await page
    .getByRole("searchbox", { name: "Search tasks" })
    .fill("effortless");
  await expect(page.locator(".task-card")).toHaveCount(0);
  await page.getByRole("button", { name: "Show all tasks" }).click();
  await expect(page.locator(".task-card")).toHaveCount(5);
  await page.getByLabel("Move STU-1").selectOption("done");
  await expect(page.locator(".task-card")).toHaveCount(4);
});

test("a failed status update preserves the task and offers feedback", async ({
  page,
}) => {
  await workspace(page, true);
  await page.goto("/");
  await page.getByLabel("Move STU-1").selectOption("done");
  await expect(page.getByRole("alert")).toContainText("Please try again");
  await expect(page.getByLabel("Move STU-1")).toHaveValue("in_progress");
  await expect(page.getByLabel("Move STU-1")).toBeEnabled();
});

test("create project flow and board navigation", async ({ page }) => {
  await workspace(page);
  await page.goto("/");
  await page.getByRole("button", { name: "New project", exact: true }).click();
  await page.getByLabel("Name", { exact: true }).fill("Fresh start");
  await page.getByRole("button", { name: "Create", exact: true }).click();
  await expect(page).toHaveURL(/\/projects\/p1$/);
  await expect(
    page.getByRole("heading", { name: "STU - Studio website" }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("region", { name: "In progress", exact: true })
      .getByRole("link", { name: "Find the right first impression" }),
  ).toBeVisible();
  await page.getByLabel("Status for STU-1").selectOption("done");
  await expect(
    page
      .getByRole("region", { name: "Done", exact: true })
      .getByRole("link", { name: "Find the right first impression" }),
  ).toBeVisible();
  if (process.env.TRAIL_SCREENSHOT_DIR)
    await page.screenshot({
      path: `${process.env.TRAIL_SCREENSHOT_DIR}/trail-board-desktop.png`,
    });
});

test("mobile workspace and ticket detail remain usable without page overflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await workspace(page);
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Your projects" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  if (process.env.TRAIL_SCREENSHOT_DIR)
    await page.screenshot({
      path: `${process.env.TRAIL_SCREENSHOT_DIR}/trail-workspace-mobile.png`,
      fullPage: true,
    });
  await page
    .getByRole("link", { name: "Find the right first impression", exact: true })
    .click();
  await expect(page.getByLabel("Title", { exact: true })).toHaveValue(
    "Find the right first impression",
  );
  if (process.env.TRAIL_SCREENSHOT_DIR)
    await page.screenshot({
      path: `${process.env.TRAIL_SCREENSHOT_DIR}/trail-ticket-mobile.png`,
      fullPage: true,
    });
  await page
    .getByLabel("Title", { exact: true })
    .fill("Make a good first impression");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status")).toHaveText("Saved.");
  await page.reload();
  await expect(page.getByLabel("Title", { exact: true })).toHaveValue(
    "Make a good first impression",
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
});
