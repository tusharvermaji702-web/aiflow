import Link from "next/link";
import type { ReactNode } from "react";

export default function UtilityShell({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="section">
      <div className="shell" style={{ maxWidth: 860 }}>
        <Link href="/utilities" style={{ fontSize: 14, color: "var(--ink-soft)" }}>
          ← All utilities
        </Link>
        <p className="eyebrow" style={{ marginTop: 20 }}>Utility</p>
        <h1 style={{ fontSize: 32, marginTop: 8 }}>{title}</h1>
        <p className="lede" style={{ marginTop: 8 }}>{description}</p>
        <p style={{ fontSize: 13, color: "var(--ink-faint)", marginTop: 6 }}>
          Runs entirely in your browser. Your files are never uploaded.
        </p>
        <div className="card" style={{ marginTop: 28 }}>{children}</div>
      </div>
    </main>
  );
}

export function ErrorBox({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div style={{ marginTop: 16, padding: 12, borderRadius: 8, background: "#fdecec", border: "1px solid #e5b5b5" }}>
      <p style={{ fontSize: 13, color: "#8a3a3a" }}>{message}</p>
    </div>
  );
}

export function ResultBox({ children }: { children: ReactNode }) {
  return (
    <div style={{ marginTop: 16, padding: 14, borderRadius: 8, background: "var(--accent-soft)" }}>
      {children}
    </div>
  );
}

export const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: 12,
  borderRadius: 8,
  border: "1px solid var(--line)",
  fontSize: 14,
};

export const monoStyle: React.CSSProperties = { ...inputStyle, fontFamily: "var(--font-mono)" };
