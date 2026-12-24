-- AlterTable
ALTER TABLE "Rating" ADD COLUMN "reviewedAt" TIMESTAMP(3);

-- The best guess for reviews from before this column
UPDATE "Rating" SET "reviewedAt" = "updatedAt" WHERE "review" IS NOT NULL;

-- Prisma cannot describe a check
ALTER TABLE "Rating" ADD CONSTRAINT "Rating_value_check" CHECK ("value" BETWEEN 1 AND 5);
