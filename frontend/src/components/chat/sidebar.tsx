"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { Conversation } from "@/db/schema";
import styles from "./sidebar.module.css";

export function Sidebar() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    fetch("/api/conversations")
      .then((response) => response.json())
      .then(setConversations)
      .catch(() => {});
  }, [pathname]);

  const currentId = pathname.startsWith("/chat/")
    ? pathname.split("/chat/")[1]
    : null;

  return (
    <aside className={styles.sidebar}>
      <div className={styles.brand}>
        <div className={styles.brandMedia}>
          <Image
            src="/branding/fiscalia.png"
            alt="Fiscalia"
            width={52}
            height={52}
            className={styles.brandLogo}
          />
          <div className={styles.brandTextGroup}>
            <span className={styles.brandText}>fiscalia</span>
            <span className={styles.brandMeta}>Votre agent administratif</span>
          </div>
        </div>
      </div>

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.primaryAction}
          onClick={() => router.push("/")}
        >
          + Nouvelle conversation
        </button>
      </div>

      <div className={styles.list}>
        <div className={styles.listLabel}>Conversations</div>
        {conversations.length === 0 ? (
          <p className={styles.emptyState}>Pas encore de conversation.</p>
        ) : (
          conversations.map((conversation) => {
            const isActive = currentId === conversation.id;
            return (
              <button
                key={conversation.id}
                type="button"
                className={`${styles.item} ${isActive ? styles.itemActive : ""}`.trim()}
                onClick={() => router.push(`/chat/${conversation.id}`)}
              >
                <Image
                  src="/branding/heart-book.svg"
                  alt=""
                  width={12}
                  height={12}
                  className={styles.itemMarker}
                />
                <span className={styles.itemTitle}>{conversation.title}</span>
              </button>
            );
          })
        )}
      </div>

      <div className={styles.footer}>
        <a className={styles.signOut} href="/api/auth/signout">
          Se déconnecter
        </a>
      </div>
    </aside>
  );
}
