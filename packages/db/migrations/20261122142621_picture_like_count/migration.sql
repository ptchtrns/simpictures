ALTER TABLE "pictures" ADD COLUMN "like_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
-- Repeated likes of a picture by one user, keeping the first, before likes are made unique.
DELETE FROM "picture_likes" AS "later" USING "picture_likes" AS "first" WHERE "later"."user_id" = "first"."user_id" AND "later"."picture_id" = "first"."picture_id" AND "later"."id" > "first"."id";--> statement-breakpoint
ALTER TABLE "picture_likes" ADD CONSTRAINT "uq_picture_like" UNIQUE("user_id","picture_id");--> statement-breakpoint
UPDATE "pictures" SET "like_count" = "counts"."like_count" FROM (SELECT "picture_id", COUNT(*)::int AS "like_count" FROM "picture_likes" GROUP BY "picture_id") AS "counts" WHERE "pictures"."id" = "counts"."picture_id";--> statement-breakpoint
-- Keeps pictures.like_count in step with picture_likes, including likes deleted by cascade.
CREATE FUNCTION "picture_likes_count"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP IN ('DELETE', 'UPDATE') THEN
    UPDATE "pictures" SET "like_count" = "like_count" - 1 WHERE "id" = OLD."picture_id";
  END IF;
  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    UPDATE "pictures" SET "like_count" = "like_count" + 1 WHERE "id" = NEW."picture_id";
  END IF;
  RETURN NULL;
END;
$$;--> statement-breakpoint
CREATE TRIGGER "picture_likes_count" AFTER INSERT OR DELETE OR UPDATE OF "picture_id" ON "picture_likes" FOR EACH ROW EXECUTE FUNCTION "picture_likes_count"();--> statement-breakpoint
CREATE INDEX "pictures_likes_feed_idx" ON "pictures" ("like_count","id") WHERE "status" = 'accepted';
