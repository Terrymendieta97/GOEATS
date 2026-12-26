-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "cardFeeAmount" DOUBLE PRECISION NOT NULL DEFAULT 0.0;

-- AlterTable
ALTER TABLE "PaymentIntent" ADD COLUMN     "cardFeeCents" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "orderId" INTEGER;

-- AlterTable
ALTER TABLE "Restaurant" ADD COLUMN     "payphoneCommissionPercent" DOUBLE PRECISION NOT NULL DEFAULT 5.75,
ADD COLUMN     "payphoneEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "payphoneInvoiceFee" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "payphoneStoreId" VARCHAR(80);
