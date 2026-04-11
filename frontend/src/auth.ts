import { getServerSession, type NextAuthOptions } from "next-auth";
import GitHub from "next-auth/providers/github";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { Pool } from "pg";
import { normalizeEmail } from "@/lib/auth-validation";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

export function getAuthOptions(): NextAuthOptions {
  if (!process.env.AUTH_SECRET) {
    throw new Error("Missing required environment variable: AUTH_SECRET");
  }

  const providers: NextAuthOptions["providers"] = [];

  if (process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET) {
    providers.push(
      GitHub({
        clientId: process.env.AUTH_GITHUB_ID,
        clientSecret: process.env.AUTH_GITHUB_SECRET,
      })
    );
  }

  return {
    providers: [
      ...providers,
      Credentials({
        name: "Email",
        credentials: {
          email: { label: "Email", type: "email" },
          password: { label: "Mot de passe", type: "password" },
        },
        async authorize(credentials) {
          if (!credentials?.email || !credentials?.password) return null;
          const email = normalizeEmail(credentials.email);

          const result = await pool.query(
            "SELECT id, email, password_hash FROM users WHERE email = $1 LIMIT 1",
            [email]
          );
          const user = result.rows[0];
          if (!user) return null;

          const valid = await bcrypt.compare(
            credentials.password,
            user.password_hash
          );
          if (!valid) return null;

          return { id: user.id, email: user.email };
        },
      }),
    ],
    secret: process.env.AUTH_SECRET,
    pages: {
      signIn: "/login",
    },
    session: {
      strategy: "jwt",
    },
    callbacks: {
      jwt({ token, user }) {
        if (user?.id) token.sub = user.id;
        return token;
      },
      session({ session, token }) {
        if (session.user && token.sub) {
          Object.assign(session.user, { id: token.sub });
        }
        return session;
      },
    },
  };
}

export function auth() {
  return getServerSession(getAuthOptions());
}
