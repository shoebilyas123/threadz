-- CreateEnum
CREATE TYPE "OtpPurpose" AS ENUM ('LOGIN', 'CONTACT');

-- CreateEnum
CREATE TYPE "ContactCategory" AS ENUM ('BUG', 'BILLING', 'FEEDBACK', 'OTHER');

-- DropIndex
DROP INDEX "OtpCode_email_createdAt_idx";

-- AlterTable
ALTER TABLE "OtpCode" ADD COLUMN     "purpose" "OtpPurpose" NOT NULL DEFAULT 'LOGIN';

-- CreateTable
CREATE TABLE "ContactMessage" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "category" "ContactCategory" NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContactMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ContactMessage_email_createdAt_idx" ON "ContactMessage"("email", "createdAt");

-- CreateIndex
CREATE INDEX "OtpCode_email_purpose_createdAt_idx" ON "OtpCode"("email", "purpose", "createdAt");
