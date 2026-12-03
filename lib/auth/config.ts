import type { NextAuthConfig } from "next-auth";
import type { UserRole } from "@/lib/auth/roles";
import { prisma } from "@/lib/prisma";

export const authConfig: NextAuthConfig = {
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60, // 8 jam
  },
  cookies: {
    sessionToken: {
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
      },
    },
  },
  providers: [],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.userId = user.userId;
        token.name = user.name ?? "";
        token.username = user.username;
        token.role = user.role;
      } else if (typeof token.userId === "number") {
        const currentUser = await prisma.user.findUnique({
          where: { id: token.userId },
          select: { name: true, username: true, role: true },
        });
        if (currentUser) {
          token.name = currentUser.name;
          token.username = currentUser.username;
          token.role = currentUser.role as UserRole;
        }
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.userId = token.userId;
        session.user.name = token.name ?? "";
        session.user.username = token.username;
        session.user.role = token.role as UserRole;
      }
      return session;
    },
  },
};
