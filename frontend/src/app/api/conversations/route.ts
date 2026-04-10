export const dynamic = "force-dynamic";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import { conversations } from "@/db/schema";
import { desc, eq } from "drizzle-orm";

function getOwnerId(session: Awaited<ReturnType<typeof auth>>): string | null {
  const user = session?.user as { id?: string } | undefined;
  return user?.id ?? null;
}

export async function GET() {
  const session = await auth();
  const ownerId = getOwnerId(session);
  if (!ownerId) {
    return new Response("Unauthorized", { status: 401 });
  }

  const convos = await db
    .select()
    .from(conversations)
    .where(eq(conversations.ownerId, ownerId))
    .orderBy(desc(conversations.updatedAt))
    .limit(50);

  return Response.json(convos);
}
