-- ============================================================
-- Bilal Job Searching Robot — MySQL Database Schema
-- Run this file once to initialize the database
-- ============================================================

CREATE DATABASE IF NOT EXISTS bilal_job_robot
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE bilal_job_robot;

-- ------------------------------------------------------------
-- Table: users
-- Stores registered users of the platform
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100)  NOT NULL,
  email         VARCHAR(255)  NOT NULL UNIQUE,
  password_hash VARCHAR(255)  NOT NULL,
  role          ENUM('user', 'admin') NOT NULL DEFAULT 'user',
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_users_email (email)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: jobs
-- Stores scraped job listings from all sources
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS jobs (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title         VARCHAR(255)  NOT NULL,
  company       VARCHAR(255)  NOT NULL,
  location      VARCHAR(255)  NOT NULL DEFAULT 'Pakistan',
  job_type      ENUM('full-time', 'part-time', 'internship', 'remote', 'contract') NOT NULL DEFAULT 'full-time',
  description   TEXT,
  skills        JSON,                       -- Array of skill tags e.g. ["React","Python"]
  salary_range  VARCHAR(100),               -- Optional, e.g. "50,000 – 80,000 PKR"
  source        VARCHAR(100)  NOT NULL,     -- e.g. 'rozee.pk', 'indeed'
  source_url    VARCHAR(500)  NOT NULL,     -- Original job listing URL
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  posted_at     TIMESTAMP,                  -- When the job was posted on the source
  scraped_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  -- Prevent duplicate entries from same source
  UNIQUE KEY uq_source_url (source, source_url(255)),

  -- Optimized indexes for common query patterns
  INDEX idx_jobs_type     (job_type),
  INDEX idx_jobs_location (location),
  INDEX idx_jobs_source   (source),
  INDEX idx_jobs_scraped  (scraped_at DESC),
  INDEX idx_jobs_active   (is_active),

  -- Full-text search across title, company, description
  FULLTEXT INDEX ft_jobs_search (title, company, description)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: bookmarks
-- User-saved job listings
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS bookmarks (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id     INT UNSIGNED NOT NULL,
  job_id      INT UNSIGNED NOT NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  -- A user can only bookmark a job once
  UNIQUE KEY uq_bookmark (user_id, job_id),

  FOREIGN KEY fk_bm_user (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY fk_bm_job  (job_id)  REFERENCES jobs(id)  ON DELETE CASCADE,

  INDEX idx_bm_user (user_id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: notifications
-- Job alert notifications per user
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id     INT UNSIGNED NOT NULL,
  job_id      INT UNSIGNED,
  message     VARCHAR(500) NOT NULL,
  is_read     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY fk_notif_user (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY fk_notif_job  (job_id)  REFERENCES jobs(id)  ON DELETE SET NULL,

  INDEX idx_notif_user_unread (user_id, is_read)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: scrape_logs
-- Audit trail for every scrape run
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS scrape_logs (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  source        VARCHAR(100) NOT NULL,
  jobs_found    INT UNSIGNED NOT NULL DEFAULT 0,
  jobs_inserted INT UNSIGNED NOT NULL DEFAULT 0,
  status        ENUM('success', 'partial', 'failed') NOT NULL DEFAULT 'success',
  error_message TEXT,
  ran_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_scrape_source (source),
  INDEX idx_scrape_ran    (ran_at DESC)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: refresh_tokens
-- Stores JWT refresh tokens for secure rotation
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id     INT UNSIGNED NOT NULL,
  token_hash  VARCHAR(255) NOT NULL UNIQUE,   -- Store hashed, not raw
  expires_at  TIMESTAMP NOT NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY fk_rt_user (user_id) REFERENCES users(id) ON DELETE CASCADE,

  INDEX idx_rt_user    (user_id),
  INDEX idx_rt_expires (expires_at)
) ENGINE=InnoDB;
