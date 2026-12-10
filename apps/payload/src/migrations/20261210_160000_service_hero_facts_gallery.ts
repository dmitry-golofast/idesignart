import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/* Ручная миграция (migrate:create зависает на интерактивных вопросах drizzle —
   см. 20261021_130800): в коллекции services (услуги) добавлены
   — группа heroFacts («Поля под фото» — строка Client / Location / … под хиро):
     шесть текстовых колонок в services и в таблице версий _services_v;
   — galleryTitle (заголовок коллекции картинок, по умолчанию «Примеры работ»);
   — массив gallery («Коллекция картинок»): таблица массива services_gallery
     и её копия для версий _services_v_version_gallery.
   Схема сверена с dev-базой, собранной drizzle push.
   Вся up-миграция — один блок sql: scripts/build-migration-delta.mjs берёт из
   файла только первый шаблонный литерал. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "services" ADD COLUMN "hero_facts_client" varchar;
  ALTER TABLE "services" ADD COLUMN "hero_facts_location" varchar;
  ALTER TABLE "services" ADD COLUMN "hero_facts_service" varchar;
  ALTER TABLE "services" ADD COLUMN "hero_facts_project_type" varchar;
  ALTER TABLE "services" ADD COLUMN "hero_facts_year" varchar;
  ALTER TABLE "services" ADD COLUMN "hero_facts_budget" varchar;
  ALTER TABLE "services" ADD COLUMN "gallery_title" varchar DEFAULT 'Примеры работ';
  ALTER TABLE "_services_v" ADD COLUMN "version_hero_facts_client" varchar;
  ALTER TABLE "_services_v" ADD COLUMN "version_hero_facts_location" varchar;
  ALTER TABLE "_services_v" ADD COLUMN "version_hero_facts_service" varchar;
  ALTER TABLE "_services_v" ADD COLUMN "version_hero_facts_project_type" varchar;
  ALTER TABLE "_services_v" ADD COLUMN "version_hero_facts_year" varchar;
  ALTER TABLE "_services_v" ADD COLUMN "version_hero_facts_budget" varchar;
  ALTER TABLE "_services_v" ADD COLUMN "version_gallery_title" varchar DEFAULT 'Примеры работ';

  CREATE TABLE "services_gallery" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar NOT NULL CONSTRAINT "services_gallery_pkey" PRIMARY KEY,
    "image_id" integer,
    "caption" varchar
  );
  CREATE TABLE "_services_v_version_gallery" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial CONSTRAINT "_services_v_version_gallery_pkey" PRIMARY KEY,
    "image_id" integer,
    "caption" varchar,
    "_uuid" varchar
  );

  CREATE INDEX "services_gallery_order_idx" ON "services_gallery" USING btree ("_order");
  CREATE INDEX "services_gallery_parent_id_idx" ON "services_gallery" USING btree ("_parent_id");
  CREATE INDEX "services_gallery_image_idx" ON "services_gallery" USING btree ("image_id");
  CREATE INDEX "_services_v_version_gallery_order_idx" ON "_services_v_version_gallery" USING btree ("_order");
  CREATE INDEX "_services_v_version_gallery_parent_id_idx" ON "_services_v_version_gallery" USING btree ("_parent_id");
  CREATE INDEX "_services_v_version_gallery_image_idx" ON "_services_v_version_gallery" USING btree ("image_id");

  ALTER TABLE "services_gallery" ADD CONSTRAINT "services_gallery_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "services_gallery" ADD CONSTRAINT "services_gallery_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_services_v_version_gallery" ADD CONSTRAINT "_services_v_version_gallery_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_services_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_services_v_version_gallery" ADD CONSTRAINT "_services_v_version_gallery_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DROP TABLE IF EXISTS "_services_v_version_gallery";
  DROP TABLE IF EXISTS "services_gallery";

  ALTER TABLE "_services_v" DROP COLUMN IF EXISTS "version_gallery_title";
  ALTER TABLE "_services_v" DROP COLUMN IF EXISTS "version_hero_facts_budget";
  ALTER TABLE "_services_v" DROP COLUMN IF EXISTS "version_hero_facts_year";
  ALTER TABLE "_services_v" DROP COLUMN IF EXISTS "version_hero_facts_project_type";
  ALTER TABLE "_services_v" DROP COLUMN IF EXISTS "version_hero_facts_service";
  ALTER TABLE "_services_v" DROP COLUMN IF EXISTS "version_hero_facts_location";
  ALTER TABLE "_services_v" DROP COLUMN IF EXISTS "version_hero_facts_client";
  ALTER TABLE "services" DROP COLUMN IF EXISTS "gallery_title";
  ALTER TABLE "services" DROP COLUMN IF EXISTS "hero_facts_budget";
  ALTER TABLE "services" DROP COLUMN IF EXISTS "hero_facts_year";
  ALTER TABLE "services" DROP COLUMN IF EXISTS "hero_facts_project_type";
  ALTER TABLE "services" DROP COLUMN IF EXISTS "hero_facts_service";
  ALTER TABLE "services" DROP COLUMN IF EXISTS "hero_facts_location";
  ALTER TABLE "services" DROP COLUMN IF EXISTS "hero_facts_client";`)
}
