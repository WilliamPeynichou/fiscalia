export const dynamic = "force-dynamic";

import { Chat } from "@/components/chat/chat";
import { Sidebar } from "@/components/chat/sidebar";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import styles from "./app-shell.module.css";

export default async function HomePage() {
  const session = await auth();
  const ownerId = (session?.user as { id?: string } | undefined)?.id;
  if (!ownerId) redirect("/login");

  return (
    <div className={styles.shell}>
      <Sidebar />
      <main className={styles.main}>
        <Chat />
      </main>
    </div>
  );
}
