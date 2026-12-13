// Captures the screenshots used in the README. Requires a running server:
//   npx next start -p 3000 &   node scripts/screenshots.mjs
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = "docs/screenshots";
mkdirSync(OUT, { recursive: true });

function cairoDate(offsetDays) {
  const d = new Date(Date.now() + offsetDays * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 960 }, deviceScaleFactor: 1 });
const page = await context.newPage();

async function shot(name, { fullPage = false } = {}) {
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage });
  console.log("captured", name);
}

// 1. Home
await page.goto(BASE, { waitUntil: "networkidle" });
await shot("01-home");

// 2. Search results with the fare calendar
await page.goto(`${BASE}/search?from=CAI&to=JED&date=${cairoDate(3)}&passengers=1`, { waitUntil: "networkidle" });
await shot("02-search-results", { fullPage: true });

// 3. Booking wizard - seat map
await page.getByRole("link", { name: "Select" }).first().click();
await page.getByRole("button", { name: /Continue/ }).click();
await page.getByLabel("First name").fill("Ahmed");
await page.getByLabel("Family name").fill("Ghalwash");
await page.getByLabel("Date of birth").fill("1997-08-02");
await page.getByLabel("Email").fill("ahmed@example.com");
await page.getByLabel("Phone").fill("+201006084945");
await page.getByRole("button", { name: /Continue/ }).click();
const seats = page.locator("button:enabled").filter({ hasText: /^\d+[A-F]$/ });
await seats.nth(2).click();
await shot("03-seat-map");

// 4. Payment step
await page.getByRole("button", { name: /Continue/ }).click();
await page.getByLabel("Card number").fill("4242424242424242");
await page.getByLabel("Name on card").fill("AHMED GHALWASH");
await page.getByLabel("Expiry").fill("12/28");
await page.getByLabel("CVV").fill("123");
await shot("04-payment");

// 5. Confirmation
await page.getByRole("button", { name: /^Pay/ }).click();
await page.waitForURL(/\/confirmation\/[A-Z0-9]{6}/);
await shot("05-confirmation", { fullPage: true });

// 6. Manage booking (demo reference)
await page.goto(`${BASE}/manage/HRDEMO?name=Traveller`, { waitUntil: "networkidle" });
await shot("06-manage-booking");

// 7. Boarding passes
await page.goto(`${BASE}/checkin/HRDEMO?name=Traveller`, { waitUntil: "networkidle" });
const checkIn = page.getByRole("button", { name: /Check in now/ });
if (await checkIn.isVisible().catch(() => false)) await checkIn.click();
await page.waitForTimeout(1200);
await shot("07-boarding-pass");

// 8. Assistant
await page.goto(BASE, { waitUntil: "networkidle" });
await page.getByRole("button", { name: /Horus Air assistant/i }).click();
await page.getByPlaceholder(/Ask about flights/).fill("flights from Cairo to Jeddah tomorrow for 2");
await page.keyboard.press("Enter");
await page.waitForTimeout(1200);
await shot("08-assistant");

// 9. Admin console
await page.goto(`${BASE}/admin/login`, { waitUntil: "networkidle" });
await page.getByLabel("Password").fill(process.env.ADMIN_PASSWORD ?? "ChangeMe123!");
await page.getByRole("button", { name: "Sign in" }).click();
await page.waitForURL(/\/admin$/);
await page.waitForTimeout(600);
await shot("09-admin-dashboard", { fullPage: true });

await browser.close();
console.log("done");
