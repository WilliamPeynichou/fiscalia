import { streamText } from "ai";
import { anthropic, MODEL } from "@/lib/ai";
import { retrieveRelevantChunks, buildSystemPrompt } from "@/lib/retrieval";
import { db } from "@/lib/db";
import { conversations, messages } from "@/db/schema";
import { auth } from "@/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { and, asc, eq } from "drizzle-orm";

export const maxDuration = 60;
const MAX_MESSAGE_LENGTH = 8000;
const CHAT_RATE_LIMIT = 20;
const CHAT_RATE_WINDOW_MS = 60_000;
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type ChatMessageInput = {
  role: string;
  content: string;
};

function getOwnerId(session: Awaited<ReturnType<typeof auth>>): string | null {
  const user = session?.user as { id?: string } | undefined;
  return user?.id ?? null;
}

export async function POST(req: Request) {
  const session = await auth();
  const ownerId = getOwnerId(session);
  if (!ownerId) {
    return new Response("Unauthorized", { status: 401 });
  }

  const rateLimit = checkRateLimit(
    `chat:${ownerId}`,
    CHAT_RATE_LIMIT,
    CHAT_RATE_WINDOW_MS
  );
  if (!rateLimit.allowed) {
    return new Response("Too many requests", {
      status: 429,
      headers: {
        "X-RateLimit-Limit": String(CHAT_RATE_LIMIT),
        "X-RateLimit-Remaining": "0",
        "X-RateLimit-Reset": String(Math.ceil(rateLimit.resetAt / 1000)),
      },
    });
  }

  const body = await req.json().catch(() => null);
  const chatMessages = body?.messages as ChatMessageInput[] | undefined;
  const conversationId = body?.conversationId as string | undefined;

  if (!Array.isArray(chatMessages) || chatMessages.length === 0) {
    return new Response("No messages provided", { status: 400 });
  }

  const lastUserMessage = chatMessages[chatMessages.length - 1];
  if (
    lastUserMessage.role !== "user" ||
    typeof lastUserMessage.content !== "string" ||
    !lastUserMessage.content.trim()
  ) {
    return new Response("Last message must be from user", { status: 400 });
  }
  if (lastUserMessage.content.length > MAX_MESSAGE_LENGTH) {
    return new Response("Message too long", { status: 413 });
  }
  if (conversationId && !UUID_RE.test(conversationId)) {
    return new Response("Invalid conversation id", { status: 400 });
  }

  // Persist conversation and load trusted history from DB
  let convoId = conversationId;
  let trustedHistory: Array<{ role: "user" | "assistant"; content: string }> = [];

  if (!convoId) {
    const title =
      lastUserMessage.content.slice(0, 60) +
      (lastUserMessage.content.length > 60 ? "..." : "");

    const [newConvo] = await db
      .insert(conversations)
      .values({ ownerId, title })
      .returning();
    convoId = newConvo.id;
  } else {
    const [existingConvo] = await db
      .select({ id: conversations.id })
      .from(conversations)
      .where(
        and(eq(conversations.id, convoId), eq(conversations.ownerId, ownerId))
      )
      .limit(1);

    if (!existingConvo) {
      return new Response("Conversation not found", { status: 404 });
    }

    const previousMessages = await db
      .select({ role: messages.role, content: messages.content })
      .from(messages)
      .where(eq(messages.conversationId, convoId))
      .orderBy(asc(messages.createdAt));

    trustedHistory = previousMessages;

    // Update updatedAt
    await db
      .update(conversations)
      .set({ updatedAt: new Date() })
      .where(eq(conversations.id, convoId));
  }

  // Retrieve relevant chunks from pgvector
  const chunks = await retrieveRelevantChunks(lastUserMessage.content, 8);
  const systemPrompt = buildSystemPrompt(chunks);

  // Persist user message
  await db.insert(messages).values({
    conversationId: convoId,
    role: "user",
    content: lastUserMessage.content,
  });

  // Stream response from Claude
  const result = streamText({
    model: anthropic(MODEL),
    system: systemPrompt,
    messages: [...trustedHistory, { role: "user", content: lastUserMessage.content }],
    onFinish: async ({ text }) => {
      // Persist assistant response
      await db.insert(messages).values({
        conversationId: convoId,
        role: "assistant",
        content: text,
      });
    },
  });

  return result.toDataStreamResponse({
    headers: {
      "X-Conversation-Id": convoId,
      "X-RateLimit-Limit": String(CHAT_RATE_LIMIT),
      "X-RateLimit-Remaining": String(rateLimit.remaining),
      "X-RateLimit-Reset": String(Math.ceil(rateLimit.resetAt / 1000)),
    },
  });
}
