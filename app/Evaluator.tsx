import { useRef, useSyncExternalStore, type ReactNode } from "react";
import { useReviewCode } from "./AnalysisMode";
const subscribe = () => () => {};
function localEvaluator() {
  return ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname) &&
    new URLSearchParams(window.location.search).get("evaluator") === "1";
}
export default function Evaluator({ children }: { children: ReactNode }) {
  const modal = useRef<HTMLDialogElement>(null);
  const enabled = useSyncExternalStore(subscribe, localEvaluator, () => false);
  const reviewCode = useReviewCode();
  if (!enabled && !reviewCode) return null;
  return (
    <>
      <button className="evaluator" onClick={() => modal.current?.showModal()}>
        Evaluator view
      </button>
      <dialog aria-label="Evaluator view" ref={modal}>
        <div className="line">
          <h2>Evaluator view</h2>
          <button onClick={() => modal.current?.close()}>Close</button>
        </div>
        {children}
      </dialog>
    </>
  );
}
