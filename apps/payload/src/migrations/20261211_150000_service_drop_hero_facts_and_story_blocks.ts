import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/* Ручная миграция (migrate:create зависает на интерактивных вопросах drizzle —
   см. 20261021_130800): на странице услуги (/services/[slug]) не нужны строка
   полей под фото и четыре блока описания — описанием остались «Обзор» и «Наше
   решение». В коллекции services (услуги):
   — удалена группа heroFacts («Поля под фото», добавлена в 20261210_160000):
     шесть текстовых колонок в services и в таблице версий _services_v;
   — в группе story («Описание услуги», добавлена в 20261210_170500) остались
     overview и solution: колонки challenge, features, result и feedback
     удалены в обеих таблицах.
   Внимание: тексты в удаляемых полях пропадают — перед миграцией на проде
   сохраните их, если они нужны.
   Схема сверена с той, которую ждёт drizzle: после миграции push «вхолостую»
   не предлагает ни одного оператора по services и _services_v.
   Вся up-миграция — один блок sql: scripts/build-migration-delta.mjs берёт из
   файла только первый шаблонный литерал. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "services" DROP COLUMN IF EXISTS "hero_facts_client";
  ALTER TABLE "services" DROP COLUMN IF EXISTS "hero_facts_location";
  ALTER TABLE "services" DROP COLUMN IF EXISTS "hero_facts_service";
  ALTER TABLE "services" DROP COLUMN IF EXISTS "hero_facts_project_type";
  ALTER TABLE "services" DROP COLUMN IF EXISTS "hero_facts_year";
  ALTER TABLE "services" DROP COLUMN IF EXISTS "hero_facts_budget";
  ALTER TABLE "services" DROP COLUMN IF EXISTS "story_challenge";
  ALTER TABLE "services" DROP COLUMN IF EXISTS "story_features";
  ALTER TABLE "services" DROP COLUMN IF EXISTS "story_result";
  ALTER TABLE "services" DROP COLUMN IF EXISTS "story_feedback";

  ALTER TABLE "_services_v" DROP COLUMN IF EXISTS "version_hero_facts_client";
  ALTER TABLE "_services_v" DROP COLUMN IF EXISTS "version_hero_facts_location";
  ALTER TABLE "_services_v" DROP COLUMN IF EXISTS "version_hero_facts_service";
  ALTER TABLE "_services_v" DROP COLUMN IF EXISTS "version_hero_facts_project_type";
  ALTER TABLE "_services_v" DROP COLUMN IF EXISTS "version_hero_facts_year";
  ALTER TABLE "_services_v" DROP COLUMN IF EXISTS "version_hero_facts_budget";
  ALTER TABLE "_services_v" DROP COLUMN IF EXISTS "version_story_challenge";
  ALTER TABLE "_services_v" DROP COLUMN IF EXISTS "version_story_features";
  ALTER TABLE "_services_v" DROP COLUMN IF EXISTS "version_story_result";
  ALTER TABLE "_services_v" DROP COLUMN IF EXISTS "version_story_feedback";`)
}

/* Возвращает прежнюю схему (без данных): колонки «Полей под фото» и четырёх
   блоков описания — как в миграциях 20261210_160000 и 20261210_170500 */
export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "services" ADD COLUMN "hero_facts_client" varchar;
  ALTER TABLE "services" ADD COLUMN "hero_facts_location" varchar;
  ALTER TABLE "services" ADD COLUMN "hero_facts_service" varchar;
  ALTER TABLE "services" ADD COLUMN "hero_facts_project_type" varchar;
  ALTER TABLE "services" ADD COLUMN "hero_facts_year" varchar;
  ALTER TABLE "services" ADD COLUMN "hero_facts_budget" varchar;
  ALTER TABLE "services" ADD COLUMN "story_challenge" jsonb;
  ALTER TABLE "services" ADD COLUMN "story_features" jsonb;
  ALTER TABLE "services" ADD COLUMN "story_result" jsonb;
  ALTER TABLE "services" ADD COLUMN "story_feedback" jsonb;

  ALTER TABLE "_services_v" ADD COLUMN "version_hero_facts_client" varchar;
  ALTER TABLE "_services_v" ADD COLUMN "version_hero_facts_location" varchar;
  ALTER TABLE "_services_v" ADD COLUMN "version_hero_facts_service" varchar;
  ALTER TABLE "_services_v" ADD COLUMN "version_hero_facts_project_type" varchar;
  ALTER TABLE "_services_v" ADD COLUMN "version_hero_facts_year" varchar;
  ALTER TABLE "_services_v" ADD COLUMN "version_hero_facts_budget" varchar;
  ALTER TABLE "_services_v" ADD COLUMN "version_story_challenge" jsonb;
  ALTER TABLE "_services_v" ADD COLUMN "version_story_features" jsonb;
  ALTER TABLE "_services_v" ADD COLUMN "version_story_result" jsonb;
  ALTER TABLE "_services_v" ADD COLUMN "version_story_feedback" jsonb;`)
}
