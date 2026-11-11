-- CreateTable
CREATE TABLE "ScannedBlock" (
    "id" UUID NOT NULL,
    "noteId" UUID NOT NULL,
    "anchorFrom" INTEGER NOT NULL,
    "anchorTo" INTEGER NOT NULL,
    "text" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ScannedBlock_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ScannedBlock_noteId_createdAt_idx" ON "ScannedBlock"("noteId", "createdAt");

-- AddForeignKey
ALTER TABLE "ScannedBlock" ADD CONSTRAINT "ScannedBlock_noteId_fkey" FOREIGN KEY ("noteId") REFERENCES "Note"("id") ON DELETE CASCADE ON UPDATE CASCADE;
