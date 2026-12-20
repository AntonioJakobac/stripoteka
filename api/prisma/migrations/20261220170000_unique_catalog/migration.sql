-- DropIndex
DROP INDEX "Edition_seriesId_idx";

-- CreateIndex
CREATE UNIQUE INDEX "Edition_seriesId_number_key" ON "Edition"("seriesId", "number");

-- Written by hand, because Prisma cannot describe an index on lower().
CREATE UNIQUE INDEX "Publisher_name_unique" ON "Publisher"(lower("name"));
CREATE UNIQUE INDEX "Author_name_unique" ON "Author"(lower("name"));
CREATE UNIQUE INDEX "Series_publisherId_name_unique" ON "Series"("publisherId", lower("name"));
CREATE UNIQUE INDEX "Edition_seriesId_title_unique" ON "Edition"("seriesId", lower("title")) WHERE "number" IS NULL;
