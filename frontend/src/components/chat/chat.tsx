"use client";

import Image from "next/image";
import { useChat } from "@ai-sdk/react";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ChatMessage } from "./message";
import styles from "./chat.module.css";

interface ChatProps {
  conversationId?: string;
  initialMessages?: Array<{ role: string; content: string }>;
}

const suggestions = [
  "Quels sont les taux de TVA en France ?",
  "Comment calculer l'IS d'une SASU ?",
  "Quelles sont les étapes d'une succession ?",
  "Comment convoquer une AG de copropriété ?",
];

export function Chat({ conversationId, initialMessages = [] }: ChatProps) {
  const router = useRouter();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [convoId, setConvoId] = useState(conversationId);
  const pendingConvoId = useRef<string | null>(null);

  const { messages, input, handleInputChange, handleSubmit, isLoading } = useChat({
    api: "/api/chat",
    body: { conversationId: convoId },
    initialMessages: initialMessages.map((message, index) => ({
      id: String(index),
      role: message.role as "user" | "assistant",
      content: message.content,
    })),
    onResponse: (response) => {
      const newId = response.headers.get("X-Conversation-Id");
      if (newId && !convoId) {
        setConvoId(newId);
        pendingConvoId.current = newId;
      }
    },
    onFinish: () => {
      if (pendingConvoId.current) {
        router.replace(`/chat/${pendingConvoId.current}`, { scroll: false });
        pendingConvoId.current = null;
      }
    },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const resizeTextarea = () => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
  };

  const onSuggestionClick = (suggestion: string) => {
    handleInputChange({ target: { value: suggestion } } as React.ChangeEvent<HTMLInputElement>);
    setTimeout(() => {
      handleSubmit({ preventDefault() {} } as FormEvent<HTMLFormElement>);
    }, 50);
  };

  const isEmpty = messages.length === 0;

  return (
    <div className={styles.root}>
      <div className={styles.header}>
        <span className={styles.headerTitle}>
          {isEmpty ? "Nouvelle conversation" : "Conversation en cours"}
        </span>
        {isLoading && (
          <span className={styles.headerStatus}>
            <span className={styles.statusDot} />
            En cours…
          </span>
        )}
      </div>

      <div className={styles.content}>
        {isEmpty ? (
          <div className={styles.emptyState}>
            <h2 className={styles.emptyTitle}>Par où commencer ?</h2>
            <p className={styles.emptyText}>
              Posez votre question sur la comptabilité, la fiscalité, le droit
              notarial, le commissariat aux comptes ou la gestion de
              copropriété.
            </p>

            <div className={styles.suggestions}>
              <div className={styles.suggestionsLabel}>Essayer</div>
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  className={styles.suggestionButton}
                  onClick={() => onSuggestionClick(suggestion)}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className={styles.messageStream}>
            {messages.map((message) => (
              <ChatMessage key={message.id} message={message} />
            ))}
            {isLoading && (
              <div className={styles.loader}>
                <Image
                  src="/branding/heart-book.svg"
                  alt=""
                  width={20}
                  height={20}
                  className={styles.loaderIcon}
                />
                Fiscalia réfléchit…
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      <div className={styles.footer}>
        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.inputRow}>
            <textarea
              ref={textareaRef}
              className={styles.textarea}
              value={input}
              placeholder="Posez votre question…"
              rows={1}
              onChange={(event) => {
                handleInputChange(event as unknown as React.ChangeEvent<HTMLInputElement>);
                resizeTextarea();
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  handleSubmit(event as unknown as FormEvent<HTMLFormElement>);
                }
              }}
            />
          </div>

          <div className={styles.actions}>
            <p className={styles.helper}>
              Entrée pour envoyer · Maj+Entrée pour une nouvelle ligne
            </p>
            <button
              type="submit"
              className={styles.submit}
              disabled={isLoading || !input.trim()}
            >
              Envoyer
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
