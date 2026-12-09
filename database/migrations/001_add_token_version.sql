-- Migration: Add token_version to users table for JWT session invalidation on password reset
USE `helpdesk_db`;

ALTER TABLE `users`
  ADD COLUMN `token_version` INT UNSIGNED NOT NULL DEFAULT 1 AFTER `role`;
