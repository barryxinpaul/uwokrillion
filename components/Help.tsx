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
          Four questions a day about Western, the same for everyone. Give a right answer that few people would think of.
          Weldon barely gets you moving. Something odd gets you up to 100 steps.
        </p>
        <p>You get three tries a question, and there’s no clock. Four hundred steps is the top of the tower.</p>
        <h3>Who decides what’s rare?</h3>
        <p>
          We do, for now. Each answer has a guess at how many people in 100 would say it, and those guesses set today’s
          steps. Once 30 people have answered a question, you’ll also see how many said the same as you. Past walks mix those
          real answers in.
        </p>
        <h3>Sure you were right?</h3>
        <p>
          Our lists have gaps. If a guess is refused we keep the words, not who typed them, so the list can be fixed.
        </p>
        <h3>What we store</h3>
        <p>
          Your scores and streak stay on this device. Today’s answers are counted without your name. A cookie with a random
          number stops one person being counted twice.
        </p>
        <button className="button" onClick={close}>Got it</button>
        <p className="fine">Made by a student for fun. {GAME.name} isn’t affiliated with Western University or with Krillion.</p>
      </div>
    </dialog>
  );
}
