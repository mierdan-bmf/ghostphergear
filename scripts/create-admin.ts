/* Usage: npm run admin:create -- you@example.com "a-strong-password" "Your name"
 * Creates an admin account, or promotes an existing account to admin. */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

async function main() {
  const [email, password, name = "Store admin"] = process.argv.slice(2);
  if (!email || !password) {
    console.error('Usage: npm run admin:create -- you@example.com "password" "Name"');
    process.exit(1);
  }
  if (password.length < 10) {
    console.error("Use an admin password of at least 10 characters.");
    process.exit(1);
  }
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await db.user.upsert({
    where: { email: email.toLowerCase() },
    update: { role: "ADMIN", passwordHash },
    create: { email: email.toLowerCase(), name, role: "ADMIN", passwordHash },
  });
  console.log(`Admin ready: ${user.email}`);
}

main().finally(() => db.$disconnect());
