// Seeds the demo catalogue only when the database is still empty, so restarting
// the container never wipes real bookings.
import { spawnSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
let users = 0;
try {
  users = await prisma.user.count();
} catch {
  users = 0;
}
await prisma.$disconnect();

if (users === 0) {
  console.log("Empty database - seeding the Horus Air catalogue…");
  const result = spawnSync("npx", ["tsx", "prisma/seed.ts"], { stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
} else {
  console.log(`Database already has ${users} account(s) - skipping seed.`);
}
