"use client";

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
  "Quelles sont les etapes d'une succession ?",
  "Comment convoquer une AG de copropriete ?",
];

export function Chat({ conversationId, initialMessages = [] }: ChatProps) {
  const router = useRouter();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [convoId, setConvoId] = useState(conversationId);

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
        router.replace(`/chat/${newId}`, { scroll: false });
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
          {isEmpty ? "NOUVEAU DOSSIER" : "DOSSIER ACTIF"}
        </span>
        <span className={styles.headerStatus}>
          STATUT: {isLoading ? "TRAITEMENT..." : "EN ATTENTE"}
        </span>
      </div>

      <div className={styles.content}>
        {isEmpty ? (
          <div className={styles.emptyState}>
            <h2 className={styles.emptyTitle}>SYSTEME EXPERT BUREAUCRATIQUE</h2>
            <p className={styles.emptyText}>
              Veuillez soumettre votre requete. Domaines d'expertise :
              <br />- Comptabilite et fiscalite
              <br />- Droit notarial
              <br />- Commissariat aux comptes
              <br />- Gestion de copropriete
            </p>

            <div className={styles.suggestions}>
              <div className={styles.suggestionsLabel}>Requetes suggerees</div>
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  className={styles.suggestionButton}
                  onClick={() => onSuggestionClick(suggestion)}
                >
                  {`> ${suggestion}`}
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
                <span className={styles.cursor}>_</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      <div className={styles.footer}>
        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.inputRow}>
            <span className={styles.prompt}>{">"}</span>
            <textarea
              ref={textareaRef}
              className={styles.textarea}
              value={input}
              placeholder="ENTREZ VOTRE REQUETE..."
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
              Appuyez sur Entree pour soumettre. Maj+Entree pour un saut de ligne.
            </p>
            <button
              type="submit"
              className={styles.submit}
              disabled={isLoading || !input.trim()}
            >
              [ EXECUTER ]
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
