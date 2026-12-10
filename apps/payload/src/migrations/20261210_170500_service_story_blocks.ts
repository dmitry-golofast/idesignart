import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/* Ручная миграция (migrate:create зависает на интерактивных вопросах drizzle —
   см. 20261021_130800): в коллекции services (услуги) подробное описание
   заменено шестью необязательными блоками — группа story («Описание услуги»:
   Обзор, Задача, Наше решение, Ключевые особенности, Результат, Отзыв
   клиента). Вместе с прежним способом описания ушли поля painPoints («Боли
   клиента»), deliverables («Что входит»), body («Подробное описание») и
   faqs (FAQ):
   — добавлены шесть jsonb-колонок в services и в таблице версий _services_v;
   — удалены таблицы массивов services_pain_points / services_deliverables /
     services_faqs и их копии для версий;
   — удалены колонки body и version_body.
   Схема сверена с dev-базой.
   Внимание: тексты в удаляемых полях пропадают — перед миграцией на проде
   сохраните их, если они нужны.
   Вся up-миграция — один блок sql: scripts/build-migration-delta.mjs берёт из
   файла только первый шаблонный литерал. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "services" ADD COLUMN "story_overview" jsonb;
  ALTER TABLE "services" ADD COLUMN "story_challenge" jsonb;
  ALTER TABLE "services" ADD COLUMN "story_solution" jsonb;
  ALTER TABLE "services" ADD COLUMN "story_features" jsonb;
  ALTER TABLE "services" ADD COLUMN "story_result" jsonb;
  ALTER TABLE "services" ADD COLUMN "story_feedback" jsonb;
  ALTER TABLE "_services_v" ADD COLUMN "version_story_overview" jsonb;
  ALTER TABLE "_services_v" ADD COLUMN "version_story_challenge" jsonb;
  ALTER TABLE "_services_v" ADD COLUMN "version_story_solution" jsonb;
  ALTER TABLE "_services_v" ADD COLUMN "version_story_features" jsonb;
  ALTER TABLE "_services_v" ADD COLUMN "version_story_result" jsonb;
  ALTER TABLE "_services_v" ADD COLUMN "version_story_feedback" jsonb;

  DROP TABLE IF EXISTS "_services_v_version_pain_points";
  DROP TABLE IF EXISTS "_services_v_version_deliverables";
  DROP TABLE IF EXISTS "_services_v_version_faqs";
  DROP TABLE IF EXISTS "services_pain_points";
  DROP TABLE IF EXISTS "services_deliverables";
  DROP TABLE IF EXISTS "services_faqs";

  ALTER TABLE "services" DROP COLUMN IF EXISTS "body";
  ALTER TABLE "_services_v" DROP COLUMN IF EXISTS "version_body";`)
}

/* Возвращает прежнюю схему (без данных): колонки подробного описания и
   таблицы массивов — как в изначальной миграции 20260922_101054 */
export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "_services_v" ADD COLUMN "version_body" jsonb;
  ALTER TABLE "services" ADD COLUMN "body" jsonb;

  CREATE TABLE "services_pain_points" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "point" varchar
  );
  CREATE TABLE "services_deliverables" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "item" varchar,
    "description" varchar
  );
  CREATE TABLE "services_faqs" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "question" varchar,
    "answer" varchar
  );
  CREATE TABLE "_services_v_version_pain_points" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "point" varchar,
    "_uuid" varchar
  );
  CREATE TABLE "_services_v_version_deliverables" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "item" varchar,
    "description" varchar,
    "_uuid" varchar
  );
  CREATE TABLE "_services_v_version_faqs" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "question" varchar,
    "answer" varchar,
    "_uuid" varchar
  );

  CREATE INDEX "services_pain_points_order_idx" ON "services_pain_points" USING btree ("_order");
  CREATE INDEX "services_pain_points_parent_id_idx" ON "services_pain_points" USING btree ("_parent_id");
  CREATE INDEX "services_deliverables_order_idx" ON "services_deliverables" USING btree ("_order");
  CREATE INDEX "services_deliverables_parent_id_idx" ON "services_deliverables" USING btree ("_parent_id");
  CREATE INDEX "services_faqs_order_idx" ON "services_faqs" USING btree ("_order");
  CREATE INDEX "services_faqs_parent_id_idx" ON "services_faqs" USING btree ("_parent_id");
  CREATE INDEX "_services_v_version_pain_points_order_idx" ON "_services_v_version_pain_points" USING btree ("_order");
  CREATE INDEX "_services_v_version_pain_points_parent_id_idx" ON "_services_v_version_pain_points" USING btree ("_parent_id");
  CREATE INDEX "_services_v_version_deliverables_order_idx" ON "_services_v_version_deliverables" USING btree ("_order");
  CREATE INDEX "_services_v_version_deliverables_parent_id_idx" ON "_services_v_version_deliverables" USING btree ("_parent_id");
  CREATE INDEX "_services_v_version_faqs_order_idx" ON "_services_v_version_faqs" USING btree ("_order");
  CREATE INDEX "_services_v_version_faqs_parent_id_idx" ON "_services_v_version_faqs" USING btree ("_parent_id");

  ALTER TABLE "services_pain_points" ADD CONSTRAINT "services_pain_points_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "services_deliverables" ADD CONSTRAINT "services_deliverables_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "services_faqs" ADD CONSTRAINT "services_faqs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_services_v_version_pain_points" ADD CONSTRAINT "_services_v_version_pain_points_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_services_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_services_v_version_deliverables" ADD CONSTRAINT "_services_v_version_deliverables_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_services_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_services_v_version_faqs" ADD CONSTRAINT "_services_v_version_faqs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_services_v"("id") ON DELETE cascade ON UPDATE no action;

  ALTER TABLE "_services_v" DROP COLUMN IF EXISTS "version_story_feedback";
  ALTER TABLE "_services_v" DROP COLUMN IF EXISTS "version_story_result";
  ALTER TABLE "_services_v" DROP COLUMN IF EXISTS "version_story_features";
  ALTER TABLE "_services_v" DROP COLUMN IF EXISTS "version_story_solution";
  ALTER TABLE "_services_v" DROP COLUMN IF EXISTS "version_story_challenge";
  ALTER TABLE "_services_v" DROP COLUMN IF EXISTS "version_story_overview";
  ALTER TABLE "services" DROP COLUMN IF EXISTS "story_feedback";
  ALTER TABLE "services" DROP COLUMN IF EXISTS "story_result";
  ALTER TABLE "services" DROP COLUMN IF EXISTS "story_features";
  ALTER TABLE "services" DROP COLUMN IF EXISTS "story_solution";
  ALTER TABLE "services" DROP COLUMN IF EXISTS "story_challenge";
  ALTER TABLE "services" DROP COLUMN IF EXISTS "story_overview";`)
}
