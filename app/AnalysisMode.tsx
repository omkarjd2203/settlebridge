"use client";
import {createContext, useContext, type ReactNode} from "react";
const Mode = createContext({live:false, reviewCode:""});
export const useLiveMode = () => useContext(Mode).live;
export const useReviewCode = () => useContext(Mode).reviewCode;
export default function AnalysisMode({live, reviewCode="", children}: {live:boolean; reviewCode?:string; children:ReactNode}) {
  return <Mode.Provider value={{live, reviewCode}}>{children}</Mode.Provider>;
}
