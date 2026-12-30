"use client";
import { createContext, useContext, type ReactNode } from "react";

// These are fictional display names. The ledger/API retain their original aliases.
export const demoNames = {
  "Friend A": "Aarav", "Friend B": "Meera", "Friend C": "Rohan",
  "Friend D": "Ananya", "Friend E": "Kavya", "Friend F": "Arjun",
  "Friend G": "Neha", "Friend H": "Vikram", "Friend I": "Isha", "Friend J": "Kabir",
} as Record<string, string>;
export const showName = (value: string, enabled: boolean) => enabled
  ? value.replace(/\bFriend [A-J]\b/gi, (key) => demoNames["Friend " + key.slice(-1).toUpperCase()] ?? key)
  : value;
export const canonicalName = (value: string, enabled: boolean) => {
  if (!enabled) return value;
  return value.replace(new RegExp("\\b(" + Object.values(demoNames).join("|") + ")\\b", "gi"),
    (word) => Object.keys(demoNames).find(k => demoNames[k].toLowerCase() === word.toLowerCase()) ?? word);
};
const Demo = createContext(false);
export function DemoNames({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  return <Demo.Provider value={enabled}>{children}</Demo.Provider>;
}
export function useDemoNames() {
  const enabled = useContext(Demo);
  return { enabled, name: (s: string) => showName(s, enabled), canonical: (s: string) => canonicalName(s, enabled) };
}
export function PersonAvatar({ person }: { person: string }) {
  const {name} = useDemoNames();
  const display = name(person);
  const color = Math.max(0, "ABCDEFGHIJ".indexOf(person.slice(-1))) % 5;
  return <span className={"person-avatar avatar-" + color} aria-hidden="true">{display.slice(0,1).toUpperCase()}</span>;
}
