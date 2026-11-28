/**
 * Upserts a public demo admin user: CONTRIBUTOR role (create new CMS + products only;
 * cannot edit/delete existing rows — enforced in RBAC + server actions).
 *
 * Defaults match the demo callout on both login pages (storefront + admin share one DB),
 * i.e. NEXT_PUBLIC_DEMO_LOGIN_EMAIL / NEXT_PUBLIC_DEMO_LOGIN_PASSWORD.
 *
 * Usage:
 *   npm run seed:demo-crm
 *   DEMO_CRM_EMAIL=x@y.com DEMO_CRM_PASSWORD='secret' npm run seed:demo-crm
 *
 * Requires DATABASE_URL (use dotenv via package.json).
 */
require("./load-env.cjs");
const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  const email = (process.env.DEMO_CRM_EMAIL || process.env.NEXT_PUBLIC_DEMO_LOGIN_EMAIL || "demo@wearo.in").trim().toLowerCase();
  const password = process.env.DEMO_CRM_PASSWORD || process.env.NEXT_PUBLIC_DEMO_LOGIN_PASSWORD || "admin123+";
  const name = (process.env.DEMO_CRM_NAME || "Wearo Demo").trim();

  const hash = await bcrypt.hash(password, 12);

  await prisma.user.upsert({
    where: { email },
    create: {
      email,
      name,
      password: hash,
      role: "CONTRIBUTOR",
      emailVerified: new Date(),
    },
    update: {
      name,
      password: hash,
      role: "CONTRIBUTOR",
    },
  });

  console.log("");
  console.log("Demo CRM user ready (role: CONTRIBUTOR — create-only).");
  console.log(`  Email:    ${email}`);
  console.log(`  Password: ${password}`);
  console.log("");
  console.log(
    "Sign in at /auth/login → opens CRM overview, orders, customers (read), can add new CMS docs and products only."
  );
  console.log(
    "Change DEMO_CRM_PASSWORD in production; do not expose real secrets in public demos."
  );
  console.log("");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
