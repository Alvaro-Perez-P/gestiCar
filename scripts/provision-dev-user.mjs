import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const required = ["DEV_AUTH_EMAIL", "DEV_AUTH_PASSWORD", "DEV_AUTH_NAME"];

if (process.env.NODE_ENV !== "development" || process.env.DEV_AUTH_PROVISION !== "true") {
  throw new Error("Development auth provisioning requires NODE_ENV=development and DEV_AUTH_PROVISION=true.");
}
for (const name of required) {
  if (!process.env[name]?.trim()) throw new Error(`${name} is required.`);
}

const prisma = new PrismaClient();
const email = process.env.DEV_AUTH_EMAIL.trim().toLowerCase();
const passwordHash = await bcrypt.hash(process.env.DEV_AUTH_PASSWORD, 12);

try {
  const adminRole = await prisma.role.upsert({ where: { name: "ADMIN" }, update: {}, create: { name: "ADMIN" } });
  const user = await prisma.user.upsert({
    where: { email },
    update: { displayName: process.env.DEV_AUTH_NAME.trim(), passwordHash, isActive: true },
    create: { email, displayName: process.env.DEV_AUTH_NAME.trim(), passwordHash, roles: { create: { roleId: adminRole.id } } },
  });
  await prisma.userRole.upsert({ where: { userId_roleId: { userId: user.id, roleId: adminRole.id } }, update: {}, create: { userId: user.id, roleId: adminRole.id } });
  console.log(`Provisioned development ADMIN user ${email}.`);
} finally {
  await prisma.$disconnect();
}
