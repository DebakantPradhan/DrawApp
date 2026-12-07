-- 1. add nullable so the 77 existing rows are legal
ALTER TABLE "Shape" ADD COLUMN "shapeId" TEXT;

-- 2. backfill from the JSON blob (->> extracts a field as text)
UPDATE "Shape" SET "shapeId" = data->>'id';

-- 3. every row has a value now, so enforce it
ALTER TABLE "Shape" ALTER COLUMN "shapeId" SET NOT NULL;

-- 4. one shape per room
CREATE UNIQUE INDEX "Shape_roomId_shapeId_key" ON "Shape"("roomId", "shapeId");

-- 5. match @@index([roomId, createdAt]) from the schema
CREATE INDEX "Shape_roomId_createdAt_idx" ON "Shape"("roomId", "createdAt");
