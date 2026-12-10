import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/* Ручная миграция (migrate:create зависает на интерактивных вопросах drizzle —
   см. 20261021_130800): новый блок страниц «brand-wall» («Бренды — бегущая
   стена») в blocks-поле pages. У блока — таблица блока и таблица массива items,
   в двух копиях: опубликованная (pages_blocks_*) и версий (_pages_v_blocks_*).
   Схема сверена с dev-базой, собранной drizzle push.
   Вся up-миграция — один блок sql: scripts/build-migration-delta.mjs берёт из
   файла только первый шаблонный литерал. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE TABLE "pages_blocks_brand_wall" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "_path" text NOT NULL,
    "id" varchar NOT NULL CONSTRAINT "pages_blocks_brand_wall_pkey" PRIMARY KEY,
    "title" varchar DEFAULT 'Бренды, с которыми мы работаем',
    "rows" numeric DEFAULT 3,
    "block_name" varchar
  );
  CREATE TABLE "pages_blocks_brand_wall_items" (
    "_order" integer NOT NULL,
    "_parent_id" varchar NOT NULL,
    "id" varchar NOT NULL CONSTRAINT "pages_blocks_brand_wall_items_pkey" PRIMARY KEY,
    "image_id" integer,
    "name" varchar
  );
  CREATE TABLE "_pages_v_blocks_brand_wall" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "_path" text NOT NULL,
    "id" serial CONSTRAINT "_pages_v_blocks_brand_wall_pkey" PRIMARY KEY,
    "title" varchar DEFAULT 'Бренды, с которыми мы работаем',
    "rows" numeric DEFAULT 3,
    "_uuid" varchar,
    "block_name" varchar
  );
  CREATE TABLE "_pages_v_blocks_brand_wall_items" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial CONSTRAINT "_pages_v_blocks_brand_wall_items_pkey" PRIMARY KEY,
    "image_id" integer,
    "name" varchar,
    "_uuid" varchar
  );

  CREATE INDEX "pages_blocks_brand_wall_order_idx" ON "pages_blocks_brand_wall" USING btree ("_order");
  CREATE INDEX "pages_blocks_brand_wall_parent_id_idx" ON "pages_blocks_brand_wall" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_brand_wall_path_idx" ON "pages_blocks_brand_wall" USING btree ("_path");
  CREATE INDEX "pages_blocks_brand_wall_items_order_idx" ON "pages_blocks_brand_wall_items" USING btree ("_order");
  CREATE INDEX "pages_blocks_brand_wall_items_parent_id_idx" ON "pages_blocks_brand_wall_items" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_brand_wall_items_image_idx" ON "pages_blocks_brand_wall_items" USING btree ("image_id");
  CREATE INDEX "_pages_v_blocks_brand_wall_order_idx" ON "_pages_v_blocks_brand_wall" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_brand_wall_parent_id_idx" ON "_pages_v_blocks_brand_wall" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_brand_wall_path_idx" ON "_pages_v_blocks_brand_wall" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_brand_wall_items_order_idx" ON "_pages_v_blocks_brand_wall_items" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_brand_wall_items_parent_id_idx" ON "_pages_v_blocks_brand_wall_items" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_brand_wall_items_image_idx" ON "_pages_v_blocks_brand_wall_items" USING btree ("image_id");

  ALTER TABLE "pages_blocks_brand_wall" ADD CONSTRAINT "pages_blocks_brand_wall_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_brand_wall_items" ADD CONSTRAINT "pages_blocks_brand_wall_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "pages_blocks_brand_wall"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_brand_wall_items" ADD CONSTRAINT "pages_blocks_brand_wall_items_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_brand_wall" ADD CONSTRAINT "_pages_v_blocks_brand_wall_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_brand_wall_items" ADD CONSTRAINT "_pages_v_blocks_brand_wall_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "_pages_v_blocks_brand_wall"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_brand_wall_items" ADD CONSTRAINT "_pages_v_blocks_brand_wall_items_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DROP TABLE IF EXISTS "_pages_v_blocks_brand_wall_items";
  DROP TABLE IF EXISTS "_pages_v_blocks_brand_wall";
  DROP TABLE IF EXISTS "pages_blocks_brand_wall_items";
  DROP TABLE IF EXISTS "pages_blocks_brand_wall";`)
}
