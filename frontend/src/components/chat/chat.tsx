"use client";

import { useChat } from "@ai-sdk/react";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChatMessage } from "./message";

interface ChatProps {
  conversationId?: string;
  initialMessages?: Array<{ role: string; content: string }>;
}

export function Chat({ conversationId, initialMessages = [] }: ChatProps) {
  const router = useRouter();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [convoId, setConvoId] = useState(conversationId);

  const { messages, input, handleInputChange, handleSubmit, isLoading } =
    useChat({
      api: "/api/chat",
      body: { conversationId: convoId },
      initialMessages: initialMessages.map((m, i) => ({
        id: String(i),
        role: m.role as "user" | "assistant",
        content: m.content,
      })),
      onResponse: (response) => {
        const newId = response.headers.get("X-Conversation-Id");
        if (newId && !convoId) {
          setConvoId(newId);
          router.replace(`/chat/${newId}`, { scroll: false });
        }
      },
    });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const isEmpty = messages.length === 0;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        position: "relative",
      }}
    >
      {/* Messages area */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: isEmpty ? "0" : "24px 24px 0",
        }}
      >
        {isEmpty ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              height: "100%",
              gap: "16px",
              color: "#6b7280",
            }}
          >
            <div style={{ fontSize: "48px" }}>⚖️</div>
            <h2
              style={{ fontSize: "20px", fontWeight: 600, color: "#111827", margin: 0 }}
            >
              Expert en bureaucratie française
            </h2>
            <p style={{ fontSize: "14px", textAlign: "center", maxWidth: "480px", margin: 0 }}>
              Posez vos questions en comptabilité, fiscalité, droit notarial,
              commissariat aux comptes ou gestion de copropriété.
            </p>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "8px",
                justifyContent: "center",
                maxWidth: "560px",
                marginTop: "8px",
              }}
            >
              {[
                "Quels sont les taux de TVA en France ?",
                "Comment calculer l'IS d'une SASU ?",
                "Quelles sont les étapes d'une succession ?",
                "Comment convoquer une AG de copropriété ?",
              ].map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => {
                    const syntheticEvent = {
                      preventDefault: () => {},
                      target: { value: suggestion },
                    } as unknown as React.FormEvent<HTMLFormElement>;
                    handleInputChange({
                      target: { value: suggestion },
                    } as React.ChangeEvent<HTMLInputElement>);
                    setTimeout(() => handleSubmit(syntheticEvent), 50);
                  }}
                  style={{
                    padding: "8px 14px",
                    borderRadius: "20px",
                    border: "1px solid #e5e7eb",
                    background: "white",
                    cursor: "pointer",
                    fontSize: "13px",
                    color: "#374151",
                  }}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((m) => (
              <ChatMessage key={m.id} message={m} />
            ))}
            {isLoading && (
              <div
                style={{
                  display: "flex",
                  gap: "4px",
                  padding: "8px 0",
                  marginBottom: "16px",
                }}
              >
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    style={{
                      width: "6px",
                      height: "6px",
                      borderRadius: "50%",
                      background: "#9ca3af",
                      animation: `bounce 1s ease-in-out ${i * 0.15}s infinite`,
                    }}
                  />
                ))}
              </div>
            )}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Input area */}
      <div
        style={{
          padding: "16px 24px 24px",
          borderTop: isEmpty ? "none" : "1px solid #e5e7eb",
        }}
      >
        <form
          onSubmit={handleSubmit}
          style={{
            display: "flex",
            gap: "8px",
            background: "#f9fafb",
            border: "1px solid #e5e7eb",
            borderRadius: "12px",
            padding: "8px 8px 8px 16px",
            alignItems: "flex-end",
          }}
        >
          <textarea
            value={input}
            onChange={(e) => {
              handleInputChange(e as unknown as React.ChangeEvent<HTMLInputElement>);
              // Auto-resize
              e.target.style.height = "auto";
              e.target.style.height = Math.min(e.target.scrollHeight, 160) + "px";
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e as unknown as React.FormEvent<HTMLFormElement>);
              }
            }}
            placeholder="Posez votre question..."
            rows={1}
            style={{
              flex: 1,
              border: "none",
              background: "transparent",
              outline: "none",
              resize: "none",
              fontSize: "14px",
              lineHeight: "1.5",
              fontFamily: "inherit",
              color: "#111827",
              maxHeight: "160px",
            }}
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            style={{
              padding: "8px 16px",
              borderRadius: "8px",
              border: "none",
              background:
                isLoading || !input.trim() ? "#e5e7eb" : "#1d4ed8",
              color: isLoading || !input.trim() ? "#9ca3af" : "#ffffff",
              cursor: isLoading || !input.trim() ? "not-allowed" : "pointer",
              fontSize: "14px",
              fontWeight: 500,
              transition: "background 0.2s",
              flexShrink: 0,
            }}
          >
            Envoyer
          </button>
        </form>
        <p
          style={{
            fontSize: "11px",
            color: "#9ca3af",
            textAlign: "center",
            margin: "8px 0 0",
          }}
        >
          Fiscalia peut faire des erreurs. Vérifiez les informations importantes.
        </p>
      </div>

      <style jsx global>{`
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }
      `}</style>
    </div>
  );
}
