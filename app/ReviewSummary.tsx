"use client";
import { useId, useRef, useState } from "react";
import { Copy } from "lucide-react";

export default function ReviewSummary({ text }: { text: string }) {
  const feedback=useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const [copied, setCopied] = useState("");
  const [manual, setManual] = useState(false);
  return (
    <details className="share-summary">
      <summary>Copy a balance summary</summary>
      <p>Review these figures yourself before sharing them. Nothing is sent automatically.</p>
      <label>
        Text to copy
        <textarea value={text} ref={field} readOnly rows={10} />
      </label>
      <button type="button" aria-describedby={feedback} onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(text);
          setManual(false);
        } catch {
          field.current?.focus();
          field.current?.select();
          setCopied("");
          setManual(true);
        }
      }}><Copy /> Copy summary</button>
      <p id={feedback} role="status" aria-live="polite">{copied === text ? "Copied. Share manually only if you choose." : manual ? "Copy failed. Select the summary and copy it manually." : ""}</p>
    </details>
  );
}
