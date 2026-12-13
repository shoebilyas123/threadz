-- Remap before the enum loses the value, or the type change fails on existing rows.
UPDATE "ContactMessage" SET "category" = 'OTHER' WHERE "category" = 'BILLING';

-- AlterEnum
BEGIN;
CREATE TYPE "ContactCategory_new" AS ENUM ('BUG', 'FEEDBACK', 'OTHER');
ALTER TABLE "ContactMessage" ALTER COLUMN "category" TYPE "ContactCategory_new" USING ("category"::text::"ContactCategory_new");
ALTER TYPE "ContactCategory" RENAME TO "ContactCategory_old";
ALTER TYPE "ContactCategory_new" RENAME TO "ContactCategory";
DROP TYPE "ContactCategory_old";
COMMIT;

-- AlterTable
ALTER TABLE "Review" DROP COLUMN "units";

-- DropTable
DROP TABLE "Payment";

-- DropTable
DROP TABLE "Subscription";

-- DropTable
DROP TABLE "UsageEvent";

-- DropTable
DROP TABLE "WaitlistSignup";

-- DropEnum
DROP TYPE "Currency";

-- DropEnum
DROP TYPE "PaymentStatus";

-- DropEnum
DROP TYPE "SubscriptionInterval";

-- DropEnum
DROP TYPE "SubscriptionStatus";
