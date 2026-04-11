import type { Message } from "ai";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import styles from "./message.module.css";

interface MessageProps {
  message: Message | { role: string; content: string };
}

export function ChatMessage({ message }: MessageProps) {
  const isUser = message.role === "user";

  return (
    <div
      className={`${styles.message} ${isUser ? styles.messageUser : styles.messageAssistant}`}
    >
      <div className={`${styles.label} ${isUser ? styles.labelUser : styles.labelAssistant}`}>
        {isUser ? "Vous" : "Fiscalia"}
      </div>

      <div className={styles.body}>
        {isUser ? (
          <p>{message.content}</p>
        ) : (
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              code: ({ children, className }) =>
                className?.startsWith("language-") ? (
                  <pre className={styles.codeBlock}>
                    <code>{children}</code>
                  </pre>
                ) : (
                  <code className={styles.inlineCode}>{children}</code>
                ),
              table: ({ children }) => (
                <div className={styles.tableWrap}>
                  <table className={styles.table}>{children}</table>
                </div>
              ),
              th: ({ children }) => <th className={styles.th}>{children}</th>,
              td: ({ children }) => <td className={styles.td}>{children}</td>,
              blockquote: ({ children }) => (
                <blockquote className={styles.blockquote}>{children}</blockquote>
              ),
            }}
          >
            {message.content as string}
          </ReactMarkdown>
        )}
      </div>
    </div>
  );
}
