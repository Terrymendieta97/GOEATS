-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "couponCode" VARCHAR(40),
ADD COLUMN     "couponDiscount" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "couponId" INTEGER;

-- CreateTable
CREATE TABLE "Coupon" (
    "id" SERIAL NOT NULL,
    "code" VARCHAR(40) NOT NULL,
    "title" VARCHAR(100) NOT NULL,
    "description" VARCHAR(240),
    "ownerType" VARCHAR(20) NOT NULL DEFAULT 'RESTAURANT',
    "restaurantId" INTEGER,
    "applyAllBranches" BOOLEAN NOT NULL DEFAULT false,
    "discountType" VARCHAR(12) NOT NULL DEFAULT 'PERCENT',
    "discountValue" DOUBLE PRECISION NOT NULL,
    "maxDiscount" DOUBLE PRECISION,
    "minOrderAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "isPublic" BOOLEAN NOT NULL DEFAULT true,
    "firstOrderOnly" BOOLEAN NOT NULL DEFAULT false,
    "city" VARCHAR(60),
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "validDays" VARCHAR(20),
    "validFromHour" INTEGER,
    "validToHour" INTEGER,
    "maxUses" INTEGER,
    "maxUsesPerUser" INTEGER NOT NULL DEFAULT 1,
    "usedCount" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "templateKey" VARCHAR(32),
    "createdById" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Coupon_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CouponParticipation" (
    "id" SERIAL NOT NULL,
    "couponId" INTEGER NOT NULL,
    "restaurantId" INTEGER NOT NULL,
    "acceptedById" INTEGER,
    "acceptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CouponParticipation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CouponRedemption" (
    "id" SERIAL NOT NULL,
    "couponId" INTEGER NOT NULL,
    "restaurantId" INTEGER NOT NULL,
    "orderId" INTEGER,
    "saleId" INTEGER,
    "userId" INTEGER,
    "customerKey" VARCHAR(80),
    "discountAmount" DOUBLE PRECISION NOT NULL,
    "orderSubtotal" DOUBLE PRECISION NOT NULL,
    "channel" VARCHAR(12) NOT NULL DEFAULT 'ONLINE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CouponRedemption_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Coupon_code_key" ON "Coupon"("code");

-- CreateIndex
CREATE INDEX "Coupon_ownerType_isActive_idx" ON "Coupon"("ownerType", "isActive");

-- CreateIndex
CREATE INDEX "Coupon_restaurantId_isActive_idx" ON "Coupon"("restaurantId", "isActive");

-- CreateIndex
CREATE INDEX "CouponParticipation_restaurantId_idx" ON "CouponParticipation"("restaurantId");

-- CreateIndex
CREATE UNIQUE INDEX "CouponParticipation_couponId_restaurantId_key" ON "CouponParticipation"("couponId", "restaurantId");

-- CreateIndex
CREATE INDEX "CouponRedemption_couponId_userId_idx" ON "CouponRedemption"("couponId", "userId");

-- CreateIndex
CREATE INDEX "CouponRedemption_couponId_customerKey_idx" ON "CouponRedemption"("couponId", "customerKey");

-- CreateIndex
CREATE INDEX "CouponRedemption_restaurantId_createdAt_idx" ON "CouponRedemption"("restaurantId", "createdAt");

-- AddForeignKey
ALTER TABLE "Coupon" ADD CONSTRAINT "Coupon_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "Restaurant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CouponParticipation" ADD CONSTRAINT "CouponParticipation_couponId_fkey" FOREIGN KEY ("couponId") REFERENCES "Coupon"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CouponParticipation" ADD CONSTRAINT "CouponParticipation_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "Restaurant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CouponRedemption" ADD CONSTRAINT "CouponRedemption_couponId_fkey" FOREIGN KEY ("couponId") REFERENCES "Coupon"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CouponRedemption" ADD CONSTRAINT "CouponRedemption_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "Restaurant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
