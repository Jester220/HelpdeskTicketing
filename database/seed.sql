-- Helpdesk Ticketing System - Shared Seed Data
-- Default test password for all seeded accounts: Password123!

USE `helpdesk_db`;

SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE `ticket_logs`;
TRUNCATE TABLE `password_reset_tokens`;
TRUNCATE TABLE `tickets`;
TRUNCATE TABLE `users`;
SET FOREIGN_KEY_CHECKS = 1;

-- --------------------------------------------------------
-- 1. Seed Users (1 Admin, 2 Normal Users, 2 Agents)
-- --------------------------------------------------------
INSERT INTO `users` (`id`, `name`, `email`, `password`, `role`, `created_at`) VALUES
  (1, 'Nadia Rahman', 'admin@helpdesk.edu', '$2a$10$YXA0R98.48dTous9aGeR6eECE54/GtpQ7XeKk0HwjJBTAVulJeCHy', 'admin', '2026-12-01 09:00:00'),
  (2, 'Tariq Hasan', 'tariq@helpdesk.edu', '$2a$10$xj80sCbfseHyqosJVbUxbe0PoT/F0o/.kIrQBros1/UxVQqRa8Una', 'user', '2026-12-01 09:15:00'),
  (3, 'Maya Chowdhury', 'maya@helpdesk.edu', '$2a$10$Tq0iX1Wrnk.0vd53eaGrNO3w1Vq8lTh7Zu98u17iXHsfp1e8gNAkG', 'user', '2026-12-01 09:30:00'),
  (4, 'Arif Karim', 'arif.agent@helpdesk.edu', '$2a$10$jRqGq3rfcllhSRKK7cgYgOCzvVBdbe9G1T/hoiVREB6DJ678DRjVK', 'agent', '2026-12-01 09:45:00'),
  (5, 'Sadia Islam', 'sadia.agent@helpdesk.edu', '$2a$10$N7SOHxMItIMttRAL0MpSsOcgKs9EjKJaA8X04okgI/XrW32xCxhJ.', 'agent', '2026-12-01 10:00:00');

-- --------------------------------------------------------
-- 2. Seed Sample Tickets
-- --------------------------------------------------------
INSERT INTO `tickets` (`id`, `code`, `title`, `description`, `category`, `priority`, `status`, `created_by`, `assigned_to`, `created_at`, `resolution_note`) VALUES
  (1, 'TKT-1001', 'Campus Wi-Fi disconnects in Building B', 'Wireless connection drops every 10 minutes on the 3rd floor study area when connecting to EduNet-5G.', 'Network', 'High', 'In Progress', 2, 4, '2026-12-05 10:20:00', NULL),
  (2, 'TKT-1002', 'Unable to access LMS course portal', 'Receiving an invalid session error after SSO redirect when opening SE331 course materials.', 'Account & Access', 'Urgent', 'Open', 3, NULL, '2026-12-06 11:05:00', NULL),
  (3, 'TKT-1003', 'Projector HDMI port faulty in Lab 302', 'Instructor podium HDMI cable produces intermittent no-signal warning on the overhead projector.', 'Hardware', 'Medium', 'Resolved', 2, 5, '2026-12-03 14:10:00', 'Replaced faulty HDMI wall plate adapter and verified 1080p display output.'),
  (4, 'TKT-1004', 'Request software license for MATLAB', 'Need campus MATLAB student license activation for Numerical Methods lab assignment.', 'Software', 'Low', 'Closed', 3, 4, '2026-12-02 09:40:00', 'Assigned campus volume license key to student email and confirmed activation.'),
  (5, 'TKT-1005', 'Shared printer queue stuck on 2nd floor', 'Multiple PDF print jobs remain in spooling state on HP LaserJet M404dn.', 'Hardware', 'Medium', 'Open', 2, 5, '2026-12-07 15:30:00', NULL);

-- --------------------------------------------------------
-- 3. Seed Sample Ticket Logs
-- --------------------------------------------------------
INSERT INTO `ticket_logs` (`id`, `ticket`, `changed_by`, `old_status`, `new_status`, `changed_at`) VALUES
  (1, 1, 4, 'Open', 'In Progress', '2026-12-05 11:00:00'),
  (2, 3, 5, 'Open', 'In Progress', '2026-12-03 15:00:00'),
  (3, 3, 5, 'In Progress', 'Resolved', '2026-12-04 10:15:00'),
  (4, 4, 4, 'Open', 'In Progress', '2026-12-02 10:30:00'),
  (5, 4, 4, 'In Progress', 'Resolved', '2026-12-02 16:00:00'),
  (6, 4, 4, 'Resolved', 'Closed', '2026-12-03 09:00:00');
