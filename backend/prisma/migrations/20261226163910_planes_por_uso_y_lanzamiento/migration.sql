-- AlterTable
ALTER TABLE `platformsetting` ADD COLUMN `launchPromoEnabled` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `launchPromoFreeMonths` INTEGER NOT NULL DEFAULT 12,
    ADD COLUMN `launchPromoJoinUntil` DATETIME(3) NULL,
    ADD COLUMN `lowQuotaWarningAt` INTEGER NOT NULL DEFAULT 10;

-- AlterTable
ALTER TABLE `restaurant` ADD COLUMN `independentPlan` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `launchPromoApplied` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `planTierId` INTEGER NULL;

-- AlterTable
ALTER TABLE `saasorder` ADD COLUMN `billingCycle` VARCHAR(16) NULL,
    ADD COLUMN `planTierId` INTEGER NULL;

-- CreateTable
CREATE TABLE `RestaurantPlanTier` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(32) NOT NULL,
    `name` VARCHAR(80) NOT NULL,
    `description` VARCHAR(300) NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isFree` BOOLEAN NOT NULL DEFAULT false,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `monthlyPrice` DOUBLE NOT NULL DEFAULT 0,
    `annualPrice` DOUBLE NOT NULL DEFAULT 0,
    `branchMonthlyPrice` DOUBLE NOT NULL DEFAULT 0,
    `branchAnnualPrice` DOUBLE NOT NULL DEFAULT 0,
    `maxOrdersPerMonth` INTEGER NULL,
    `maxInvoicesPerMonth` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `RestaurantPlanTier_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Restaurant` ADD CONSTRAINT `Restaurant_planTierId_fkey` FOREIGN KEY (`planTierId`) REFERENCES `RestaurantPlanTier`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SaaSOrder` ADD CONSTRAINT `SaaSOrder_planTierId_fkey` FOREIGN KEY (`planTierId`) REFERENCES `RestaurantPlanTier`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
