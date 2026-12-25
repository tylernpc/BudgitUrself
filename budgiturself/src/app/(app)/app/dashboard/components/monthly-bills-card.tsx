import {
  CalendarClock,
  Check,
  CreditCard as CreditCardIcon,
  Home,
  Receipt,
  Users,
} from "lucide-react";
import type { BudgetSummary } from "@/lib/budget/calculations";
import type {
  Bill,
  CreditCard,
  DigitalBill,
  PersonalBill,
  RecurringBill,
} from "@/lib/budget/types";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AddButton, EditButton, RemoveBadge } from "./actions";
import { AnimatedCurrency } from "./animated-number";
import { EmptyState } from "./empty-state";
import { Panel, PanelBody, PanelHeader, SectionLabel } from "./panel";

interface MonthlyBillsCardProps {
  summary: BudgetSummary;
  creditCards: CreditCard[];
  onAddBill: () => void;
  onEditBill: (bill: Bill) => void;
  onRemoveBill: (bill: Bill) => void;
  onTogglePaid: (bill: Bill) => void;
}

/** The charge-day chip that anchors each row, and the check that marks it paid. */
function DayChip({
  day,
  tint,
  paid,
  label,
  onToggle,
}: {
  day: number;
  tint: string;
  paid: boolean;
  label: string;
  onToggle: () => void;
}) {
  const chip =
    "grid size-10 shrink-0 place-content-center justify-items-center rounded-md border focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none";

  if (paid) {
    return (
      <button
        type="button"
        role="checkbox"
        aria-checked
        aria-label={label}
        onClick={onToggle}
        className={cn(chip, "theme-bills border-transparent bg-fill text-on-fill")}
      >
        <Check className="size-5" />
      </button>
    );
  }

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={false}
      aria-label={label}
      onClick={onToggle}
      className={cn(chip, tint)}
    >
      <span className="text-[9px] font-semibold tracking-[0.04em] text-ink-ghost uppercase">
        day
      </span>
      <span className="num text-sm leading-tight font-semibold text-ink">{day}</span>
    </button>
  );
}

interface BillRowActions {
  onEdit: () => void;
  onRemove: () => void;
  onTogglePaid: () => void;
}

function BillRow({
  bill: { name, amount, chargeDate, paid },
  tint,
  badge,
  meta,
  onEdit,
  onRemove,
  onTogglePaid,
}: BillRowActions & {
  bill: Bill;
  tint: string;
  badge?: string;
  meta: React.ReactNode;
}) {
  return (
    <li className="surface-quiet relative flex items-center gap-3 px-3 py-2.5">
      <DayChip
        day={chargeDate}
        tint={tint}
        paid={paid}
        label={`${name} paid`}
        onToggle={onTogglePaid}
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h4 className={cn("truncate text-sm font-medium", paid ? "text-ink-faint" : "text-ink")}>
            {name}
          </h4>
          {badge && (
            <span className="rounded border border-hairline bg-panel px-1.5 py-px text-[10px] font-medium text-ink-faint">
              {badge}
            </span>
          )}
        </div>
        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-ghost">{meta}</p>
      </div>
      <span className="flex shrink-0 items-center gap-1">
        <span className="num mr-1 text-sm font-medium text-ink">{formatCurrency(amount)}</span>
        <EditButton label={`Edit ${name}`} onClick={onEdit} />
      </span>
      <RemoveBadge label={`Remove ${name}`} onClick={onRemove} />
    </li>
  );
}

function DigitalBillRow({
  bill,
  cardName,
  ...actions
}: BillRowActions & { bill: DigitalBill; cardName: string }) {
  return (
    <BillRow
      bill={bill}
      tint="border-tone-indigo/25 bg-tone-indigo/10"
      badge={bill.category}
      meta={
        <>
          <CreditCardIcon className="size-3" />
          {cardName}
        </>
      }
      {...actions}
    />
  );
}

function RecurringBillRow({ bill, ...actions }: BillRowActions & { bill: RecurringBill }) {
  return (
    <BillRow
      bill={bill}
      tint="border-tone-violet/25 bg-tone-violet/10"
      meta={
        <>
          <Home className="size-3" />
          Fixed charge
        </>
      }
      {...actions}
    />
  );
}

function PersonalBillRow({ bill, ...actions }: BillRowActions & { bill: PersonalBill }) {
  return (
    <BillRow
      bill={bill}
      tint="border-tone-amber/25 bg-tone-amber/10"
      meta={
        <>
          <Users className="size-3" />
          Owed to {bill.owedTo}
        </>
      }
      {...actions}
    />
  );
}

export function MonthlyBillsCard({
  summary,
  creditCards,
  onAddBill,
  onEditBill,
  onRemoveBill,
  onTogglePaid,
}: MonthlyBillsCardProps) {
  const cardNames = new Map(creditCards.map((card) => [card.id, card.name]));

  return (
    <Panel>
      <PanelHeader
        icon={<CalendarClock />}
        accent="cyan"
        title="Monthly bills"
        action={<AddButton label="Add bill" onClick={onAddBill} />}
      />

      <PanelBody className="space-y-6">
        <div className="grid gap-8 lg:grid-cols-3 lg:grid-rows-[auto_1fr] lg:gap-x-10 lg:gap-y-0">
          <section className="lg:row-span-2 lg:grid lg:grid-rows-subgrid">
            <div className="mb-2.5 flex items-center justify-between gap-3">
              <h3 className="flex items-center gap-2 font-display text-lg text-ink">
                <Home className="size-4 text-tone-violet" />
                Recurring bills
              </h3>
              <span className="num rounded-md border border-hairline bg-quiet px-2 py-0.5 text-xs font-medium text-ink-muted">
                {formatCurrency(summary.recurringBillsTotal)}
              </span>
            </div>
            {summary.recurringBills.length === 0 ? (
              <EmptyState>No fixed bills tracked yet</EmptyState>
            ) : (
              <ul className="space-y-2.5">
                {summary.recurringBills.map((bill) => (
                  <RecurringBillRow
                    key={bill.id}
                    bill={bill}
                    onEdit={() => onEditBill(bill)}
                    onRemove={() => onRemoveBill(bill)}
                    onTogglePaid={() => onTogglePaid(bill)}
                  />
                ))}
              </ul>
            )}
          </section>

          <section className="lg:row-span-2 lg:grid lg:grid-rows-subgrid">
            <div className="mb-2.5 flex items-center justify-between gap-3">
              <h3 className="flex items-center gap-2 font-display text-lg text-ink">
                <Receipt className="size-4 text-tone-indigo" />
                Subscriptions
              </h3>
              <span className="num rounded-md border border-hairline bg-quiet px-2 py-0.5 text-xs font-medium text-ink-muted">
                {formatCurrency(summary.digitalBillsTotal)}
              </span>
            </div>
            {summary.digitalBills.length === 0 ? (
              <EmptyState>No subscriptions tracked yet</EmptyState>
            ) : (
              <ul className="space-y-2.5">
                {summary.digitalBills.map((bill) => (
                  <DigitalBillRow
                    key={bill.id}
                    bill={bill}
                    cardName={cardNames.get(bill.cardId) ?? ""}
                    onEdit={() => onEditBill(bill)}
                    onRemove={() => onRemoveBill(bill)}
                    onTogglePaid={() => onTogglePaid(bill)}
                  />
                ))}
              </ul>
            )}
          </section>

          <section className="lg:row-span-2 lg:grid lg:grid-rows-subgrid">
            <div className="mb-2.5 flex items-center justify-between gap-3">
              <h3 className="flex items-center gap-2 font-display text-lg text-ink">
                <Users className="size-4 text-tone-amber" />
                Personal owed bills
              </h3>
              <span className="num rounded-md border border-hairline bg-quiet px-2 py-0.5 text-xs font-medium text-ink-muted">
                {formatCurrency(summary.personalBillsTotal)}
              </span>
            </div>
            {summary.personalBills.length === 0 ? (
              <EmptyState>Nobody to pay back right now</EmptyState>
            ) : (
              <ul className="space-y-2.5">
                {summary.personalBills.map((bill) => (
                  <PersonalBillRow
                    key={bill.id}
                    bill={bill}
                    onEdit={() => onEditBill(bill)}
                    onRemove={() => onRemoveBill(bill)}
                    onTogglePaid={() => onTogglePaid(bill)}
                  />
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="wash wash-indigo flex items-center justify-between gap-4 rounded-lg px-4 py-3.5">
          <SectionLabel className="text-tone-indigo">Total monthly bills</SectionLabel>
          <p className="font-display text-2xl text-ink">
            <AnimatedCurrency value={summary.monthlyBillsTotal} />
          </p>
        </div>
      </PanelBody>
    </Panel>
  );
}
