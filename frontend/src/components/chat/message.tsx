import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Message } from "ai";

interface MessageProps {
  message: Message | { role: string; content: string };
}

export function ChatMessage({ message }: MessageProps) {
  const isUser = message.role === "user";

  return (
    <div
      style={{
        display: "flex",
        justifyContent: isUser ? "flex-end" : "flex-start",
        marginBottom: "16px",
        gap: "8px",
        alignItems: "flex-start",
      }}
    >
      {!isUser && (
        <div
          style={{
            width: "28px",
            height: "28px",
            borderRadius: "50%",
            background: "#1d4ed8",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            fontSize: "14px",
            marginTop: "2px",
          }}
        >
          ⚖️
        </div>
      )}
      <div
        style={{
          maxWidth: "75%",
          padding: "10px 14px",
          borderRadius: isUser ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
          background: isUser ? "#1d4ed8" : "#f3f4f6",
          color: isUser ? "#ffffff" : "#111827",
          fontSize: "14px",
          lineHeight: "1.6",
        }}
      >
        {isUser ? (
          <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{message.content}</p>
        ) : (
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              p: ({ children }) => (
                <p style={{ margin: "0 0 8px 0" }}>{children}</p>
              ),
              ul: ({ children }) => (
                <ul style={{ margin: "8px 0", paddingLeft: "20px" }}>
                  {children}
                </ul>
              ),
              ol: ({ children }) => (
                <ol style={{ margin: "8px 0", paddingLeft: "20px" }}>
                  {children}
                </ol>
              ),
              code: ({ children, className }) => {
                const isBlock = className?.startsWith("language-");
                return isBlock ? (
                  <pre
                    style={{
                      background: "#1f2937",
                      color: "#f9fafb",
                      padding: "12px",
                      borderRadius: "6px",
                      overflow: "auto",
                      fontSize: "13px",
                      margin: "8px 0",
                    }}
                  >
                    <code>{children}</code>
                  </pre>
                ) : (
                  <code
                    style={{
                      background: "#e5e7eb",
                      padding: "2px 4px",
                      borderRadius: "3px",
                      fontSize: "13px",
                    }}
                  >
                    {children}
                  </code>
                );
              },
              table: ({ children }) => (
                <div style={{ overflowX: "auto", margin: "8px 0" }}>
                  <table
                    style={{
                      borderCollapse: "collapse",
                      width: "100%",
                      fontSize: "13px",
                    }}
                  >
                    {children}
                  </table>
                </div>
              ),
              th: ({ children }) => (
                <th
                  style={{
                    border: "1px solid #d1d5db",
                    padding: "6px 10px",
                    background: "#f9fafb",
                    fontWeight: 600,
                  }}
                >
                  {children}
                </th>
              ),
              td: ({ children }) => (
                <td
                  style={{
                    border: "1px solid #d1d5db",
                    padding: "6px 10px",
                  }}
                >
                  {children}
                </td>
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
