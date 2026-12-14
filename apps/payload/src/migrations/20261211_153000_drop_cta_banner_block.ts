import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/* Ручная миграция (migrate:create зависает на интерактивных вопросах drizzle —
   см. 20261021_130800): из blocks-поля pages удалён блок «CTA-баннер»
   (cta-banner) — блок нигде не использовался: его не создаёт ни один сид.
   Удаляются ровно те объекты, что создала для блока 20260922_101054:
   таблица блока и таблица версий блока (индексы и внешние ключи уходят
   вместе с ними) и два enum-типа вида баннера (variant) в обеих копиях.
   Внимание: CTA-баннеры пропадают со всех страниц — перед миграцией на проде
   сохраните их, если они там заполнены.
   Вся up-миграция — один блок sql: scripts/build-migration-delta.mjs берёт из
   файла только первый шаблонный литерал. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  DROP TABLE IF EXISTS "pages_blocks_cta_banner";
  DROP TABLE IF EXISTS "_pages_v_blocks_cta_banner";
  DROP TYPE IF EXISTS "public"."enum_pages_blocks_cta_banner_variant";
  DROP TYPE IF EXISTS "public"."enum__pages_v_blocks_cta_banner_variant";`)
}

/* Возвращает прежнюю схему (без данных) — как в 20260922_101054 */
export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  CREATE TYPE "public"."enum_pages_blocks_cta_banner_variant" AS ENUM('dark', 'accent');
  CREATE TYPE "public"."enum__pages_v_blocks_cta_banner_variant" AS ENUM('dark', 'accent');

  CREATE TABLE "pages_blocks_cta_banner" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "_path" text NOT NULL,
    "id" varchar NOT NULL CONSTRAINT "pages_blocks_cta_banner_pkey" PRIMARY KEY,
    "title" varchar,
    "description" varchar,
    "primary_cta_label" varchar DEFAULT 'Оставить заявку',
    "primary_cta_href" varchar DEFAULT '/contacts',
    "variant" "enum_pages_blocks_cta_banner_variant" DEFAULT 'dark',
    "block_name" varchar
  );
  CREATE TABLE "_pages_v_blocks_cta_banner" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "_path" text NOT NULL,
    "id" serial CONSTRAINT "_pages_v_blocks_cta_banner_pkey" PRIMARY KEY,
    "title" varchar,
    "description" varchar,
    "primary_cta_label" varchar DEFAULT 'Оставить заявку',
    "primary_cta_href" varchar DEFAULT '/contacts',
    "variant" "enum__pages_v_blocks_cta_banner_variant" DEFAULT 'dark',
    "_uuid" varchar,
    "block_name" varchar
  );

  CREATE INDEX "pages_blocks_cta_banner_order_idx" ON "pages_blocks_cta_banner" USING btree ("_order");
  CREATE INDEX "pages_blocks_cta_banner_parent_id_idx" ON "pages_blocks_cta_banner" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_cta_banner_path_idx" ON "pages_blocks_cta_banner" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_cta_banner_order_idx" ON "_pages_v_blocks_cta_banner" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_cta_banner_parent_id_idx" ON "_pages_v_blocks_cta_banner" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_cta_banner_path_idx" ON "_pages_v_blocks_cta_banner" USING btree ("_path");

  ALTER TABLE "pages_blocks_cta_banner" ADD CONSTRAINT "pages_blocks_cta_banner_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_cta_banner" ADD CONSTRAINT "_pages_v_blocks_cta_banner_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;`)
}
