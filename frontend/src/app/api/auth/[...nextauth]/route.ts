import NextAuth from "next-auth";
import { getAuthOptions } from "@/auth";

// Handler instancié par requête pour valider les env vars à l'exécution,
// pas au chargement du module (qui se produit aussi pendant le build Next.js).
export async function GET(req: Request, ctx: unknown) {
  const handler = NextAuth(getAuthOptions());
  return handler(req as never, ctx as never);
}

export async function POST(req: Request, ctx: unknown) {
  const handler = NextAuth(getAuthOptions());
  return handler(req as never, ctx as never);
}
