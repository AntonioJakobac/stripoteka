-- AlterTable
ALTER TABLE "Edition" RENAME COLUMN "coverPath" TO "coverName";
ALTER TABLE "Edition" ADD COLUMN "coverWidth" INTEGER,
ADD COLUMN "coverHeight" INTEGER;

-- CreateIndex
CREATE UNIQUE INDEX "Edition_coverName_key" ON "Edition"("coverName");
