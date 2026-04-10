import { getServerSession, type NextAuthOptions } from "next-auth";
import GitHub from "next-auth/providers/github";

export function getAuthOptions(): NextAuthOptions {
  if (!process.env.AUTH_SECRET) {
    throw new Error("Missing required environment variable: AUTH_SECRET");
  }
  if (!process.env.AUTH_GITHUB_ID || !process.env.AUTH_GITHUB_SECRET) {
    throw new Error(
      "Missing required environment variables: AUTH_GITHUB_ID, AUTH_GITHUB_SECRET"
    );
  }

  return {
    providers: [
      GitHub({
        clientId: process.env.AUTH_GITHUB_ID,
        clientSecret: process.env.AUTH_GITHUB_SECRET,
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
      jwt({ token }) {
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
