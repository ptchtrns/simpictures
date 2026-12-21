CREATE TYPE "addon_sim_label" AS ENUM('XP11', 'XP12', 'XP', 'MSFS2020', 'MSFS2024', 'MSFS', 'P3Dv4', 'P3Dv5', 'P3D', 'DCS', 'IF');--> statement-breakpoint
CREATE TYPE "addon_version_label" AS ENUM('V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'V7', 'V8', 'V9', 'V10');--> statement-breakpoint
ALTER TABLE "addons" ADD COLUMN "sim_label" "addon_sim_label";--> statement-breakpoint
ALTER TABLE "addons" ADD COLUMN "version_label" "addon_version_label";