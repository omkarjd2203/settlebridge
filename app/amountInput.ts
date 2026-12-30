import { paise } from "../lib/ledger";

// Presentation-only parsing. The ledger still receives integer paise and
// validates its existing limits. Accept plain numbers and conventional
// Indian/Western grouping; reject malformed grouping rather than guessing.
export function inputPaise(raw: string) {
  const text = raw.trim().replace(/^(?:₹|INR\b|Rs\.?(?=\s|\d))\s*/i, "");
  if (!/^(?:\d{1,7}|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})*,\d{3})(?:\.\d{1,2})?$/.test(text))
    return 0;
  return paise(text.replaceAll(",", ""));
}
