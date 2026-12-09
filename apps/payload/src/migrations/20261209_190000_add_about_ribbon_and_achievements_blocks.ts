import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/* Ручная миграция (migrate:create зависает на интерактивных вопросах drizzle —
   см. 20261021_130800): новые блоки страниц «about-ribbon» («О нас — лента»)
   и «achievements» («Достижения (цифры)») в blocks-поле pages. У каждого —
   таблица блока и таблица массива items, в двух копиях: опубликованная
   (pages_blocks_*) и версий (_pages_v_blocks_*).
   Схема сверена с dev-базой, собранной drizzle push.
   Вся up-миграция — один блок sql: scripts/build-migration-delta.mjs берёт из
   файла только первый шаблонный литерал. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE TYPE "public"."enum_pages_blocks_about_ribbon_cta_icon" AS ENUM('arrow-up-right', 'arrow-right', 'none');
  CREATE TYPE "public"."enum_pages_blocks_about_ribbon_cta_variant" AS ENUM('accent', 'dark', 'outline');
  CREATE TYPE "public"."enum__pages_v_blocks_about_ribbon_cta_icon" AS ENUM('arrow-up-right', 'arrow-right', 'none');
  CREATE TYPE "public"."enum__pages_v_blocks_about_ribbon_cta_variant" AS ENUM('accent', 'dark', 'outline');

  CREATE TABLE "pages_blocks_about_ribbon" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "_path" text NOT NULL,
    "id" varchar NOT NULL CONSTRAINT "pages_blocks_about_ribbon_pkey" PRIMARY KEY,
    "title" varchar DEFAULT 'О нас',
    "description" varchar DEFAULT 'Сначала слушаем — потом рисуем. Изучаем сценарии дня, соединяем эстетику с функциональностью и доводим каждый интерьер до последнего выключателя.',
    "cta_enabled" boolean DEFAULT true,
    "cta_label" varchar DEFAULT 'Больше о студии',
    "cta_href" varchar DEFAULT '/about',
    "cta_new_tab" boolean DEFAULT false,
    "cta_icon" "public"."enum_pages_blocks_about_ribbon_cta_icon" DEFAULT 'arrow-up-right',
    "cta_variant" "public"."enum_pages_blocks_about_ribbon_cta_variant" DEFAULT 'accent',
    "limit" numeric DEFAULT 8,
    "block_name" varchar
  );
  CREATE TABLE "pages_blocks_about_ribbon_items" (
    "_order" integer NOT NULL,
    "_parent_id" varchar NOT NULL,
    "id" varchar NOT NULL CONSTRAINT "pages_blocks_about_ribbon_items_pkey" PRIMARY KEY,
    "image_id" integer,
    "alt" varchar
  );
  CREATE TABLE "pages_blocks_achievements" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "_path" text NOT NULL,
    "id" varchar NOT NULL CONSTRAINT "pages_blocks_achievements_pkey" PRIMARY KEY,
    "block_name" varchar
  );
  CREATE TABLE "pages_blocks_achievements_items" (
    "_order" integer NOT NULL,
    "_parent_id" varchar NOT NULL,
    "id" varchar NOT NULL CONSTRAINT "pages_blocks_achievements_items_pkey" PRIMARY KEY,
    "value" numeric,
    "prefix" varchar,
    "suffix" varchar,
    "unit" varchar,
    "label" varchar
  );

  CREATE INDEX "pages_blocks_about_ribbon_order_idx" ON "pages_blocks_about_ribbon" USING btree ("_order");
  CREATE INDEX "pages_blocks_about_ribbon_parent_id_idx" ON "pages_blocks_about_ribbon" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_about_ribbon_path_idx" ON "pages_blocks_about_ribbon" USING btree ("_path");
  CREATE INDEX "pages_blocks_about_ribbon_items_order_idx" ON "pages_blocks_about_ribbon_items" USING btree ("_order");
  CREATE INDEX "pages_blocks_about_ribbon_items_parent_id_idx" ON "pages_blocks_about_ribbon_items" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_about_ribbon_items_image_idx" ON "pages_blocks_about_ribbon_items" USING btree ("image_id");
  CREATE INDEX "pages_blocks_achievements_order_idx" ON "pages_blocks_achievements" USING btree ("_order");
  CREATE INDEX "pages_blocks_achievements_parent_id_idx" ON "pages_blocks_achievements" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_achievements_path_idx" ON "pages_blocks_achievements" USING btree ("_path");
  CREATE INDEX "pages_blocks_achievements_items_order_idx" ON "pages_blocks_achievements_items" USING btree ("_order");
  CREATE INDEX "pages_blocks_achievements_items_parent_id_idx" ON "pages_blocks_achievements_items" USING btree ("_parent_id");

  ALTER TABLE "pages_blocks_about_ribbon" ADD CONSTRAINT "pages_blocks_about_ribbon_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_about_ribbon_items" ADD CONSTRAINT "pages_blocks_about_ribbon_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_about_ribbon"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_about_ribbon_items" ADD CONSTRAINT "pages_blocks_about_ribbon_items_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_achievements" ADD CONSTRAINT "pages_blocks_achievements_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_achievements_items" ADD CONSTRAINT "pages_blocks_achievements_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_achievements"("id") ON DELETE cascade ON UPDATE no action;

  CREATE TABLE "_pages_v_blocks_about_ribbon" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "_path" text NOT NULL,
    "id" serial CONSTRAINT "_pages_v_blocks_about_ribbon_pkey" PRIMARY KEY,
    "title" varchar DEFAULT 'О нас',
    "description" varchar DEFAULT 'Сначала слушаем — потом рисуем. Изучаем сценарии дня, соединяем эстетику с функциональностью и доводим каждый интерьер до последнего выключателя.',
    "cta_enabled" boolean DEFAULT true,
    "cta_label" varchar DEFAULT 'Больше о студии',
    "cta_href" varchar DEFAULT '/about',
    "cta_new_tab" boolean DEFAULT false,
    "cta_icon" "public"."enum__pages_v_blocks_about_ribbon_cta_icon" DEFAULT 'arrow-up-right',
    "cta_variant" "public"."enum__pages_v_blocks_about_ribbon_cta_variant" DEFAULT 'accent',
    "limit" numeric DEFAULT 8,
    "_uuid" varchar,
    "block_name" varchar
  );
  CREATE TABLE "_pages_v_blocks_about_ribbon_items" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial CONSTRAINT "_pages_v_blocks_about_ribbon_items_pkey" PRIMARY KEY,
    "image_id" integer,
    "alt" varchar,
    "_uuid" varchar
  );
  CREATE TABLE "_pages_v_blocks_achievements" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "_path" text NOT NULL,
    "id" serial CONSTRAINT "_pages_v_blocks_achievements_pkey" PRIMARY KEY,
    "_uuid" varchar,
    "block_name" varchar
  );
  CREATE TABLE "_pages_v_blocks_achievements_items" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial CONSTRAINT "_pages_v_blocks_achievements_items_pkey" PRIMARY KEY,
    "value" numeric,
    "prefix" varchar,
    "suffix" varchar,
    "unit" varchar,
    "label" varchar,
    "_uuid" varchar
  );

  CREATE INDEX "_pages_v_blocks_about_ribbon_order_idx" ON "_pages_v_blocks_about_ribbon" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_about_ribbon_parent_id_idx" ON "_pages_v_blocks_about_ribbon" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_about_ribbon_path_idx" ON "_pages_v_blocks_about_ribbon" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_about_ribbon_items_order_idx" ON "_pages_v_blocks_about_ribbon_items" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_about_ribbon_items_parent_id_idx" ON "_pages_v_blocks_about_ribbon_items" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_about_ribbon_items_image_idx" ON "_pages_v_blocks_about_ribbon_items" USING btree ("image_id");
  CREATE INDEX "_pages_v_blocks_achievements_order_idx" ON "_pages_v_blocks_achievements" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_achievements_parent_id_idx" ON "_pages_v_blocks_achievements" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_achievements_path_idx" ON "_pages_v_blocks_achievements" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_achievements_items_order_idx" ON "_pages_v_blocks_achievements_items" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_achievements_items_parent_id_idx" ON "_pages_v_blocks_achievements_items" USING btree ("_parent_id");

  ALTER TABLE "_pages_v_blocks_about_ribbon" ADD CONSTRAINT "_pages_v_blocks_about_ribbon_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_about_ribbon_items" ADD CONSTRAINT "_pages_v_blocks_about_ribbon_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_about_ribbon"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_about_ribbon_items" ADD CONSTRAINT "_pages_v_blocks_about_ribbon_items_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_achievements" ADD CONSTRAINT "_pages_v_blocks_achievements_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_achievements_items" ADD CONSTRAINT "_pages_v_blocks_achievements_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_achievements"("id") ON DELETE cascade ON UPDATE no action;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DROP TABLE IF EXISTS "_pages_v_blocks_achievements_items";
  DROP TABLE IF EXISTS "_pages_v_blocks_achievements";
  DROP TABLE IF EXISTS "_pages_v_blocks_about_ribbon_items";
  DROP TABLE IF EXISTS "_pages_v_blocks_about_ribbon";
  DROP TABLE IF EXISTS "pages_blocks_achievements_items";
  DROP TABLE IF EXISTS "pages_blocks_achievements";
  DROP TABLE IF EXISTS "pages_blocks_about_ribbon_items";
  DROP TABLE IF EXISTS "pages_blocks_about_ribbon";

  DROP TYPE IF EXISTS "public"."enum__pages_v_blocks_about_ribbon_cta_variant";
  DROP TYPE IF EXISTS "public"."enum__pages_v_blocks_about_ribbon_cta_icon";
  DROP TYPE IF EXISTS "public"."enum_pages_blocks_about_ribbon_cta_variant";
  DROP TYPE IF EXISTS "public"."enum_pages_blocks_about_ribbon_cta_icon";`)
}
