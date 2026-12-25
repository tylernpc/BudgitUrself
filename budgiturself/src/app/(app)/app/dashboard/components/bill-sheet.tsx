"use client";

import { useState, type FormEvent } from "react";
import { CreditCard as CreditCardIcon, Landmark, User } from "lucide-react";
import { BILL_CATEGORIES, billSchema, type BillInput } from "@/lib/budget/schemas";
import type { Bill, BillType, CreditCard } from "@/lib/budget/types";
import { amountText } from "../lib/money-input";
import {
  CircleOption,
  DeleteButton,
  Fields,
  MoneyField,
  PrimaryButton,
  SelectField,
  Sheet,
  SheetError,
  TextField,
} from "./sheet";

/** What pays the bill, which is all that separates the three types. */
const PAID_BY: { type: BillType; label: string; icon: React.ReactNode }[] = [
  { type: "recurring", label: "Bank", icon: <Landmark /> },
  { type: "digital", label: "Card", icon: <CreditCardIcon /> },
  { type: "personal", label: "Person", icon: <User /> },
];

interface BillSheetProps {
  open: boolean;
  onClose: () => void;
  /** `null` adds a new one. */
  bill: Bill | null;
  suggestedName?: string;
  cards: CreditCard[];
  onSave: (input: BillInput) => void;
  onRemove: (bill: Bill) => void;
}

export function BillSheet({
  open,
  onClose,
  bill,
  suggestedName = "",
  cards,
  onSave,
  onRemove,
}: BillSheetProps) {
  const [type, setType] = useState<BillType>(bill?.type ?? "recurring");
  const [name, setName] = useState(bill?.name ?? suggestedName);
  const [amount, setAmount] = useState(bill ? amountText(bill.amount) : "");
  const [day, setDay] = useState(String(bill?.chargeDate ?? 1));
  const [cardId, setCardId] = useState(bill?.type === "digital" ? bill.cardId : cards[0]?.id);
  const [category, setCategory] = useState(bill?.type === "digital" ? bill.category : "Other");
  const [owedTo, setOwedTo] = useState(bill?.type === "personal" ? bill.owedTo : "");
  const [error, setError] = useState<string>();

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = billSchema.safeParse({
      type,
      name,
      amount,
      chargeDate: day,
      cardId,
      category,
      owedTo,
    });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const field = issue?.path[0];
      setError(
        field === "name"
          ? "Give it a name"
          : field === "owedTo"
            ? "Say who it's for"
            : issue?.message,
      );
      return;
    }
    onSave(parsed.data);
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={bill?.name ?? "New bill"}
      theme="theme-bills"
      action={
        bill && (
          <DeleteButton
            label={`Delete ${bill.name}`}
            onClick={() => {
              onRemove(bill);
              onClose();
            }}
          />
        )
      }
    >
      <form onSubmit={handleSubmit}>
        <div role="radiogroup" aria-label="Paid by" className="flex justify-around pt-2 pb-2">
          {PAID_BY.map((option) => (
            <CircleOption
              key={option.type}
              size="lg"
              icon={option.icon}
              label={option.label}
              selected={type === option.type}
              disabled={option.type === "digital" && cards.length === 0}
              onClick={() => setType(option.type)}
            />
          ))}
        </div>
        <Fields>
          <TextField
            label="Name"
            placeholder="Rent"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <MoneyField label="Amount" value={amount} onChange={setAmount} />
          <TextField
            label="Day"
            inputMode="numeric"
            value={day}
            onChange={(event) => setDay(event.target.value.replace(/\D/g, "").slice(0, 2))}
          />
          {type === "digital" && (
            <>
              <SelectField
                label="Card"
                value={cardId}
                onChange={(event) => setCardId(event.target.value)}
              >
                {cards.map((card) => (
                  <option key={card.id} value={card.id}>
                    {card.name}
                  </option>
                ))}
              </SelectField>
              <SelectField
                label="Category"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                {BILL_CATEGORIES.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </SelectField>
            </>
          )}
          {type === "personal" && (
            <TextField
              label="Person"
              placeholder="Dad"
              value={owedTo}
              onChange={(event) => setOwedTo(event.target.value)}
            />
          )}
        </Fields>
        <SheetError message={error} />
        <PrimaryButton className="mt-4">{bill ? "Save" : "Add bill"}</PrimaryButton>
      </form>
    </Sheet>
  );
}
