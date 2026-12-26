-- Lets a budget such as a savings goal show only its amount, not how much of it is spent.

-- AlterTable
ALTER TABLE "MonthlyExpense" ADD COLUMN "trackSpending" BOOLEAN NOT NULL DEFAULT true;
