import { test, expect, type Page } from "@playwright/test";
test("publish, validate, hide and save", async ({ page: p }) => {
  await register(p);
  await p.getByText("Job application").click();
  await p.getByText("Publish locally").click();
  await p.getByLabel("Email").fill("test@example.com");
  const status = p.getByLabel("Employment status");
  await status.selectOption("Employed");
  await p.getByText("Submit", { exact: true }).click();
  await expect(p.getByText("Required", { exact: true })).toBeVisible();
  await status.selectOption("Fresher");
  await expect(p.getByLabel("Company name")).toHaveCount(0);
  await p.getByText("Submit", { exact: true }).click();
  await expect(p.getByText("Response saved")).toBeVisible();
  await p.getByText("← My forms").click();
  await p.getByText("1 response").click();
  await expect(p.getByText("test@example.com", { exact: false })).toBeVisible();
});
test("edit, persist and preview", async ({ page: p }) => {
  await register(p);
  await p.getByText("+ Create form").click();
  await p.locator(".library button").first().click();
  await p.getByLabel("Label", { exact: true }).fill("Destination");
  await p.getByRole("button", { name: "Save", exact: true }).click();
  await p.reload();
  await p.getByText("Preview", { exact: true }).click();
  await p.getByLabel("Destination").fill("Bengaluru");
  await p.getByText("Test form").click();
  await expect(p.getByText("Preview passed")).toBeVisible();
});

test("filter and search forms on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await register(page);
  await page.getByRole("button", { name: "Published" }).click();
  await expect(page.getByText("No matching forms")).toBeVisible();
  await page.getByRole("button", { name: "Drafts" }).click();
  await expect(page.getByText("Job application")).toBeVisible();
  await page.getByRole("searchbox").fill("unknown");
  await page.getByText("Clear filters").click();
  await expect(page.getByText("Job application")).toBeVisible();
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(375);
});

async function register(page: Page, email = "alex@example.com") {
  await page.goto("/");
  await page.getByRole("button", { name: "Register" }).click();
  await page.getByLabel("Full name").fill("Alex Smith");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("local-example-1");
  await page.getByText("Create account", { exact: true }).click();
  await expect(page.getByText("My forms", { exact: true })).toBeVisible();
}
test("local accounts, password change and logout", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await register(page);
  await page.getByText("Job application").click();
  await page.getByLabel("Form title").fill("Private project");
  await page.getByLabel("Account menu").click();
  await page.getByRole("menuitem", { name: /Change password/ }).click();
  await page.getByLabel("Current password").fill("local-example-1");
  await page
    .getByLabel("New password", { exact: true })
    .fill("local-example-2");
  await page.getByLabel("Confirm new password").fill("local-example-2");
  await page.getByText("Update password").click();
  await page.getByText("Done", { exact: true }).click();
  async function logout() {
    await page.getByLabel("Account menu").click();
    await page.getByText("Log out").click();
    await expect(page.getByText("Welcome back")).toBeVisible();
  }
  await logout();
  await register(page, "second@example.com");
  await expect(page.getByText("Private project")).toHaveCount(0);
  await logout();
  await page.getByLabel("Email address").fill("alex@example.com");
  const password = page.getByLabel("Password", { exact: true });
  await password.fill("local-example-1");
  await password.press("Enter");
  await expect(page.getByRole("alert")).toBeVisible();
  await password.fill("local-example-2");
  await password.press("Enter");
  await expect(page.getByText("Private project")).toBeVisible();
});

test("login and registration fit the viewport", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Welcome back").waitFor();
  for (const [width, height] of [
    [1366, 768],
    [1280, 720],
    [375, 667],
  ]) {
    await page.setViewportSize({ width, height });
    for (const name of ["Log in", "Register"]) {
      await page.locator(".filters").getByText(name).click();
      expect(
        await page
          .locator(".entrance")
          .evaluate((el) => [el.scrollWidth, el.scrollHeight]),
      ).toEqual([width, height]);
    }
  }
});

test("builder keeps the account menu in the top row", async ({ page }) => {
  await register(page);
  await page.getByText("Job application").click();
  const header = page.locator(".editor-head");
  await header.waitFor();
  for (const width of [1220, 1024, 960, 768, 375, 320]) {
    await page.setViewportSize({ width, height: 800 });
    const bounds = await header.evaluate((el) => {
      const center = (selector: string) => {
        const rect = el.querySelector(selector)!.getBoundingClientRect();
        return rect.top + rect.height / 2;
      };
      return {
        account: center("app-account"),
        title: center(".document"),
        actions: center(".editor-actions"),
        width: document.documentElement.scrollWidth,
      };
    });
    expect(bounds.width).toBe(width);
    expect(Math.abs(bounds.account - bounds.title)).toBeLessThan(2);
    if (width >= 960)
      expect(Math.abs(bounds.account - bounds.actions)).toBeLessThan(2);
  }
});

test("templates add editable fields in one undo step", async ({ page }) => {
  await register(page);
  await page.getByText("+ Create form").click();
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const fields = page.locator(".canvas .field");
  await button("Registration").click();
  await expect(fields).toHaveCount(4);
  await expect(page.getByLabel("Form title")).toHaveValue("Registration");
  await page.getByLabel("Label", { exact: true }).fill("Your name");
  await button("Templates").click();
  await button("Login").click();
  await expect(fields).toHaveCount(6);
  await button("Undo").click();
  await expect(fields).toHaveCount(4);
  await expect(fields.first()).toContainText("Your name");
  await page.getByRole("link", { name: "Back to home" }).click();
  await page.getByRole("link", { name: "Registration" }).click();
  await expect(fields).toHaveCount(4);
});

test("builder panels stay visible on long forms", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 560 });
  await register(page);
  await page.getByText("Job application").click();
  const add = page.locator(".library button").first();
  for (let i = 0; i < 10; i++) await add.click();
  const panels = page.locator(".workspace > section");
  for (const offset of [240, 400]) {
    await page.evaluate((y) => window.scrollTo(0, y), offset);
    for (const panel of await panels.all()) {
      const box = await panel.boundingBox();
      expect(box!.y).toBe(16);
      expect(box!.height).toBeLessThanOrEqual(528);
    }
  }
  await page.locator(".library button").last().click();
  await expect(page.locator(".canvas .field").last()).toContainText("File");
  await page.setViewportSize({ width: 375, height: 667 });
  await expect(panels.first()).toHaveCSS("position", "static");
  await expect(panels.last()).toHaveCSS("position", "static");
});

test("account dropdown fits long addresses on narrow screens", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const email = "long.email.address.for.testing.the.profile@example.com";
  await register(page, email);
  await page.getByLabel("Account menu").click();
  const menu = page.getByRole("menu");
  await expect(menu.getByText(email)).toBeVisible();
  await expect(menu.getByRole("menuitem", { name: "Log out" })).toBeVisible();
  expect(await menu.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await expect(menu.locator(".mat-mdc-menu-item-text").first()).toHaveCSS(
    "font-family",
    /Segoe UI/,
  );
});
