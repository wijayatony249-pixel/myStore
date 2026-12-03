import type { DefaultSession } from "next-auth";
import type { DefaultJWT } from "@auth/core/jwt";
import type { UserRole } from "@/lib/auth/roles";

declare module "next-auth" {
  interface Session {
    user: {
      userId: number;
      name: string;
      username: string;
      role: UserRole;
    } & DefaultSession["user"];
  }

  interface User {
    userId: number;
    username: string;
    role: UserRole;
  }
}

declare module "@auth/core/jwt" {
  interface JWT extends DefaultJWT {
    userId: number;
    username: string;
    role: UserRole;
  }
}
