ALTER TABLE "payment_intents" ALTER COLUMN "from_address" SET DATA TYPE varchar(64);--> statement-breakpoint
ALTER TABLE "payment_intents" ALTER COLUMN "tx_hash" SET DATA TYPE varchar(100);--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "settlement_amount" numeric(30, 6);