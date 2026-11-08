-- Strip SUGGESTION from any user's stored review-type selection before the enum is recreated
-- without it - Postgres refuses to drop an enum value still referenced by a row.
UPDATE "User" SET "reviewTypes" = array_remove("reviewTypes", 'SUGGESTION');

-- AlterEnum
BEGIN;
CREATE TYPE "ReviewType_new" AS ENUM ('FACT_CHECK', 'MISLEADING', 'WRONG_ASSUMPTION');
ALTER TABLE "public"."User" ALTER COLUMN "reviewTypes" DROP DEFAULT;
ALTER TABLE "User" ALTER COLUMN "reviewTypes" TYPE "ReviewType_new"[] USING ("reviewTypes"::text::"ReviewType_new"[]);
ALTER TYPE "ReviewType" RENAME TO "ReviewType_old";
ALTER TYPE "ReviewType_new" RENAME TO "ReviewType";
DROP TYPE "public"."ReviewType_old";
ALTER TABLE "User" ALTER COLUMN "reviewTypes" SET DEFAULT ARRAY['FACT_CHECK', 'MISLEADING', 'WRONG_ASSUMPTION']::"ReviewType"[];
COMMIT;
