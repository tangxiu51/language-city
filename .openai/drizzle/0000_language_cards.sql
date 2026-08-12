CREATE TABLE IF NOT EXISTS `language_cards` (
	`user_id` text NOT NULL,
	`id` text NOT NULL,
	`category` text NOT NULL,
	`chinese` text NOT NULL,
	`english` text NOT NULL,
	`japanese` text NOT NULL,
	`tags_json` text NOT NULL,
	`status` text NOT NULL,
	`notes` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	PRIMARY KEY(`user_id`, `id`)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `idx_language_cards_user_status` ON `language_cards` (`user_id`,`status`);
