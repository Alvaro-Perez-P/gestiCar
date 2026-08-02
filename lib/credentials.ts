import "server-only";

import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

export async function authorizeCredentials(credentials: Record<string, unknown>) {
  const email = credentials.email?.toString().trim().toLowerCase();
  const password = credentials.password?.toString();
  if (!email || !password) return null;

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, displayName: true, isActive: true, passwordHash: true },
  });
  if (!user?.isActive || !user.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) return null;
  return { id: user.id, email: user.email, name: user.displayName };
}
