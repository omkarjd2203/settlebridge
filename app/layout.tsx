import "@fontsource/roboto/latin-400.css";
import "@fontsource/roboto/latin-500.css";
import "@fontsource/roboto/latin-700.css";
import "./style.css";
import AnalysisMode from "./AnalysisMode";
import { liveConfigured } from "../lib/liveMode";
export const metadata = {
  title: "SettleBridge",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body><AnalysisMode live={liveConfigured()}>{children}</AnalysisMode></body>
    </html>
  );
}
