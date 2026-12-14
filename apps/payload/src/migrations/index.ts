import * as migration_20260922_101054_initial_schema from './20260922_101054_initial_schema';
import * as migration_20260922_114129_add_header_global from './20260922_114129_add_header_global';
import * as migration_20261012_105926_portfolio_grid__drop_showAllButton from './20261012_105926_portfolio_grid__drop_showAllButton';
import * as migration_20261012_105942_portfolio_grid__add_showFilters_and_facts_cards from './20261012_105942_portfolio_grid__add_showFilters_and_facts_cards';
import * as migration_20261012_121240_portfolio_block_manual_projects__categories_order from './20261012_121240_portfolio_block_manual_projects__categories_order';
import * as migration_20261013_073214_drop_hero_appearance_group from './20261013_073214_drop_hero_appearance_group';
import * as migration_20261013_084339_stats_cards__add_icon_description_image from './20261013_084339_stats_cards__add_icon_description_image';
import * as migration_20261013_102414_services__add_cardImage_and_tagline from './20261013_102414_services__add_cardImage_and_tagline';
import * as migration_20261013_102429_services__drop_icon__replaced_by_cardImage_ from './20261013_102429_services__drop_icon__replaced_by_cardImage_';
import * as migration_20261013_124029_process_steps__add_description_and_sketch_fields from './20261013_124029_process_steps__add_description_and_sketch_fields';
import * as migration_20261014_162547 from './20261014_162547';
import * as migration_20261017_003000_services_block__add_bg_image from './20261017_003000_services_block__add_bg_image';
import * as migration_20261021_130800_seo_plugin_meta_group from './20261021_130800_seo_plugin_meta_group';
import * as migration_20261021_153000_drop_header_appearance_group from './20261021_153000_drop_header_appearance_group';
import * as migration_20261021_155500_drop_header_phone from './20261021_155500_drop_header_phone';
import * as migration_20261021_161500_drop_settings_social_proof_lead_magnet from './20261021_161500_drop_settings_social_proof_lead_magnet';
import * as migration_20261021_164000_settings_seo_plugin_meta from './20261021_164000_settings_seo_plugin_meta';
import * as migration_20261022_161500_add_about_hero_block from './20261022_161500_add_about_hero_block';
import * as migration_20261124_213000_tags_collection__posts_categories from './20261124_213000_tags_collection__posts_categories';
import * as migration_20261209_190000_add_about_ribbon_and_achievements_blocks from './20261209_190000_add_about_ribbon_and_achievements_blocks';
import * as migration_20261209_223000_add_brand_wall_block from './20261209_223000_add_brand_wall_block';
import * as migration_20261209_233000_testimonials_photo_rating from './20261209_233000_testimonials_photo_rating';
import * as migration_20261210_160000_service_hero_facts_gallery from './20261210_160000_service_hero_facts_gallery';
import * as migration_20261210_170500_service_story_blocks from './20261210_170500_service_story_blocks';
import * as migration_20261210_180000_settings_contacts_page from './20261210_180000_settings_contacts_page';
import * as migration_20261211_130000_project_hero_facts_story_blocks from './20261211_130000_project_hero_facts_story_blocks';
import * as migration_20261211_150000_service_drop_hero_facts_and_story_blocks from './20261211_150000_service_drop_hero_facts_and_story_blocks';
import * as migration_20261211_153000_drop_cta_banner_block from './20261211_153000_drop_cta_banner_block';

export const migrations = [
  {
    up: migration_20260922_101054_initial_schema.up,
    down: migration_20260922_101054_initial_schema.down,
    name: '20260922_101054_initial_schema',
  },
  {
    up: migration_20260922_114129_add_header_global.up,
    down: migration_20260922_114129_add_header_global.down,
    name: '20260922_114129_add_header_global',
  },
  {
    up: migration_20261012_105926_portfolio_grid__drop_showAllButton.up,
    down: migration_20261012_105926_portfolio_grid__drop_showAllButton.down,
    name: '20261012_105926_portfolio_grid__drop_showAllButton',
  },
  {
    up: migration_20261012_105942_portfolio_grid__add_showFilters_and_facts_cards.up,
    down: migration_20261012_105942_portfolio_grid__add_showFilters_and_facts_cards.down,
    name: '20261012_105942_portfolio_grid__add_showFilters_and_facts_cards',
  },
  {
    up: migration_20261012_121240_portfolio_block_manual_projects__categories_order.up,
    down: migration_20261012_121240_portfolio_block_manual_projects__categories_order.down,
    name: '20261012_121240_portfolio_block_manual_projects__categories_order',
  },
  {
    up: migration_20261013_073214_drop_hero_appearance_group.up,
    down: migration_20261013_073214_drop_hero_appearance_group.down,
    name: '20261013_073214_drop_hero_appearance_group',
  },
  {
    up: migration_20261013_084339_stats_cards__add_icon_description_image.up,
    down: migration_20261013_084339_stats_cards__add_icon_description_image.down,
    name: '20261013_084339_stats_cards__add_icon_description_image',
  },
  {
    up: migration_20261013_102414_services__add_cardImage_and_tagline.up,
    down: migration_20261013_102414_services__add_cardImage_and_tagline.down,
    name: '20261013_102414_services__add_cardImage_and_tagline',
  },
  {
    up: migration_20261013_102429_services__drop_icon__replaced_by_cardImage_.up,
    down: migration_20261013_102429_services__drop_icon__replaced_by_cardImage_.down,
    name: '20261013_102429_services__drop_icon__replaced_by_cardImage_',
  },
  {
    up: migration_20261013_124029_process_steps__add_description_and_sketch_fields.up,
    down: migration_20261013_124029_process_steps__add_description_and_sketch_fields.down,
    name: '20261013_124029_process_steps__add_description_and_sketch_fields',
  },
  {
    up: migration_20261014_162547.up,
    down: migration_20261014_162547.down,
    name: '20261014_162547'
  },
  {
    up: migration_20261017_003000_services_block__add_bg_image.up,
    down: migration_20261017_003000_services_block__add_bg_image.down,
    name: '20261017_003000_services_block__add_bg_image',
  },
  {
    up: migration_20261021_130800_seo_plugin_meta_group.up,
    down: migration_20261021_130800_seo_plugin_meta_group.down,
    name: '20261021_130800_seo_plugin_meta_group',
  },
  {
    up: migration_20261021_153000_drop_header_appearance_group.up,
    down: migration_20261021_153000_drop_header_appearance_group.down,
    name: '20261021_153000_drop_header_appearance_group',
  },
  {
    up: migration_20261021_155500_drop_header_phone.up,
    down: migration_20261021_155500_drop_header_phone.down,
    name: '20261021_155500_drop_header_phone',
  },
  {
    up: migration_20261021_161500_drop_settings_social_proof_lead_magnet.up,
    down: migration_20261021_161500_drop_settings_social_proof_lead_magnet.down,
    name: '20261021_161500_drop_settings_social_proof_lead_magnet',
  },
  {
    up: migration_20261021_164000_settings_seo_plugin_meta.up,
    down: migration_20261021_164000_settings_seo_plugin_meta.down,
    name: '20261021_164000_settings_seo_plugin_meta',
  },
  {
    up: migration_20261022_161500_add_about_hero_block.up,
    down: migration_20261022_161500_add_about_hero_block.down,
    name: '20261022_161500_add_about_hero_block',
  },
  {
    up: migration_20261124_213000_tags_collection__posts_categories.up,
    down: migration_20261124_213000_tags_collection__posts_categories.down,
    name: '20261124_213000_tags_collection__posts_categories',
  },
  {
    up: migration_20261209_190000_add_about_ribbon_and_achievements_blocks.up,
    down: migration_20261209_190000_add_about_ribbon_and_achievements_blocks.down,
    name: '20261209_190000_add_about_ribbon_and_achievements_blocks',
  },
  {
    up: migration_20261209_223000_add_brand_wall_block.up,
    down: migration_20261209_223000_add_brand_wall_block.down,
    name: '20261209_223000_add_brand_wall_block',
  },
  {
    up: migration_20261209_233000_testimonials_photo_rating.up,
    down: migration_20261209_233000_testimonials_photo_rating.down,
    name: '20261209_233000_testimonials_photo_rating',
  },
  {
    up: migration_20261210_160000_service_hero_facts_gallery.up,
    down: migration_20261210_160000_service_hero_facts_gallery.down,
    name: '20261210_160000_service_hero_facts_gallery',
  },
  {
    up: migration_20261210_170500_service_story_blocks.up,
    down: migration_20261210_170500_service_story_blocks.down,
    name: '20261210_170500_service_story_blocks',
  },
  {
    up: migration_20261210_180000_settings_contacts_page.up,
    down: migration_20261210_180000_settings_contacts_page.down,
    name: '20261210_180000_settings_contacts_page',
  },
  {
    up: migration_20261211_130000_project_hero_facts_story_blocks.up,
    down: migration_20261211_130000_project_hero_facts_story_blocks.down,
    name: '20261211_130000_project_hero_facts_story_blocks',
  },
  {
    up: migration_20261211_150000_service_drop_hero_facts_and_story_blocks.up,
    down: migration_20261211_150000_service_drop_hero_facts_and_story_blocks.down,
    name: '20261211_150000_service_drop_hero_facts_and_story_blocks',
  },
  {
    up: migration_20261211_153000_drop_cta_banner_block.up,
    down: migration_20261211_153000_drop_cta_banner_block.down,
    name: '20261211_153000_drop_cta_banner_block',
  },
];
