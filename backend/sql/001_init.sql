-- Import this file after selecting the target database in phpMyAdmin.
-- Recommended target for the current hosting setup: delawerh_atomicbomb.
-- The tables use the atbomb_ prefix for project-level separation inside the shared database.

CREATE TABLE IF NOT EXISTS atbomb_levels (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  level_key VARCHAR(191) NOT NULL,
  name VARCHAR(191) NOT NULL,
  path VARCHAR(255) DEFAULT NULL,
  payload_json JSON NOT NULL,
  version INT UNSIGNED NOT NULL DEFAULT 1,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_atbomb_levels_level_key (level_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_hungarian_ci;

CREATE TABLE IF NOT EXISTS atbomb_settings (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  settings_key VARCHAR(191) NOT NULL,
  payload_json JSON NOT NULL,
  version INT UNSIGNED NOT NULL DEFAULT 1,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_atbomb_settings_settings_key (settings_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_hungarian_ci;

CREATE TABLE IF NOT EXISTS atbomb_api_audit_log (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  endpoint VARCHAR(255) NOT NULL,
  method VARCHAR(16) NOT NULL,
  status_code SMALLINT UNSIGNED NOT NULL,
  message VARCHAR(255) DEFAULT NULL,
  ip_address VARCHAR(64) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_atbomb_api_audit_log_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_hungarian_ci;
