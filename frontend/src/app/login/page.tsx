interface LoginPageProps {
  searchParams?: Promise<{ callbackUrl?: string }>;
}

function getSafeCallbackUrl(raw: string | undefined): string {
  if (!raw) return "/";
  // Accept only relative paths (no protocol, no external host)
  try {
    const url = new URL(raw, "http://localhost");
    if (url.origin !== "http://localhost") return "/";
  } catch {
    return "/";
  }
  return raw.startsWith("/") ? raw : "/";
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const callbackUrl = getSafeCallbackUrl(params?.callbackUrl);

  return (
    <main
      style={{
        minHeight: "100dvh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f9fafb",
        padding: "24px",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "380px",
          border: "1px solid #e5e7eb",
          borderRadius: "12px",
          background: "#ffffff",
          padding: "24px",
        }}
      >
        <h1 style={{ margin: "0 0 8px", fontSize: "20px" }}>
          Connexion Fiscalia
        </h1>
        <p style={{ margin: "0 0 18px", color: "#6b7280", fontSize: "14px" }}>
          L'application web nécessite une connexion OAuth.
        </p>
        <a
          href={`/api/auth/signin/github?callbackUrl=${encodeURIComponent(callbackUrl)}`}
          style={{
            display: "inline-flex",
            width: "100%",
            justifyContent: "center",
            textDecoration: "none",
            padding: "10px 14px",
            borderRadius: "10px",
            border: "1px solid #111827",
            background: "#111827",
            color: "#ffffff",
            fontSize: "14px",
            fontWeight: 600,
          }}
        >
          Continuer avec GitHub
        </a>
      </div>
    </main>
  );
}
