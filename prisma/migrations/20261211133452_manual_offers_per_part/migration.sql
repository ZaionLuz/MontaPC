-- AlterTable
ALTER TABLE "ManualOffer" ADD COLUMN     "active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "city" TEXT,
ALTER COLUMN "buildId" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "ManualOffer_partId_active_idx" ON "ManualOffer"("partId", "active");
