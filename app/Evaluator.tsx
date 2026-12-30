import { useRef, type ReactNode } from "react";
export default function Evaluator({ children }: { children: ReactNode }) {
  const modal = useRef<HTMLDialogElement>(null);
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
