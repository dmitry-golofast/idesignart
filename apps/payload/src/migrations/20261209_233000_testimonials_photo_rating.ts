import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/* Ручная миграция (migrate:create зависает на интерактивных вопросах drizzle —
   см. 20261021_130800): в отзывы (массив items блока страниц «testimonials»)
   добавлены поля photo (загрузка, media) и rating (число, по умолчанию 5) —
   в таблицах массива, опубликованной и версий. Уже сохранённые отзывы
   получают rating = 5. Схема сверена с dev-базой, собранной drizzle push.
   Вся up-миграция — один блок sql: scripts/build-migration-delta.mjs берёт из
   файла только первый шаблонный литерал. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "pages_blocks_testimonials_items" ADD COLUMN "photo_id" integer;
  ALTER TABLE "pages_blocks_testimonials_items" ADD COLUMN "rating" numeric DEFAULT 5;
  ALTER TABLE "_pages_v_blocks_testimonials_items" ADD COLUMN "photo_id" integer;
  ALTER TABLE "_pages_v_blocks_testimonials_items" ADD COLUMN "rating" numeric DEFAULT 5;

  ALTER TABLE "pages_blocks_testimonials_items" ADD CONSTRAINT "pages_blocks_testimonials_items_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_testimonials_items" ADD CONSTRAINT "_pages_v_blocks_testimonials_items_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;

  CREATE INDEX "pages_blocks_testimonials_items_photo_idx" ON "pages_blocks_testimonials_items" USING btree ("photo_id");
  CREATE INDEX "_pages_v_blocks_testimonials_items_photo_idx" ON "_pages_v_blocks_testimonials_items" USING btree ("photo_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "pages_blocks_testimonials_items" DROP CONSTRAINT IF EXISTS "pages_blocks_testimonials_items_photo_id_media_id_fk";
  ALTER TABLE "_pages_v_blocks_testimonials_items" DROP CONSTRAINT IF EXISTS "_pages_v_blocks_testimonials_items_photo_id_media_id_fk";

  DROP INDEX IF EXISTS "pages_blocks_testimonials_items_photo_idx";
  DROP INDEX IF EXISTS "_pages_v_blocks_testimonials_items_photo_idx";

  ALTER TABLE "pages_blocks_testimonials_items" DROP COLUMN IF EXISTS "rating";
  ALTER TABLE "pages_blocks_testimonials_items" DROP COLUMN IF EXISTS "photo_id";
  ALTER TABLE "_pages_v_blocks_testimonials_items" DROP COLUMN IF EXISTS "rating";
  ALTER TABLE "_pages_v_blocks_testimonials_items" DROP COLUMN IF EXISTS "photo_id";`)
}
