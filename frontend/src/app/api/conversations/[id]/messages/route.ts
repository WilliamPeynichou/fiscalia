import { auth } from "@/auth";
import { db } from "@/lib/db";
import { conversations, messages } from "@/db/schema";
import { and, eq, asc } from "drizzle-orm";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function getOwnerId(session: Awaited<ReturnType<typeof auth>>): string | null {
  const user = session?.user as { id?: string } | undefined;
  return user?.id ?? null;
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  const ownerId = getOwnerId(session);
  if (!ownerId) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { id } = await params;
  if (!UUID_RE.test(id)) {
    return new Response("Invalid conversation id", { status: 400 });
  }

  const [convo] = await db
    .select({ id: conversations.id })
    .from(conversations)
    .where(and(eq(conversations.id, id), eq(conversations.ownerId, ownerId)))
    .limit(1);

  if (!convo) {
    return new Response("Conversation not found", { status: 404 });
  }

  const msgs = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, id))
    .orderBy(asc(messages.createdAt));

  return Response.json(msgs);
}
