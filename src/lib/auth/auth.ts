import { eq, sql } from "drizzle-orm";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { db, schema } from "../db";
import { hashPassword, MAX_PASSWORD_LENGTH, verifyPassword } from "./password";
import { clearFailures, isThrottled, recordFailure } from "./throttle";

class TooManyAttempts extends CredentialsSignin {
  code = "too_many_attempts";
}

const input = z.object({ email: z.string().trim().toLowerCase().max(200).pipe(z.email()), password: z.string().min(1).max(MAX_PASSWORD_LENGTH) });

// Compared against when no account matches, so both answers take the same time.
let decoy: Promise<string> | undefined;

export const { handlers, auth, signIn, signOut } = NextAuth({
  // Eight hours: a working day.
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  pages: { signIn: "/login", error: "/login" },
  logger: {
    error(error) {
      if (!(error instanceof CredentialsSignin)) console.error("[auth]", error);
    },
  },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(credentials) {
        const parsed = input.safeParse(credentials);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;
        if (isThrottled(email)) throw new TooManyAttempts();
        const [user] = await db.select().from(schema.users).where(eq(sql`lower(${schema.users.email})`, email)).limit(1);
        const matches = await verifyPassword(password, user?.passwordHash ?? (await (decoy ??= hashPassword("no such account"))));
        if (!user || !user.isActive || !matches) {
          recordFailure(email);
          return null;
        }
        clearFailures(email);
        return { id: user.id, name: user.fullName, email: user.email, passwordVersion: user.passwordVersion };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.uid = user.id;
        token.pv = (user as { passwordVersion?: number }).passwordVersion;
      }
      return token;
    },
    session({ session, token }) {
      Object.assign(session.user, { id: token.uid, passwordVersion: token.pv });
      return session;
    },
  },
});
