export const dynamic = "force-dynamic";

import { Chat } from "@/components/chat/chat";
import { Sidebar } from "@/components/chat/sidebar";
import { auth } from "@/auth";
import { redirect } from "next/navigation";

export default async function HomePage() {
  const session = await auth();
  const ownerId = (session?.user as { id?: string } | undefined)?.id;
  if (!ownerId) redirect("/login");

  return (
    <div style={{ display: "flex", height: "100dvh", overflow: "hidden" }}>
      <Sidebar />
      <main style={{ flex: 1, overflow: "hidden" }}>
        <Chat />
      </main>
    </div>
  );
}
