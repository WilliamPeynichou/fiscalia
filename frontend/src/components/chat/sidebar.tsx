"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import type { Conversation } from "@/db/schema";

export function Sidebar() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    fetch("/api/conversations")
      .then((r) => r.json())
      .then(setConversations)
      .catch(() => {});
  }, [pathname]);

  const currentId = pathname.startsWith("/chat/")
    ? pathname.split("/chat/")[1]
    : null;

  return (
    <aside
      style={{
        width: "var(--sidebar-width)",
        borderRight: "1px solid #e5e7eb",
        display: "flex",
        flexDirection: "column",
        height: "100%",
        flexShrink: 0,
        background: "#f9fafb",
      }}
    >
      <div
        style={{
          padding: "16px",
          borderBottom: "1px solid #e5e7eb",
          display: "flex",
          alignItems: "center",
          gap: "8px",
        }}
      >
        <span style={{ fontSize: "20px" }}>⚖️</span>
        <span style={{ fontWeight: 600, fontSize: "15px" }}>Fiscalia</span>
      </div>

      <div style={{ padding: "12px 8px" }}>
        <button
          onClick={() => router.push("/")}
          style={{
            width: "100%",
            padding: "8px 12px",
            borderRadius: "8px",
            border: "1px dashed #d1d5db",
            background: "transparent",
            cursor: "pointer",
            fontSize: "13px",
            color: "#6b7280",
            textAlign: "left",
          }}
        >
          + Nouvelle conversation
        </button>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "0 8px 8px" }}>
        {conversations.length === 0 && (
          <p
            style={{
              fontSize: "12px",
              color: "#9ca3af",
              textAlign: "center",
              marginTop: "32px",
              padding: "0 8px",
            }}
          >
            Aucune conversation
          </p>
        )}
        {conversations.map((convo) => (
          <button
            key={convo.id}
            onClick={() => router.push(`/chat/${convo.id}`)}
            style={{
              width: "100%",
              padding: "8px 12px",
              borderRadius: "8px",
              border: "none",
              background: currentId === convo.id ? "#e5e7eb" : "transparent",
              cursor: "pointer",
              fontSize: "13px",
              textAlign: "left",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              color: "#374151",
              marginBottom: "2px",
            }}
          >
            {convo.title}
          </button>
        ))}
      </div>

      <div
        style={{
          padding: "12px 16px",
          borderTop: "1px solid #e5e7eb",
          fontSize: "11px",
          color: "#9ca3af",
        }}
      >
        <a
          href="/api/auth/signout"
          style={{
            display: "block",
            marginBottom: "8px",
            color: "#6b7280",
            textDecoration: "none",
            fontSize: "12px",
          }}
        >
          Se déconnecter
        </a>
        Alimenté par les skills Paperasse
      </div>
    </aside>
  );
}
