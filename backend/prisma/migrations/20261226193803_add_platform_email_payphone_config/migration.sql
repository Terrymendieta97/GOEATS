-- AlterTable
ALTER TABLE "PlatformSetting" ADD COLUMN     "emailFromAddress" VARCHAR(160),
ADD COLUMN     "emailFromName" VARCHAR(80) NOT NULL DEFAULT 'GoEats',
ADD COLUMN     "emailHost" VARCHAR(160),
ADD COLUMN     "emailPort" INTEGER NOT NULL DEFAULT 465,
ADD COLUMN     "emailProvider" VARCHAR(20) NOT NULL DEFAULT 'SMTP',
ADD COLUMN     "emailSecret" TEXT,
ADD COLUMN     "emailSecure" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "emailUser" VARCHAR(160),
ADD COLUMN     "payphoneEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "payphoneStoreId" VARCHAR(80),
ADD COLUMN     "payphoneToken" TEXT;
