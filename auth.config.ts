import type { NextAuthConfig } from "next-auth";

export default {
  pages: { signIn: "/login" },
  providers: [],
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const signedIn = Boolean(auth?.user);
      const isLogin = nextUrl.pathname === "/login";
      if (isLogin) return !signedIn;
      return signedIn;
    },
  },
} satisfies NextAuthConfig;
