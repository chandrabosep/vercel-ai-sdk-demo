"use client";

/**
 * Root error boundary. Next.js 16 wants one of these; supplying our own also
 * avoids a dev-server warning about its builtin fallback, and it's a nicer
 * page than a white screen if something in a lesson throws.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
          background: "#fbfaf7",
          color: "#1a1a1a",
          padding: "3rem 1.5rem",
        }}
      >
        <div style={{ maxWidth: 640, margin: "0 auto" }}>
          <h1 style={{ fontSize: 22, fontWeight: 700 }}>Something threw.</h1>
          <p style={{ marginTop: 8, fontSize: 14, color: "#5b5b5b" }}>
            Check the terminal running <code>npm run dev</code> — the real stack
            trace is there.
          </p>
          <pre
            style={{
              marginTop: 16,
              padding: 12,
              borderRadius: 8,
              background: "#1e1e2e",
              color: "#cdd6f4",
              fontSize: 12,
              overflowX: "auto",
            }}
          >
            {error.message}
          </pre>
          <button
            onClick={reset}
            style={{
              marginTop: 16,
              padding: "8px 16px",
              borderRadius: 8,
              border: "none",
              background: "#4338ca",
              color: "#fff",
              fontSize: 14,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
