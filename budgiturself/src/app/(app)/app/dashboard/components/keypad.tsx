"use client";

import type { Dispatch, KeyboardEvent, ReactNode, SetStateAction } from "react";
import { Delete } from "lucide-react";
import { cleanAmount } from "../lib/money-input";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0"];

type SetAmount = Dispatch<SetStateAction<string>>;

const press = (setAmount: SetAmount, key: string) =>
  setAmount((current) => cleanAmount(current + key));
const erase = (setAmount: SetAmount) => setAmount((current) => current.slice(0, -1));

/** The keypad is for thumbs; a real keyboard types straight into it. */
export function typeAmount(event: KeyboardEvent, setAmount: SetAmount) {
  if (event.metaKey || event.ctrlKey || event.altKey || event.target instanceof HTMLInputElement) {
    return;
  }
  if (KEYS.includes(event.key)) {
    press(setAmount, event.key);
  } else if (event.key === "Backspace") {
    erase(setAmount);
  }
}

export function Keypad({ setAmount }: { setAmount: SetAmount }) {
  return (
    <div className="my-3 grid grid-cols-3 font-display text-[32px]">
      {KEYS.map((key) => (
        <PadKey key={key} label={key === "." ? "Point" : key} onClick={() => press(setAmount, key)}>
          {key}
        </PadKey>
      ))}
      <PadKey label="Erase" onClick={() => erase(setAmount)}>
        <Delete className="size-7" />
      </PadKey>
    </div>
  );
}

function PadKey({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid h-[54px] touch-manipulation place-items-center rounded-2xl transition-colors select-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none active:bg-chip [@media(max-height:700px)]:h-11"
    >
      {children}
    </button>
  );
}
