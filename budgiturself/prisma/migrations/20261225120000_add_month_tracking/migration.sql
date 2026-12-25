-- Tracks what has already happened this month, so Horizon can stop counting
-- money that has moved: paid bills, received income, and which month the
-- budgets' `spent` figures belong to.

-- AlterEnum
ALTER TYPE "TransactionKind" ADD VALUE 'BANK_SPEND';
ALTER TYPE "TransactionKind" ADD VALUE 'BILL_PAID';
ALTER TYPE "TransactionKind" ADD VALUE 'CARD_PAYMENT';
ALTER TYPE "TransactionKind" ADD VALUE 'INCOME_RECEIVED';

-- AlterTable
ALTER TABLE "Bill" ADD COLUMN "paid" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Transaction" ADD COLUMN "detail" TEXT;

-- AlterTable
-- Existing accounts start in the month this runs. New ones are given theirs by
-- the app, so the default is only needed for the backfill.
ALTER TABLE "User" ADD COLUMN "incomeReceived" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "budgetMonth" TEXT NOT NULL DEFAULT to_char(CURRENT_TIMESTAMP, 'YYYY-MM');
ALTER TABLE "User" ALTER COLUMN "budgetMonth" DROP DEFAULT;
