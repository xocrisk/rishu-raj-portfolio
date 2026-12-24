CREATE TABLE `portfolio_content` (
  `id` integer PRIMARY KEY NOT NULL,
  `body` text NOT NULL,
  `updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `portfolio_metrics` (
  `day` text PRIMARY KEY NOT NULL,
  `views` integer DEFAULT 0 NOT NULL
);
