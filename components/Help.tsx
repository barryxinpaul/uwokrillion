"use client";
import { useEffect, useRef } from "react";
import { GAME } from "@/lib/config";

export default function Help({ open, close }: { open: boolean; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open && !ref.current!.open) ref.current!.showModal();
    if (!open && ref.current!.open) ref.current!.close();
  }, [open]);
  return (
    <dialog ref={ref} className="help" onClose={close} onClick={(e) => e.target === ref.current && close()} aria-labelledby="help-title">
      <div tabIndex={-1} autoFocus ref={(el) => void el?.setAttribute("autofocus", "")}>
        <h2 id="help-title">How it works</h2>
        <p>
          Four questions a day, the same for everyone. The fewer people who’d give your answer, the more steps it’s worth, up
          to 100 each. At 400, {GAME.goose} is on top of the tower.
        </p>
        <p>No clock. You get three tries a question, and your first miss is free.</p>
        <h3>Who decides what’s rare?</h3>
        <p>
          For now, we guess how many people in 100 would say it. Once 30 people have answered, you’ll also see how many
          agreed with you.
        </p>
        <h3>What we keep</h3>
        <p>
          Your score and streak stay on this device. Answers are counted without names, using a random cookie. Refused ones
          are kept too, so we can fix our lists.
        </p>
        <button className="button" onClick={close}>Got it</button>
        <p className="fine">Made by a student for fun. {GAME.name} isn’t affiliated with Western University or with Krillion.</p>
      </div>
    </dialog>
  );
}
