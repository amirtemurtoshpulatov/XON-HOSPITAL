import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_prices_category" AS ENUM('ultrasound', 'ecg', 'neurology', 'procedures', 'cardiology', 'gastroenterology', 'gynecology', 'pediatrics', 'ent', 'allergy', 'laboratory', 'other');
  CREATE TABLE "prices_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"doctors_id" integer
  );
  
  ALTER TABLE "prices" ADD COLUMN "category" "enum_prices_category" DEFAULT 'other';
  ALTER TABLE "prices" ADD COLUMN "max_price" numeric;
  ALTER TABLE "prices" ADD COLUMN "import_key" varchar;
  ALTER TABLE "prices" ADD COLUMN "source_note" varchar;
  ALTER TABLE "prices_locales" ADD COLUMN "subgroup" varchar;
  ALTER TABLE "prices_rels" ADD CONSTRAINT "prices_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."prices"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "prices_rels" ADD CONSTRAINT "prices_rels_doctors_fk" FOREIGN KEY ("doctors_id") REFERENCES "public"."doctors"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "prices_rels_order_idx" ON "prices_rels" USING btree ("order");
  CREATE INDEX "prices_rels_parent_idx" ON "prices_rels" USING btree ("parent_id");
  CREATE INDEX "prices_rels_path_idx" ON "prices_rels" USING btree ("path");
  CREATE INDEX "prices_rels_doctors_id_idx" ON "prices_rels" USING btree ("doctors_id");
  CREATE UNIQUE INDEX "prices_import_key_idx" ON "prices" USING btree ("import_key");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "prices_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "prices_rels" CASCADE;
  DROP INDEX "prices_import_key_idx";
  ALTER TABLE "prices" DROP COLUMN "category";
  ALTER TABLE "prices" DROP COLUMN "max_price";
  ALTER TABLE "prices" DROP COLUMN "import_key";
  ALTER TABLE "prices" DROP COLUMN "source_note";
  ALTER TABLE "prices_locales" DROP COLUMN "subgroup";
  DROP TYPE "public"."enum_prices_category";`)
}
