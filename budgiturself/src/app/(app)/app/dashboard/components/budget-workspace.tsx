"use client";

import {
  useEffect,
  useEffectEvent,
  useOptimistic,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { unstable_rethrow } from "next/navigation";
import { summarizeBudget } from "@/lib/budget/calculations";
import { monthName } from "@/lib/budget/month";
import type { BillInput, SpendingInput } from "@/lib/budget/schemas";
import type { Bill, Budget, CreditCard, MonthlyExpense, Transaction } from "@/lib/budget/types";
import { formatCurrency } from "@/lib/format";
import {
  addBillAction,
  addCreditCardAction,
  addMonthlyExpenseAction,
  clearTransactionsAction,
  logSpendingAction,
  payCreditCardAction,
  removeBillAction,
  removeCreditCardAction,
  removeMonthlyExpenseAction,
  removeTransactionAction,
  setBankBalanceAction,
  setBillPaidAction,
  setIncomeReceivedAction,
  setMonthlyIncomeAction,
  startMonthAction,
  undoSpendingAction,
  updateBillAction,
  updateCreditCardAction,
  updateMonthlyExpenseAction,
  type ActionResult,
} from "../lib/actions";
import { budgetReducer, type OptimisticBudgetAction } from "../lib/budget-reducer";
import { dropLine, putLine, type ScratchLine, type ScratchStart } from "../lib/scratch-math";
import { transactionsReducer, type OptimisticTransactionAction } from "../lib/transactions-reducer";
import { useScratchMath } from "../lib/use-scratch-math";
import { useToday } from "../lib/use-today";
import { ActivityScreen } from "./activity-screen";
import { ActivitySheet, ClearActivitySheet } from "./activity-sheet";
import { AmountSheet } from "./amount-sheet";
import { BillSheet } from "./bill-sheet";
import { BillsScreen } from "./bills-screen";
import { BudgetSheet } from "./budget-sheet";
import { CardSheet } from "./card-sheet";
import { CurrentStateCard } from "./current-state-card";
import { ExpensesCard } from "./expenses-card";
import { FlowScreen, type BudgetDraft } from "./flow-screen";
import { HorizonView } from "./horizon-view";
import { MobileDashboardNav, type DashboardPage } from "./mobile-dashboard-nav";
import { MonthlyBillsCard } from "./monthly-bills-card";
import { NewMonthScreen } from "./new-month-screen";
import { horizonTheme, OverviewScreen } from "./overview-screen";
import { Reveal } from "./reveal";
import { ScratchDock } from "./scratch-dock";
import { ScratchNumberSheet, ScratchStartSheet } from "./scratch-sheets";
import { SettingsButton, type Profile } from "./settings-button";
import { PrimaryButton, type SectionTheme } from "./sheet";
import { SpendSheet } from "./spend-sheet";
import { ThemeColor } from "./theme-color";
import { Toast } from "./toast";
import { TransactionsCard } from "./transactions-card";

/** Which sheet is up, and what it is about. */
type SheetState =
  | { name: "bank" }
  | { name: "income" }
  | { name: "spend"; expenseId?: string; cardId?: string }
  | { name: "card"; card: CreditCard | null }
  | { name: "bill"; bill: Bill | null; suggestedName?: string }
  | { name: "budget"; expense: MonthlyExpense | null; draft?: BudgetDraft }
  | { name: "activity"; transaction: Transaction }
  | { name: "clearActivity" }
  | { name: "mathStart" }
  | { name: "mathNumber"; line: ScratchLine | null };

interface Undoable {
  label: string;
  /** Reverses something already saved. */
  undo?: () => void;
  /**
   * A deletion that has only been hidden. It is saved once the chance to undo
   * it has passed, so undoing never has to rebuild a row.
   */
  removal?: { action: OptimisticBudgetAction; save: () => Promise<ActionResult> };
}

const UNDO_MS = 5000;

/** Stands in for the Server Actions when the dashboard runs on dummy data — see `/dev/dashboard`. */
export interface PreviewHandlers {
  onBudgetAction: (action: OptimisticBudgetAction) => void;
  onTransactionAction: (action: OptimisticTransactionAction) => void;
}

interface BudgetWorkspaceProps {
  userId: string;
  budget: Budget;
  transactions: Transaction[];
  profile: Profile;
  /** Sits above the panels at `lg`. */
  desktopHeader: ReactNode;
  preview?: PreviewHandlers;
}

export function BudgetWorkspace({
  userId,
  budget: savedBudget,
  transactions: savedTransactions,
  profile,
  desktopHeader,
  preview,
}: BudgetWorkspaceProps) {
  const today = useToday();
  const [page, setPage] = useState<DashboardPage>("overview");
  const [calculating, setCalculating] = useState(false);
  const [math, setMath] = useScratchMath(userId);
  // The sheet outlives `sheetOpen` so it still has its content while it slides away.
  const [sheet, setSheet] = useState<SheetState | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetKey, setSheetKey] = useState(0);
  const [undoable, setUndoable] = useState<Undoable | null>(null);
  const [error, setError] = useState<string>();
  const [, startTransition] = useTransition();
  // Reflects the mutation immediately; if the action below fails, revalidatePath
  // never runs, `savedBudget` never changes, and this reverts on its own once
  // the transition settles — no manual rollback needed.
  const [optimisticBudget, applyOptimistic] = useOptimistic(savedBudget, budgetReducer);
  const [transactions, applyOptimisticTransaction] = useOptimistic(
    savedTransactions,
    transactionsReducer,
  );
  const budget = undoable?.removal
    ? budgetReducer(optimisticBudget, undoable.removal.action)
    : optimisticBudget;
  const summary = summarizeBudget(budget);
  const mathStarts = {
    paycheck: budget.monthlyIncome,
    bank: budget.bankBalance,
    horizon: summary.horizonView,
  };
  const startAmount = (start: ScratchStart) =>
    start.from === "other" ? start.amount : mathStarts[start.from];

  const save = async (action: () => Promise<ActionResult>) => {
    try {
      const result = await action();
      if (result.error) {
        setError(result.error);
      }
    } catch (cause) {
      unstable_rethrow(cause);
      setError(
        navigator.onLine ? "That didn't save. Try again." : "You're offline, so that didn't save.",
      );
    }
  };

  const run = (action: OptimisticBudgetAction, request: () => Promise<ActionResult>) => {
    setError(undefined);
    if (preview) {
      preview.onBudgetAction(action);
      return;
    }
    startTransition(async () => {
      applyOptimistic(action);
      await save(request);
    });
  };

  const runTransaction = (
    action: OptimisticTransactionAction,
    request: () => Promise<ActionResult>,
  ) => {
    setError(undefined);
    if (preview) {
      preview.onTransactionAction(action);
      return;
    }
    startTransition(async () => {
      applyOptimisticTransaction(action);
      await save(request);
    });
  };

  /** Replaces what can be undone, which settles the deletion that was waiting, if any. */
  const offerUndo = (next: Undoable | null) => {
    if (undoable?.removal) {
      run(undoable.removal.action, undoable.removal.save);
    }
    setUndoable(next);
  };

  const settle = useEffectEvent(() => offerUndo(null));
  useEffect(() => {
    if (!undoable) {
      return;
    }
    // Leaving the app may be the last chance to save.
    const handleHide = () => document.visibilityState === "hidden" && settle();
    const timer = window.setTimeout(() => settle(), UNDO_MS);
    document.addEventListener("visibilitychange", handleHide);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", handleHide);
    };
  }, [undoable]);

  const open = (next: SheetState) => {
    setSheet(next);
    setSheetKey((key) => key + 1);
    setSheetOpen(true);
  };
  const close = () => setSheetOpen(false);

  const showPage = (next: DashboardPage) => {
    setPage(next);
    window.scrollTo(0, 0);
  };

  const logSpending = (input: SpendingInput) => {
    run({ type: "logSpending", input }, () => logSpendingAction(input));
    offerUndo({
      label: `Added ${formatCurrency(input.amount)}`,
      undo: () => run({ type: "undoSpending", input }, () => undoSpendingAction(input)),
    });
  };

  const removeCard = (card: CreditCard) => {
    const bills = budget.bills.filter(
      (bill) => bill.type === "digital" && bill.cardId === card.id,
    ).length;
    offerUndo({
      label:
        bills === 0
          ? `Deleted ${card.name}`
          : `Deleted ${card.name} and its ${bills === 1 ? "bill" : `${bills} bills`}`,
      removal: {
        action: { type: "removeCreditCard", id: card.id },
        save: () => removeCreditCardAction(card.id),
      },
    });
  };

  const removeBudget = ({ id, name }: MonthlyExpense) =>
    offerUndo({
      label: `Deleted ${name}`,
      removal: {
        action: { type: "removeMonthlyExpense", id },
        save: () => removeMonthlyExpenseAction(id),
      },
    });

  const removeBill = ({ id, name }: Bill) =>
    offerUndo({
      label: `Deleted ${name}`,
      removal: { action: { type: "removeBill", id }, save: () => removeBillAction(id) },
    });

  const togglePaid = ({ id, paid }: Bill) =>
    run({ type: "setBillPaid", id, paid: !paid }, () => setBillPaidAction({ id, paid: !paid }));

  const toggleIncome = () => {
    const received = !budget.incomeReceived;
    run({ type: "setIncomeReceived", received }, () => setIncomeReceivedAction({ received }));
  };

  const saveBill = (bill: Bill | null, input: BillInput) => {
    if (bill) {
      const update = { ...input, id: bill.id };
      run({ type: "updateBill", input: update }, () => updateBillAction(update));
    } else {
      run({ type: "addBill", id: crypto.randomUUID(), input }, () => addBillAction(input));
    }
  };

  const newMonth = today && today.month > savedBudget.month ? today.month : null;
  const startMonth = (month: string) => {
    run({ type: "startMonth", month }, () => startMonthAction({ month }));
    showPage("overview");
  };

  const openBank = () => open({ name: "bank" });
  const openIncome = () => open({ name: "income" });
  const horizon = horizonTheme(budget, summary);
  const pageTheme: Record<DashboardPage, SectionTheme> = {
    overview: horizon,
    flow: "theme-flow",
    bills: "theme-bills",
    activity: "theme-activity",
  };
  const theme = newMonth ? horizon : pageTheme[page];
  const corner = <SettingsButton profile={profile} asAvatar />;

  const renderSheet = () => {
    const shared = { open: sheetOpen, onClose: close, theme };

    switch (sheet?.name) {
      case "bank":
        return (
          <AmountSheet
            {...shared}
            title="Bank"
            value={budget.bankBalance}
            onSave={(bankBalance) =>
              run({ type: "setBankBalance", bankBalance }, () =>
                setBankBalanceAction({ bankBalance }),
              )
            }
          />
        );
      case "income":
        return (
          <AmountSheet
            {...shared}
            title="Paycheck"
            value={budget.monthlyIncome}
            onSave={(monthlyIncome) =>
              run({ type: "setMonthlyIncome", monthlyIncome }, () =>
                setMonthlyIncomeAction({ monthlyIncome }),
              )
            }
          />
        );
      case "spend":
        return (
          <SpendSheet
            {...shared}
            expenses={budget.monthlyExpenses}
            cards={budget.creditCards}
            initial={sheet}
            onLog={logSpending}
          />
        );
      case "card": {
        const { card } = sheet;
        return (
          <CardSheet
            {...shared}
            card={card}
            bankBalance={budget.bankBalance}
            onSave={(input) => {
              if (card) {
                const update = { ...input, id: card.id };
                run({ type: "updateCreditCard", input: update }, () =>
                  updateCreditCardAction(update),
                );
              } else {
                run({ type: "addCreditCard", id: crypto.randomUUID(), input }, () =>
                  addCreditCardAction(input),
                );
              }
            }}
            onPay={(input) =>
              run({ type: "payCreditCard", input }, () => payCreditCardAction(input))
            }
            onRemove={removeCard}
          />
        );
      }
      case "bill":
        return (
          <BillSheet
            {...shared}
            bill={sheet.bill}
            suggestedName={sheet.suggestedName}
            cards={budget.creditCards}
            onSave={(input) => saveBill(sheet.bill, input)}
            onRemove={removeBill}
          />
        );
      case "budget": {
        const { expense } = sheet;
        return (
          <BudgetSheet
            {...shared}
            expense={expense}
            draft={sheet.draft}
            onSave={(input) => {
              if (expense) {
                const update = { ...input, id: expense.id };
                run({ type: "updateMonthlyExpense", input: update }, () =>
                  updateMonthlyExpenseAction(update),
                );
              } else {
                run({ type: "addMonthlyExpense", id: crypto.randomUUID(), input }, () =>
                  addMonthlyExpenseAction(input),
                );
              }
            }}
            onRemove={removeBudget}
          />
        );
      }
      case "activity":
        return (
          <ActivitySheet
            {...shared}
            transaction={sheet.transaction}
            onRemove={(id) =>
              runTransaction({ type: "removeTransaction", id }, () => removeTransactionAction(id))
            }
          />
        );
      case "mathStart":
        return (
          <ScratchStartSheet
            {...shared}
            start={math.start}
            amounts={mathStarts}
            onPick={(start) => setMath({ ...math, start })}
          />
        );
      case "mathNumber":
        return (
          <ScratchNumberSheet
            {...shared}
            line={sheet.line}
            onSave={(line) => setMath(putLine(math, line))}
            onRemove={(id) => setMath(dropLine(math, id))}
          />
        );
      case "clearActivity":
        return (
          <ClearActivitySheet
            {...shared}
            count={transactions.length}
            onClear={() => runTransaction({ type: "clearTransactions" }, clearTransactionsAction)}
          />
        );
    }
  };

  const screens: Record<DashboardPage, () => ReactNode> = {
    overview: () => (
      <OverviewScreen
        budget={budget}
        summary={summary}
        corner={corner}
        onEditBank={openBank}
        onEditIncome={openIncome}
        onOpenCard={(card) => open({ name: "card", card })}
        onAddBill={() => open({ name: "bill", bill: null })}
      />
    ),
    flow: () => (
      <FlowScreen
        budget={budget}
        summary={summary}
        corner={corner}
        onEditIncome={openIncome}
        onToggleIncome={toggleIncome}
        onOpenBudget={(expense, draft) => open({ name: "budget", expense, draft })}
        onShowBills={() => showPage("bills")}
      />
    ),
    bills: () => (
      <BillsScreen
        budget={budget}
        summary={summary}
        today={today?.day ?? null}
        corner={corner}
        onOpenBill={(bill, suggestedName) => open({ name: "bill", bill, suggestedName })}
        onTogglePaid={togglePaid}
      />
    ),
    activity: () => (
      <ActivityScreen
        transactions={transactions}
        monthlyExpenses={budget.monthlyExpenses}
        corner={corner}
        onOpen={(transaction) => open({ name: "activity", transaction })}
        onClear={() => open({ name: "clearActivity" })}
        calculating={calculating}
        onCalculate={setCalculating}
        math={math}
        onChangeMath={setMath}
        onOpenLine={(line) => open({ name: "mathNumber", line })}
      />
    ),
  };

  return (
    <>
      <ThemeColor theme={theme} />

      {/* Below `lg`: one screen at a time. */}
      <div className="lg:hidden">
        {newMonth ? (
          <NewMonthScreen
            budget={budget}
            month={newMonth}
            onEditBank={openBank}
            onEditIncome={openIncome}
            onStart={() => startMonth(newMonth)}
          />
        ) : (
          <>
            <div key={page}>{screens[page]()}</div>
            {page === "activity" && calculating ? (
              <ScratchDock
                math={math}
                start={startAmount(math.start)}
                onChange={setMath}
                onEditStart={() => open({ name: "mathStart" })}
                onAddNumber={() => open({ name: "mathNumber", line: null })}
              />
            ) : (
              <MobileDashboardNav
                active={page}
                onChange={showPage}
                onSpend={() => open({ name: "spend" })}
              />
            )}
          </>
        )}
      </div>

      {/* `lg` and up: everything on one page. */}
      <div className="hidden lg:block">
        {desktopHeader}
        <div className="mx-auto max-w-7xl space-y-6 px-8 pb-16">
          {newMonth && (
            <div className="surface flex items-center justify-between gap-6 px-8 py-5">
              <p className="font-display text-3xl">{monthName(newMonth)}</p>
              <PrimaryButton
                type="button"
                onClick={() => startMonth(newMonth)}
                className="h-11 w-auto px-6 text-[15px]"
              >
                Start {monthName(newMonth)}
              </PrimaryButton>
            </div>
          )}
          <Reveal delay={80}>
            <HorizonView summary={summary} />
          </Reveal>

          <div className="grid grid-cols-2 items-stretch gap-6">
            <Reveal delay={180} className="h-full">
              <CurrentStateCard
                bankBalance={budget.bankBalance}
                creditCards={budget.creditCards}
                summary={summary}
                onEditBankBalance={openBank}
                onAddCreditCard={() => open({ name: "card", card: null })}
                onEditCreditCard={(card) => open({ name: "card", card })}
                onAddCharge={(card) => open({ name: "spend", cardId: card.id })}
                onRemoveCreditCard={removeCard}
              />
            </Reveal>
            <Reveal delay={260} className="h-full">
              <ExpensesCard
                monthlyIncome={budget.monthlyIncome}
                incomeReceived={budget.incomeReceived}
                monthlyExpenses={budget.monthlyExpenses}
                summary={summary}
                onEditIncome={openIncome}
                onToggleIncome={toggleIncome}
                onAddExpense={() => open({ name: "budget", expense: null })}
                onEditExpense={(expense) => open({ name: "budget", expense })}
                onAddContribution={(expense) => open({ name: "spend", expenseId: expense.id })}
                onRemoveExpense={removeBudget}
              />
            </Reveal>
          </div>

          <Reveal delay={340}>
            <MonthlyBillsCard
              summary={summary}
              creditCards={budget.creditCards}
              onAddBill={() => open({ name: "bill", bill: null })}
              onEditBill={(bill) => open({ name: "bill", bill })}
              onRemoveBill={removeBill}
              onTogglePaid={togglePaid}
            />
          </Reveal>
          <Reveal delay={420}>
            <TransactionsCard
              transactions={transactions}
              onRemove={(id) =>
                runTransaction({ type: "removeTransaction", id }, () => removeTransactionAction(id))
              }
              onClear={() => runTransaction({ type: "clearTransactions" }, clearTransactionsAction)}
            />
          </Reveal>
        </div>
      </div>

      {error ? (
        <Toast label={error} tone="alert" action="OK" onAction={() => setError(undefined)} />
      ) : (
        undoable && (
          <Toast
            label={undoable.label}
            action="Undo"
            onAction={() => {
              undoable.undo?.();
              setUndoable(null);
            }}
          />
        )
      )}

      {sheet && <div key={sheetKey}>{renderSheet()}</div>}
    </>
  );
}
