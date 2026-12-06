import Link from "next/link";
import { UTILITIES, UTILITY_GROUPS } from "@/lib/utilities";

export const metadata = { title: "Utilities — AIFlow" };

export default function UtilitiesPage() {
  return (
    <main className="section">
      <div className="shell">
        <p className="eyebrow">Utilities</p>
        <h1 style={{ fontSize: 32, marginTop: 8 }}>Everyday tools, right in your browser</h1>
        <p className="lede" style={{ marginTop: 8 }}>
          Free utilities for text, colour, images, PDFs and audio. Everything runs on your
          device — nothing is uploaded and no sign-up is needed.
        </p>

        {UTILITY_GROUPS.map((group) => (
          <section key={group} style={{ marginTop: 36 }}>
            <h2 style={{ fontSize: 20, marginBottom: 14 }}>{group}</h2>
            <div className="grid-cards">
              {UTILITIES.filter((u) => u.group === group).map((u) => (
                <Link key={u.slug} href={`/utilities/${u.slug}`} className="card" style={{ display: "block" }}>
                  <h3 style={{ fontSize: 17 }}>{u.title}</h3>
                  <p style={{ fontSize: 14, color: "var(--ink-soft)", marginTop: 6 }}>{u.description}</p>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
