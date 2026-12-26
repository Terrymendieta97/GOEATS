-- AlterTable
ALTER TABLE "Restaurant" ADD COLUMN     "tempTaxEndsAt" TIMESTAMP(3),
ADD COLUMN     "tempTaxRate" DOUBLE PRECISION,
ADD COLUMN     "tempTaxStartsAt" TIMESTAMP(3);
