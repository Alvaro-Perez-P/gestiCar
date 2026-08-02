import "server-only";

import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "./prisma";

export type AuthorizedUser = { id: string; email: string; displayName: string; roles: string[] };

export async function requireUser(): Promise<AuthorizedUser> {
  const session = await auth();
  if (!session?.user?.email) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { email: session.user.email.toLowerCase() },
    select: { id: true, email: true, displayName: true, isActive: true, roles: { select: { role: { select: { name: true } } } } },
  });
  if (!user?.isActive) redirect("/login");
  return { id: user.id, email: user.email, displayName: user.displayName, roles: user.roles.map(({ role }) => role.name) };
}

export async function requireRole(...roles: string[]) {
  const user = await requireUser();
  if (!roles.some((role) => user.roles.includes(role))) redirect("/");
  return user;
}
