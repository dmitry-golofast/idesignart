import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/* Ручная миграция (migrate:create зависает на интерактивных вопросах drizzle —
   см. 20261021_130800): в global «settings» появилась группа contactsPage
   («Страница контактов») — шапка страницы /contacts (заголовок, подзаголовок,
   фото) и блок «Вопросы и ответы».
   — четыре колонки contacts_page_* в settings (фото — связь с media);
   — таблица массива settings_contacts_page_faq (у глобалов нет версий,
     поэтому таблица одна).
   Схема сверена с dev-базой, собранной drizzle push.
   Вся up-миграция — один блок sql: scripts/build-migration-delta.mjs берёт из
   файла только первый шаблонный литерал. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "settings" ADD COLUMN "contacts_page_title" varchar;
  ALTER TABLE "settings" ADD COLUMN "contacts_page_subtitle" varchar;
  ALTER TABLE "settings" ADD COLUMN "contacts_page_image_id" integer;
  ALTER TABLE "settings" ADD COLUMN "contacts_page_faq_title" varchar;
  ALTER TABLE "settings" ADD CONSTRAINT "settings_contacts_page_image_id_media_id_fk" FOREIGN KEY ("contacts_page_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "settings_contacts_page_contacts_page_image_idx" ON "settings" USING btree ("contacts_page_image_id");

  CREATE TABLE "settings_contacts_page_faq" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "question" varchar NOT NULL,
    "answer" varchar NOT NULL
  );
  CREATE INDEX "settings_contacts_page_faq_order_idx" ON "settings_contacts_page_faq" USING btree ("_order");
  CREATE INDEX "settings_contacts_page_faq_parent_id_idx" ON "settings_contacts_page_faq" USING btree ("_parent_id");
  ALTER TABLE "settings_contacts_page_faq" ADD CONSTRAINT "settings_contacts_page_faq_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."settings"("id") ON DELETE cascade ON UPDATE no action;`)
}

/* Возвращает прежнюю схему (без данных): колонки группы и таблицу массива
   удаляем — тексты страницы и вопросы в них не сохраняются */
export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DROP TABLE IF EXISTS "settings_contacts_page_faq";
  DROP INDEX IF EXISTS "settings_contacts_page_contacts_page_image_idx";
  ALTER TABLE "settings" DROP CONSTRAINT IF EXISTS "settings_contacts_page_image_id_media_id_fk";
  ALTER TABLE "settings" DROP COLUMN IF EXISTS "contacts_page_faq_title";
  ALTER TABLE "settings" DROP COLUMN IF EXISTS "contacts_page_image_id";
  ALTER TABLE "settings" DROP COLUMN IF EXISTS "contacts_page_subtitle";
  ALTER TABLE "settings" DROP COLUMN IF EXISTS "contacts_page_title";`)
}
