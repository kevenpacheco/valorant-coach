CREATE TABLE "matches" (
	"user_id" uuid NOT NULL,
	"riot_match_id" text NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"raw" jsonb NOT NULL,
	"summary" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "matches_user_id_riot_match_id_pk" PRIMARY KEY("user_id","riot_match_id")
);
--> statement-breakpoint
ALTER TABLE "riot_accounts" ADD COLUMN "matches_synced_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "matches_user_started_idx" ON "matches" USING btree ("user_id","started_at" DESC NULLS LAST);