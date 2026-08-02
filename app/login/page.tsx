import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { signIn } from "@/auth";

async function authenticate(formData: FormData) {
  "use server";
  try {
    await signIn("credentials", { email: formData.get("email"), password: formData.get("password"), redirectTo: "/" });
  } catch (error) {
    if (error instanceof AuthError) redirect("/login?error=CredentialsSignin");
    throw error;
  }
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return <main className="flex min-h-screen items-center justify-center bg-slate-100 p-5"><form action={authenticate} className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-sm"><h1 className="text-2xl font-bold">gesti<span className="text-teal-600">Car</span></h1><p className="mt-2 text-sm text-slate-600">Sign in to internal rental operations.</p>{error === "CredentialsSignin" && <p className="mt-4 rounded-md bg-red-50 p-3 text-sm text-red-700">Invalid email or password.</p>}<label className="mt-6 block text-sm font-medium" htmlFor="email">Email</label><input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" id="email" name="email" required type="email" autoComplete="email" /><label className="mt-4 block text-sm font-medium" htmlFor="password">Password</label><input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" id="password" name="password" required type="password" autoComplete="current-password" /><button className="button mt-6 w-full" type="submit">Sign in</button></form></main>;
}
