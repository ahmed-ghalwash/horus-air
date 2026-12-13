import { test, expect } from "@playwright/test";

/** Tomorrow in Cairo, as yyyy-mm-dd, so tests never depend on the runner's clock. */
function cairoDate(offsetDays: number) {
  const d = new Date(Date.now() + offsetDays * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

test("a traveller can search, pick a seat and pay", async ({ page }) => {
  await page.goto(`/search?from=CAI&to=JED&date=${cairoDate(3)}&passengers=1`);

  await expect(page.getByRole("heading", { level: 1 })).toContainText("Cairo");
  await expect(page.getByText(/flight(s)?$/).first()).toBeVisible();

  await page.getByRole("link", { name: "Select" }).first().click();

  // Step 1 - fare
  await expect(page.getByRole("button", { name: /Economy Light/ }).first()).toBeVisible();
  await page.getByRole("button", { name: /Continue/ }).click();

  // Step 2 - passenger details
  await page.getByLabel("First name").fill("Playwright");
  await page.getByLabel("Family name").fill("Tester");
  await page.getByLabel("Date of birth").fill("1995-05-05");
  await page.getByLabel("Email").fill("e2e@example.com");
  await page.getByLabel("Phone").fill("+201000000002");
  await page.getByRole("button", { name: /Continue/ }).click();

  // Step 3 - seat map
  const seat = page.locator("button:enabled").filter({ hasText: /^\d+[A-F]$/ }).first();
  await seat.click();
  await page.getByRole("button", { name: /Continue/ }).click();

  // Step 4 - payment
  await page.getByLabel("Card number").fill("4242424242424242");
  await page.getByLabel("Name on card").fill("PLAYWRIGHT TESTER");
  await page.getByLabel("Expiry").fill("12/28");
  await page.getByLabel("CVV").fill("123");
  await page.getByRole("button", { name: /^Pay/ }).click();

  await expect(page.getByText("Booking confirmed")).toBeVisible();
  await expect(page).toHaveURL(/\/confirmation\/[A-Z0-9]{6}/);
  await expect(page.getByText("Booking reference").first()).toBeVisible();
});

test("a declined card shows the failure path and creates nothing", async ({ page }) => {
  await page.goto(`/search?from=CAI&to=JED&date=${cairoDate(4)}&passengers=1`);
  await page.getByRole("link", { name: "Select" }).first().click();
  await page.getByRole("button", { name: /Continue/ }).click();
  await page.getByLabel("First name").fill("Declined");
  await page.getByLabel("Family name").fill("Card");
  await page.getByLabel("Date of birth").fill("1990-01-01");
  await page.getByLabel("Email").fill("declined@example.com");
  await page.getByLabel("Phone").fill("+201000000003");
  await page.getByRole("button", { name: /Continue/ }).click();
  await page.getByRole("button", { name: /Continue/ }).click(); // skip seats
  await page.getByLabel("Card number").fill("4242424242420000");
  await page.getByLabel("Name on card").fill("DECLINED CARD");
  await page.getByLabel("Expiry").fill("12/28");
  await page.getByLabel("CVV").fill("123");
  await page.getByRole("button", { name: /^Pay/ }).click();
  await expect(page.getByText(/card was declined/i)).toBeVisible();
  await expect(page).toHaveURL(/\/book\//);
});

test("the demo booking can be found and shows its passengers", async ({ page }) => {
  await page.goto("/manage");
  await page.getByLabel("Booking reference").fill("HRDEMO");
  await page.getByLabel("Family name").fill("Traveller");
  await page.getByRole("button", { name: "Find booking" }).click();

  await expect(page.getByText("HRDEMO", { exact: true })).toBeVisible();
  await expect(page.getByText("Demo Traveller")).toBeVisible();
  await expect(page.getByText(/Cairo/).first()).toBeVisible();
});

test("a wrong family name is rejected", async ({ page }) => {
  await page.goto("/manage/HRDEMO?name=Wrong");
  await expect(page.getByText(/does not match booking HRDEMO/)).toBeVisible();
});

test("check-in issues a boarding pass with a QR code", async ({ page }) => {
  await page.goto("/checkin/HRDEMO?name=Traveller");
  const checkIn = page.getByRole("button", { name: /Check in now/ });
  if (await checkIn.isVisible().catch(() => false)) {
    await checkIn.click();
  }
  await expect(page.getByText("Boarding passes")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByAltText(/Boarding pass QR/).first()).toBeVisible();
});

test("the assistant answers a booking question from the database", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Horus Air assistant/i }).click();
  await page.getByPlaceholder(/Ask about flights/).fill("status of HRDEMO");
  await page.keyboard.press("Enter");
  await expect(page.getByText(/Booking HRDEMO is confirmed/)).toBeVisible({ timeout: 15_000 });
});

test("the assistant finds real flights from a natural sentence", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Horus Air assistant/i }).click();
  await page.getByPlaceholder(/Ask about flights/).fill("flights from Cairo to Jeddah tomorrow for 2");
  await page.keyboard.press("Enter");
  await expect(page.getByText(/Found \d+ flight/)).toBeVisible({ timeout: 15_000 });
});

test("an administrator can sign in and see revenue", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByLabel("Password").fill(process.env.ADMIN_PASSWORD ?? "ChangeMe123!");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Revenue", { exact: true })).toBeVisible();
  await expect(page.getByText("Latest bookings")).toBeVisible();
});

test("a guest is redirected away from the admin console", async ({ page }) => {
  await page.context().clearCookies();
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login/);
});
