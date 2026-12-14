import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/* Ручная миграция (migrate:create зависает на интерактивных вопросах drizzle —
   см. 20261021_130800): страница кейса /portfolio/[slug] переведена на макет
   страницы услуги, и в коллекции projects (кейсы) сменился состав полей.
   — добавлена группа heroFacts («Поля под фото» — строка Client / Location /
     … под хиро): шесть текстовых колонок в projects и в таблице версий
     _projects_v;
   — добавлены galleryTitle (заголовок галереи, по умолчанию «Галерея
     проекта») и группа story («Описание проекта»: Обзор, Задача, Наше
     решение, Ключевые особенности, Результат, Отзыв клиента) — шесть jsonb-
     колонок;
   — удалены прежние поля описания: brief («Задача клиента»), solution
     («Решение») и testimonial (цитата, автор, роль, фото).
   В отличие от 20261210_170500 содержание не пропадает: перед удалением
   тексты переносятся в новые блоки — brief → story.challenge,
   solution → story.solution, отзыв → story.feedback (цитата — абзацем
   курсивом, автор и роль — строкой «— …» под ней; фото отзыва удаляется).
   Группа details («Параметры проекта») осталась: карточки и фильтры читают
   её и без изменений.
   Схема сверена с той, которую ждёт drizzle: после миграции push «вхолостую»
   не предлагает ни одного оператора по projects и _projects_v.
   Вся up-миграция — один блок sql: scripts/build-migration-delta.mjs берёт из
   файла только первый шаблонный литерал. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "projects" ADD COLUMN "hero_facts_client" varchar;
  ALTER TABLE "projects" ADD COLUMN "hero_facts_location" varchar;
  ALTER TABLE "projects" ADD COLUMN "hero_facts_service" varchar;
  ALTER TABLE "projects" ADD COLUMN "hero_facts_project_type" varchar;
  ALTER TABLE "projects" ADD COLUMN "hero_facts_year" varchar;
  ALTER TABLE "projects" ADD COLUMN "hero_facts_budget" varchar;
  ALTER TABLE "projects" ADD COLUMN "story_overview" jsonb;
  ALTER TABLE "projects" ADD COLUMN "story_challenge" jsonb;
  ALTER TABLE "projects" ADD COLUMN "story_solution" jsonb;
  ALTER TABLE "projects" ADD COLUMN "story_features" jsonb;
  ALTER TABLE "projects" ADD COLUMN "story_result" jsonb;
  ALTER TABLE "projects" ADD COLUMN "story_feedback" jsonb;
  ALTER TABLE "projects" ADD COLUMN "gallery_title" varchar DEFAULT 'Галерея проекта';

  ALTER TABLE "_projects_v" ADD COLUMN "version_hero_facts_client" varchar;
  ALTER TABLE "_projects_v" ADD COLUMN "version_hero_facts_location" varchar;
  ALTER TABLE "_projects_v" ADD COLUMN "version_hero_facts_service" varchar;
  ALTER TABLE "_projects_v" ADD COLUMN "version_hero_facts_project_type" varchar;
  ALTER TABLE "_projects_v" ADD COLUMN "version_hero_facts_year" varchar;
  ALTER TABLE "_projects_v" ADD COLUMN "version_hero_facts_budget" varchar;
  ALTER TABLE "_projects_v" ADD COLUMN "version_story_overview" jsonb;
  ALTER TABLE "_projects_v" ADD COLUMN "version_story_challenge" jsonb;
  ALTER TABLE "_projects_v" ADD COLUMN "version_story_solution" jsonb;
  ALTER TABLE "_projects_v" ADD COLUMN "version_story_features" jsonb;
  ALTER TABLE "_projects_v" ADD COLUMN "version_story_result" jsonb;
  ALTER TABLE "_projects_v" ADD COLUMN "version_story_feedback" jsonb;
  ALTER TABLE "_projects_v" ADD COLUMN "version_gallery_title" varchar DEFAULT 'Галерея проекта';

  -- Перенос содержания в новые блоки описания. Отзыв собирается в формат
  -- форматированного текста (Lexical): цитата — абзацем курсивом (format 2),
  -- без своих кавычек — в «ёлочках»; автор и роль — отдельным абзацем
  UPDATE "projects" SET
    "story_challenge" = "brief",
    "story_solution" = "solution",
    "story_feedback" = CASE
      WHEN coalesce(btrim("testimonial_quote"), '') = '' THEN NULL
      ELSE jsonb_build_object(
        'root', jsonb_build_object(
          'type', 'root', 'direction', NULL, 'format', '', 'indent', 0, 'version', 1,
          'children', jsonb_build_array(
            jsonb_build_object(
              'type', 'paragraph',
              'children', jsonb_build_array(
                jsonb_build_object(
                  'type', 'text', 'format', 2,
                  'text', CASE
                    WHEN left(btrim("testimonial_quote"), 1) = '«' THEN btrim("testimonial_quote")
                    ELSE '«' || btrim("testimonial_quote") || '»'
                  END
                )
              )
            )
          ) || CASE
            WHEN coalesce(btrim("testimonial_author"), '') = '' AND coalesce(btrim("testimonial_role"), '') = '' THEN '[]'::jsonb
            ELSE jsonb_build_array(
              jsonb_build_object(
                'type', 'paragraph',
                'children', jsonb_build_array(
                  jsonb_build_object(
                    'type', 'text', 'format', 0,
                    'text', '— ' || concat_ws(', ', nullif(btrim("testimonial_author"), ''), nullif(btrim("testimonial_role"), ''))
                  )
                )
              )
            )
          END
        )
      )
    END;

  UPDATE "_projects_v" SET
    "version_story_challenge" = "version_brief",
    "version_story_solution" = "version_solution",
    "version_story_feedback" = CASE
      WHEN coalesce(btrim("version_testimonial_quote"), '') = '' THEN NULL
      ELSE jsonb_build_object(
        'root', jsonb_build_object(
          'type', 'root', 'direction', NULL, 'format', '', 'indent', 0, 'version', 1,
          'children', jsonb_build_array(
            jsonb_build_object(
              'type', 'paragraph',
              'children', jsonb_build_array(
                jsonb_build_object(
                  'type', 'text', 'format', 2,
                  'text', CASE
                    WHEN left(btrim("version_testimonial_quote"), 1) = '«' THEN btrim("version_testimonial_quote")
                    ELSE '«' || btrim("version_testimonial_quote") || '»'
                  END
                )
              )
            )
          ) || CASE
            WHEN coalesce(btrim("version_testimonial_author"), '') = '' AND coalesce(btrim("version_testimonial_role"), '') = '' THEN '[]'::jsonb
            ELSE jsonb_build_array(
              jsonb_build_object(
                'type', 'paragraph',
                'children', jsonb_build_array(
                  jsonb_build_object(
                    'type', 'text', 'format', 0,
                    'text', '— ' || concat_ws(', ', nullif(btrim("version_testimonial_author"), ''), nullif(btrim("version_testimonial_role"), ''))
                  )
                )
              )
            )
          END
        )
      )
    END;

  ALTER TABLE "projects" DROP COLUMN IF EXISTS "testimonial_photo_id";
  ALTER TABLE "projects" DROP COLUMN IF EXISTS "testimonial_role";
  ALTER TABLE "projects" DROP COLUMN IF EXISTS "testimonial_author";
  ALTER TABLE "projects" DROP COLUMN IF EXISTS "testimonial_quote";
  ALTER TABLE "projects" DROP COLUMN IF EXISTS "solution";
  ALTER TABLE "projects" DROP COLUMN IF EXISTS "brief";
  ALTER TABLE "_projects_v" DROP COLUMN IF EXISTS "version_testimonial_photo_id";
  ALTER TABLE "_projects_v" DROP COLUMN IF EXISTS "version_testimonial_role";
  ALTER TABLE "_projects_v" DROP COLUMN IF EXISTS "version_testimonial_author";
  ALTER TABLE "_projects_v" DROP COLUMN IF EXISTS "version_testimonial_quote";
  ALTER TABLE "_projects_v" DROP COLUMN IF EXISTS "version_solution";
  ALTER TABLE "_projects_v" DROP COLUMN IF EXISTS "version_brief";`)
}

/* Возвращает прежнюю схему (без данных): колонки описания и отзыва и их
   таблицы — как до миграции. Тексты обратно не переносятся — они остаются
   в блоках story.*, которые здесь удаляются */
export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "projects" ADD COLUMN "brief" jsonb;
  ALTER TABLE "projects" ADD COLUMN "solution" jsonb;
  ALTER TABLE "projects" ADD COLUMN "testimonial_quote" varchar;
  ALTER TABLE "projects" ADD COLUMN "testimonial_author" varchar;
  ALTER TABLE "projects" ADD COLUMN "testimonial_role" varchar;
  ALTER TABLE "projects" ADD COLUMN "testimonial_photo_id" integer;
  ALTER TABLE "projects" ADD CONSTRAINT "projects_testimonial_photo_id_media_id_fk" FOREIGN KEY ("testimonial_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "projects_testimonial_testimonial_photo_idx" ON "projects" USING btree ("testimonial_photo_id");

  ALTER TABLE "_projects_v" ADD COLUMN "version_brief" jsonb;
  ALTER TABLE "_projects_v" ADD COLUMN "version_solution" jsonb;
  ALTER TABLE "_projects_v" ADD COLUMN "version_testimonial_quote" varchar;
  ALTER TABLE "_projects_v" ADD COLUMN "version_testimonial_author" varchar;
  ALTER TABLE "_projects_v" ADD COLUMN "version_testimonial_role" varchar;
  ALTER TABLE "_projects_v" ADD COLUMN "version_testimonial_photo_id" integer;
  ALTER TABLE "_projects_v" ADD CONSTRAINT "_projects_v_version_testimonial_photo_id_media_id_fk" FOREIGN KEY ("version_testimonial_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "_projects_v_version_testimonial_version_testimonial_phot_idx" ON "_projects_v" USING btree ("version_testimonial_photo_id");

  ALTER TABLE "projects" DROP COLUMN IF EXISTS "gallery_title";
  ALTER TABLE "projects" DROP COLUMN IF EXISTS "story_feedback";
  ALTER TABLE "projects" DROP COLUMN IF EXISTS "story_result";
  ALTER TABLE "projects" DROP COLUMN IF EXISTS "story_features";
  ALTER TABLE "projects" DROP COLUMN IF EXISTS "story_solution";
  ALTER TABLE "projects" DROP COLUMN IF EXISTS "story_challenge";
  ALTER TABLE "projects" DROP COLUMN IF EXISTS "story_overview";
  ALTER TABLE "projects" DROP COLUMN IF EXISTS "hero_facts_budget";
  ALTER TABLE "projects" DROP COLUMN IF EXISTS "hero_facts_year";
  ALTER TABLE "projects" DROP COLUMN IF EXISTS "hero_facts_project_type";
  ALTER TABLE "projects" DROP COLUMN IF EXISTS "hero_facts_service";
  ALTER TABLE "projects" DROP COLUMN IF EXISTS "hero_facts_location";
  ALTER TABLE "projects" DROP COLUMN IF EXISTS "hero_facts_client";

  ALTER TABLE "_projects_v" DROP COLUMN IF EXISTS "version_gallery_title";
  ALTER TABLE "_projects_v" DROP COLUMN IF EXISTS "version_story_feedback";
  ALTER TABLE "_projects_v" DROP COLUMN IF EXISTS "version_story_result";
  ALTER TABLE "_projects_v" DROP COLUMN IF EXISTS "version_story_features";
  ALTER TABLE "_projects_v" DROP COLUMN IF EXISTS "version_story_solution";
  ALTER TABLE "_projects_v" DROP COLUMN IF EXISTS "version_story_challenge";
  ALTER TABLE "_projects_v" DROP COLUMN IF EXISTS "version_story_overview";
  ALTER TABLE "_projects_v" DROP COLUMN IF EXISTS "version_hero_facts_budget";
  ALTER TABLE "_projects_v" DROP COLUMN IF EXISTS "version_hero_facts_year";
  ALTER TABLE "_projects_v" DROP COLUMN IF EXISTS "version_hero_facts_project_type";
  ALTER TABLE "_projects_v" DROP COLUMN IF EXISTS "version_hero_facts_service";
  ALTER TABLE "_projects_v" DROP COLUMN IF EXISTS "version_hero_facts_location";
  ALTER TABLE "_projects_v" DROP COLUMN IF EXISTS "version_hero_facts_client";`)
}
