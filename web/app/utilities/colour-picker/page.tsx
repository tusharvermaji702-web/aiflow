"use client";

import { useState } from "react";
import UtilityShell from "@/components/UtilityShell";

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
}

export default function ColourPicker() {
  const [hex, setHex] = useState("#2f6b4f");
  const [copied, setCopied] = useState<string | null>(null);
  const [r, g, b] = hexToRgb(hex);
  const [h, s, l] = rgbToHsl(r, g, b);
  const values = [
    { label: "HEX", value: hex.toUpperCase() },
    { label: "RGB", value: `rgb(${r}, ${g}, ${b})` },
    { label: "HSL", value: `hsl(${h}, ${s}%, ${l}%)` },
  ];

  async function copy(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      /* ignore */
    }
  }

  return (
    <UtilityShell title="Colour Picker" description="Pick any colour and copy its HEX, RGB or HSL value.">
      <div style={{ display: "flex", gap: 20, alignItems: "center", flexWrap: "wrap" }}>
        <input type="color" value={hex} onChange={(e) => setHex(e.target.value)} aria-label="Choose colour" style={{ width: 96, height: 96, border: "none", background: "none", cursor: "pointer" }} />
        <div style={{ width: 160, height: 96, borderRadius: 10, border: "1px solid var(--line)", background: hex }} />
      </div>
      <div style={{ display: "grid", gap: 10, marginTop: 20 }}>
        {values.map((v) => (
          <div key={v.label} style={{ display: "flex", gap: 10, alignItems: "center", padding: 10, border: "1px solid var(--line)", borderRadius: 8 }}>
            <div style={{ flex: 1 }}>
              <p style={{ fontSize: 12, color: "var(--ink-faint)" }}>{v.label}</p>
              <p style={{ fontFamily: "var(--font-mono)", fontSize: 14 }}>{v.value}</p>
            </div>
            <button className="btn btn-secondary" onClick={() => copy(v.label, v.value)}>{copied === v.label ? "Copied" : "Copy"}</button>
          </div>
        ))}
      </div>
    </UtilityShell>
  );
}
