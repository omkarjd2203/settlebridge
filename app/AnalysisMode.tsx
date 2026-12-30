"use client";
import {createContext, useContext, type ReactNode} from "react";
const Mode = createContext(false);
export const useLiveMode = () => useContext(Mode);
export default function AnalysisMode({live, children}: {live: boolean; children: ReactNode}) {
  return <Mode.Provider value={live}>{children}</Mode.Provider>;
}
