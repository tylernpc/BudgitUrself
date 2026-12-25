"use client";

import { useState, type FormEvent } from "react";
import { CreditCard as CreditCardIcon, Landmark } from "lucide-react";
import { utilization } from "@/lib/budget/calculations";
import {
  creditCardSchema,
  type CreditCardInput,
  type CreditCardPaymentInput,
} from "@/lib/budget/schemas";
import type { CreditCard } from "@/lib/budget/types";
import { formatWholeCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import { amountText } from "../lib/money-input";
import { HIGH_USE } from "./overview-screen";
import {
  DeleteButton,
  Fields,
  MoneyField,
  MoneyHeadline,
  PrimaryButton,
  SecondaryButton,
  Sheet,
  SheetError,
  TextField,
  type SectionTheme,
} from "./sheet";

interface CardSheetProps {
  open: boolean;
  onClose: () => void;
  theme: SectionTheme;
  /** `null` adds a new one. */
  card: CreditCard | null;
  bankBalance: number;
  onSave: (input: CreditCardInput) => void;
  onPay: (input: CreditCardPaymentInput) => void;
  onRemove: (card: CreditCard) => void;
}

export function CardSheet({
  open,
  onClose,
  theme,
  card,
  bankBalance,
  onSave,
  onPay,
  onRemove,
}: CardSheetProps) {
  const [paying, setPaying] = useState(false);
  const [name, setName] = useState(card?.name ?? "");
  const [balance, setBalance] = useState(card ? amountText(card.balance) : "");
  const [limit, setLimit] = useState(card ? amountText(card.limit) : "");
  const [error, setError] = useState<string>();

  if (card && paying) {
    return (
      <PaySheet
        open={open}
        onClose={onClose}
        theme={theme}
        card={card}
        bankBalance={bankBalance}
        onPay={onPay}
      />
    );
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = creditCardSchema.safeParse({ name, balance: balance || 0, limit });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setError(issue?.path[0] === "name" ? "Give it a name" : issue?.message);
      return;
    }
    onSave(parsed.data);
    onClose();
  };

  const used = utilization(Number(balance), Number(limit));

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={card?.name ?? "New card"}
      theme={theme}
      action={
        card && (
          <DeleteButton
            label={`Delete ${card.name}`}
            onClick={() => {
              onRemove(card);
              onClose();
            }}
          />
        )
      }
    >
      <form onSubmit={handleSubmit}>
        <Fields>
          {!card && (
            <TextField
              label="Name"
              placeholder="Visa"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          )}
          <MoneyField label="Balance" value={balance} onChange={setBalance} />
          <MoneyField label="Limit" value={limit} onChange={setLimit} />
          {card && (
            <TextField
              label="Name"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          )}
        </Fields>
        {card && (
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-chip">
            <div
              className={cn(
                "h-full rounded-full transition-[width] duration-300",
                used > HIGH_USE ? "meter-fill-hot" : "meter-fill",
              )}
              style={{ width: `${used * 100}%` }}
            />
          </div>
        )}
        <SheetError message={error} />
        <div className="mt-5 flex gap-2.5">
          {card && card.balance > 0 && (
            <SecondaryButton onClick={() => setPaying(true)}>Pay</SecondaryButton>
          )}
          <PrimaryButton>{card ? "Save" : "Add card"}</PrimaryButton>
        </div>
      </form>
    </Sheet>
  );
}

function BeforeAfter({
  icon,
  name,
  before,
  after,
}: {
  icon: React.ReactNode;
  name: string;
  before: number;
  after: number;
}) {
  return (
    <li className="flex min-h-[62px] items-center gap-3.5 text-[17px] font-medium">
      <span className="grid size-11 place-items-center rounded-full bg-chip [&_svg]:size-[22px]">
        {icon}
      </span>
      <span className="min-w-0 flex-1 truncate">{name}</span>
      <s className="font-display text-[19px] text-ink-faint">{formatWholeCurrency(before)}</s>
      <span className="font-display text-[27px]">{formatWholeCurrency(after)}</span>
    </li>
  );
}

function PaySheet({
  open,
  onClose,
  theme,
  card,
  bankBalance,
  onPay,
}: Pick<CardSheetProps, "open" | "onClose" | "theme" | "bankBalance" | "onPay"> & {
  card: CreditCard;
}) {
  const [text, setText] = useState(amountText(card.balance));
  const amount = Number(text) || 0;
  const tooMuch = amount > card.balance;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onPay({ id: card.id, amount });
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title={`Pay ${card.name}`} theme={theme}>
      <form onSubmit={handleSubmit}>
        <MoneyHeadline label="Payment" value={text} onChange={setText} />
        <ul>
          <BeforeAfter
            icon={<Landmark />}
            name="Bank"
            before={bankBalance}
            after={bankBalance - amount}
          />
          <BeforeAfter
            icon={<CreditCardIcon />}
            name={card.name}
            before={card.balance}
            after={Math.max(card.balance - amount, 0)}
          />
        </ul>
        <SheetError message={tooMuch ? "That's more than you owe" : undefined} />
        <PrimaryButton disabled={amount <= 0 || tooMuch} className="mt-5">
          Record payment
        </PrimaryButton>
      </form>
    </Sheet>
  );
}
