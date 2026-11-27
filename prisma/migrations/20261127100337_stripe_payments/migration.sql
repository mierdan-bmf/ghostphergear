-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Order" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "number" TEXT NOT NULL,
    "accessToken" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "userId" TEXT,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING_PAYMENT',
    "paymentStatus" TEXT NOT NULL DEFAULT 'UNPAID',
    "paymentProvider" TEXT NOT NULL DEFAULT 'stripe',
    "paymentSessionId" TEXT,
    "subtotalSen" INTEGER NOT NULL,
    "discountSen" INTEGER NOT NULL DEFAULT 0,
    "shippingSen" INTEGER NOT NULL,
    "taxSen" INTEGER NOT NULL DEFAULT 0,
    "totalSen" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'MYR',
    "displayCurrency" TEXT NOT NULL DEFAULT 'MYR',
    "displayRate" REAL NOT NULL DEFAULT 1,
    "discountCode" TEXT,
    "shipName" TEXT NOT NULL,
    "shipPhone" TEXT NOT NULL,
    "shipLine1" TEXT NOT NULL,
    "shipLine2" TEXT,
    "shipCity" TEXT NOT NULL,
    "shipState" TEXT,
    "shipPostcode" TEXT NOT NULL,
    "shipCountry" TEXT NOT NULL,
    "billingSame" BOOLEAN NOT NULL DEFAULT true,
    "billName" TEXT,
    "billLine1" TEXT,
    "billLine2" TEXT,
    "billCity" TEXT,
    "billState" TEXT,
    "billPostcode" TEXT,
    "billCountry" TEXT,
    "shippingZone" TEXT NOT NULL,
    "shippingMethod" TEXT NOT NULL,
    "shippingEta" TEXT NOT NULL,
    "dutiesMayApply" BOOLEAN NOT NULL DEFAULT false,
    "trackingCarrier" TEXT,
    "trackingNumber" TEXT,
    "trackingUrl" TEXT,
    "customerNote" TEXT,
    "adminNote" TEXT,
    "stockReleased" BOOLEAN NOT NULL DEFAULT false,
    "expiresAt" DATETIME,
    "paidAt" DATETIME,
    "shippedAt" DATETIME,
    "deliveredAt" DATETIME,
    "cancelledAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Order_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Order" ("accessToken", "adminNote", "billCity", "billCountry", "billLine1", "billLine2", "billName", "billPostcode", "billState", "billingSame", "cancelledAt", "createdAt", "currency", "customerNote", "deliveredAt", "discountCode", "discountSen", "displayCurrency", "displayRate", "dutiesMayApply", "email", "expiresAt", "id", "idempotencyKey", "number", "paidAt", "paymentProvider", "paymentStatus", "phone", "shipCity", "shipCountry", "shipLine1", "shipLine2", "shipName", "shipPhone", "shipPostcode", "shipState", "shippedAt", "shippingEta", "shippingMethod", "shippingSen", "shippingZone", "status", "stockReleased", "subtotalSen", "taxSen", "totalSen", "trackingCarrier", "trackingNumber", "trackingUrl", "updatedAt", "userId") SELECT "accessToken", "adminNote", "billCity", "billCountry", "billLine1", "billLine2", "billName", "billPostcode", "billState", "billingSame", "cancelledAt", "createdAt", "currency", "customerNote", "deliveredAt", "discountCode", "discountSen", "displayCurrency", "displayRate", "dutiesMayApply", "email", "expiresAt", "id", "idempotencyKey", "number", "paidAt", "paymentProvider", "paymentStatus", "phone", "shipCity", "shipCountry", "shipLine1", "shipLine2", "shipName", "shipPhone", "shipPostcode", "shipState", "shippedAt", "shippingEta", "shippingMethod", "shippingSen", "shippingZone", "status", "stockReleased", "subtotalSen", "taxSen", "totalSen", "trackingCarrier", "trackingNumber", "trackingUrl", "updatedAt", "userId" FROM "Order";
DROP TABLE "Order";
ALTER TABLE "new_Order" RENAME TO "Order";
CREATE UNIQUE INDEX "Order_number_key" ON "Order"("number");
CREATE UNIQUE INDEX "Order_idempotencyKey_key" ON "Order"("idempotencyKey");
CREATE INDEX "Order_userId_idx" ON "Order"("userId");
CREATE INDEX "Order_status_idx" ON "Order"("status");
CREATE INDEX "Order_shipCountry_idx" ON "Order"("shipCountry");
CREATE INDEX "Order_createdAt_idx" ON "Order"("createdAt");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
