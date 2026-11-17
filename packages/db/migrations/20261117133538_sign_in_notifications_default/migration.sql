ALTER TABLE "users" ALTER COLUMN "notification_options" SET DEFAULT '{"replies":"all","comments":"all","comment_likes":"all","picture_likes":"all","picture_highlighted":"all","submission_accepted":"all","submission_rejected":"all","reports":"all","sign_ins":"email"}';--> statement-breakpoint
-- Existing users still on the old default get sign-in e-mails too.
UPDATE "users" SET "notification_options" = "notification_options" || '{"sign_ins":"email"}'::jsonb
WHERE "notification_options" ->> 'sign_ins' = 'none' OR NOT "notification_options" ? 'sign_ins';
