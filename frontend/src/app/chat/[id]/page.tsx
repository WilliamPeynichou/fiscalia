import { Chat } from "@/components/chat/chat";
import { Sidebar } from "@/components/chat/sidebar";
import { db } from "@/lib/db";
import { conversations, messages } from "@/db/schema";
import { and, eq, asc } from "drizzle-orm";
import { auth } from "@/auth";
import { notFound, redirect } from "next/navigation";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function ChatPage({ params }: PageProps) {
  const session = await auth();
  const ownerId = (session?.user as { id?: string } | undefined)?.id;
  if (!ownerId) redirect("/login");

  const { id } = await params;
  const [convo] = await db
    .select({ id: conversations.id })
    .from(conversations)
    .where(and(eq(conversations.id, id), eq(conversations.ownerId, ownerId)))
    .limit(1);

  if (!convo) notFound();

  const msgs = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, id))
    .orderBy(asc(messages.createdAt))
    .catch(() => null);

  if (!msgs) notFound();

  const initialMessages = msgs.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  return (
    <div style={{ display: "flex", height: "100dvh", overflow: "hidden" }}>
      <Sidebar />
      <main style={{ flex: 1, overflow: "hidden" }}>
        <Chat conversationId={id} initialMessages={initialMessages} />
      </main>
    </div>
  );
}
