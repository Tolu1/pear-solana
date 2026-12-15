ALTER TABLE "quotes" ALTER COLUMN "token_id" SET DATA TYPE varchar(64);--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "price_impact" numeric(10, 8);