-- =====================================================================
-- Smt. Champi Devi Inter College - Complete Consolidated Database Schema
-- MySQL 8.0+ / InnoDB
--
-- Includes:
--   1. Core schema (auth, settings, academics, timetable, CMS, legacy results, audit)
--   2. Timetable v2 schema extensions (versions, groups, assignments, availability)
--   3. Legacy student results safe-import columns & indexes
--   4. Batch-based student results system (sessions, batches, config, students, marks, settings)
--   5. Safe idempotent column/index upgrades for existing databases
--
-- Safe to run on a fresh database OR re-run on an existing `cdic` database.
-- =====================================================================

CREATE DATABASE IF NOT EXISTS cdic
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE cdic;

SET NAMES utf8mb4;

-- ---------------------------------------------------------------------
-- 1. Auth / Admin & Global Settings
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admins (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('SUPER_ADMIN', 'ADMIN', 'EDITOR', 'ACCOUNTANT') NOT NULL DEFAULT 'ADMIN',
  status ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  last_login_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_admins_email (email),
  KEY idx_admins_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS settings (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  setting_key VARCHAR(120) NOT NULL,
  setting_value TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_settings_key (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2. Academic Structure
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS academic_years (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(20) NOT NULL,
  start_date DATE NULL,
  end_date DATE NULL,
  status ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_academic_year_name (name),
  KEY idx_academic_years_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS teachers (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(160) NOT NULL,
  short_name VARCHAR(40) NULL,
  teacher_code VARCHAR(40) NULL,
  designation VARCHAR(160) NOT NULL,
  department VARCHAR(160) NULL,
  subject VARCHAR(160) NULL,
  qualification VARCHAR(255) NULL,
  experience VARCHAR(80) NULL,
  email VARCHAR(190) NULL,
  phone VARCHAR(40) NULL,
  image VARCHAR(255) NULL,
  bio TEXT NULL,
  availability_notes TEXT NULL,
  staff_type ENUM('TEACHER', 'SUPPORT') NOT NULL DEFAULT 'TEACHER',
  status ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  display_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_teachers_status (status),
  KEY idx_teachers_name (name),
  KEY idx_teachers_type (staff_type),
  KEY idx_teachers_order (display_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS classes (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  class_name VARCHAR(40) NOT NULL,
  section VARCHAR(20) NOT NULL,
  academic_year VARCHAR(20) NOT NULL,
  class_teacher_id INT UNSIGNED NULL,
  room VARCHAR(40) NULL,
  capacity INT UNSIGNED NULL,
  category VARCHAR(40) NULL,
  status ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_classes_name_section_year (class_name, section, academic_year),
  KEY idx_classes_status (status),
  CONSTRAINT fk_classes_teacher
    FOREIGN KEY (class_teacher_id) REFERENCES teachers (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS subjects (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  subject_name VARCHAR(120) NOT NULL,
  subject_code VARCHAR(40) NOT NULL,
  class_id INT UNSIGNED NOT NULL,
  teacher_id INT UNSIGNED NULL,
  weekly_periods INT UNSIGNED NOT NULL DEFAULT 1,
  category VARCHAR(80) NULL,
  status ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_subjects_code (subject_code),
  KEY idx_subjects_status (status),
  KEY idx_subjects_class (class_id),
  KEY idx_subjects_teacher (teacher_id),
  CONSTRAINT fk_subjects_class
    FOREIGN KEY (class_id) REFERENCES classes (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_subjects_teacher
    FOREIGN KEY (teacher_id) REFERENCES teachers (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Renamed from `groups` (reserved word in MySQL 8).
CREATE TABLE IF NOT EXISTS class_groups (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  class_id INT UNSIGNED NOT NULL,
  description TEXT NULL,
  active ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_class_groups_class (class_id),
  CONSTRAINT fk_class_groups_class
    FOREIGN KEY (class_id) REFERENCES classes (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS rooms (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(80) NOT NULL,
  room_type VARCHAR(40) NOT NULL DEFAULT 'CLASSROOM',
  building VARCHAR(80) NULL,
  capacity INT UNSIGNED NULL,
  active ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_rooms_name (name),
  KEY idx_rooms_active (active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS time_slots (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  academic_year VARCHAR(20) NULL,
  label VARCHAR(120) NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  slot_order INT UNSIGNED NOT NULL DEFAULT 1,
  slot_type ENUM('REGULAR','BREAK','LUNCH','ASSEMBLY','OTHER') NOT NULL DEFAULT 'REGULAR',
  is_break TINYINT(1) NOT NULL DEFAULT 0,
  is_lunch TINYINT(1) NOT NULL DEFAULT 0,
  active ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_time_slots_order (slot_order),
  KEY idx_time_slots_status (active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 3. Timetable & Scheduling
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS schedules (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  teacher_id INT UNSIGNED NOT NULL,
  class_id INT UNSIGNED NOT NULL,
  subject_id INT UNSIGNED NOT NULL,
  day_of_week ENUM('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday') NOT NULL,
  period_number TINYINT UNSIGNED NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  room VARCHAR(40) NULL,
  academic_year VARCHAR(20) NOT NULL,
  status ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_schedules_teacher (teacher_id, day_of_week, period_number, academic_year, status),
  KEY idx_schedules_class (class_id, day_of_week, period_number, academic_year, status),
  KEY idx_schedules_room (room, day_of_week, period_number, academic_year, status),
  KEY idx_schedules_subject (subject_id),
  KEY idx_schedules_year (academic_year),
  CONSTRAINT fk_schedules_teacher
    FOREIGN KEY (teacher_id) REFERENCES teachers (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_schedules_class
    FOREIGN KEY (class_id) REFERENCES classes (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_schedules_subject
    FOREIGN KEY (subject_id) REFERENCES subjects (id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS schedule_entries (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  academic_year_id INT UNSIGNED NULL,
  class_id INT UNSIGNED NULL,
  group_id INT UNSIGNED NULL,
  subject_id INT UNSIGNED NULL,
  teacher_id INT UNSIGNED NULL,
  room_id INT UNSIGNED NULL,
  time_slot_id INT UNSIGNED NULL,
  day_of_week ENUM('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday') NULL,
  entry_type ENUM('SUBJECT','BREAK','LUNCH','ACTIVITY','ASSEMBLY','FREE','OTHER') NOT NULL DEFAULT 'SUBJECT',
  start_slot_id INT UNSIGNED NULL,
  end_slot_id INT UNSIGNED NULL,
  display_label VARCHAR(160) NULL,
  notes TEXT NULL,
  color_override VARCHAR(20) NULL,
  status ENUM('DRAFT','PUBLISHED','ARCHIVED') NOT NULL DEFAULT 'DRAFT',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_schedule_entries_year (academic_year_id),
  KEY idx_schedule_entries_class_time (class_id, day_of_week, time_slot_id),
  KEY idx_schedule_entries_teacher_time (teacher_id, day_of_week, time_slot_id),
  KEY idx_schedule_entries_room_time (room_id, day_of_week, time_slot_id),
  KEY idx_schedule_entries_status (status),
  CONSTRAINT fk_schedule_entries_academic_year
    FOREIGN KEY (academic_year_id) REFERENCES academic_years (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_schedule_entries_class
    FOREIGN KEY (class_id) REFERENCES classes (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_schedule_entries_group
    FOREIGN KEY (group_id) REFERENCES class_groups (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_schedule_entries_subject
    FOREIGN KEY (subject_id) REFERENCES subjects (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_schedule_entries_teacher
    FOREIGN KEY (teacher_id) REFERENCES teachers (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_schedule_entries_room
    FOREIGN KEY (room_id) REFERENCES rooms (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_schedule_entries_time_slot
    FOREIGN KEY (time_slot_id) REFERENCES time_slots (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_schedule_entries_start_slot
    FOREIGN KEY (start_slot_id) REFERENCES time_slots (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_schedule_entries_end_slot
    FOREIGN KEY (end_slot_id) REFERENCES time_slots (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS teacher_subjects (
  teacher_id INT UNSIGNED NOT NULL,
  subject_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (teacher_id, subject_id),
  KEY idx_teacher_subjects_subject (subject_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS group_subjects (
  group_id INT UNSIGNED NOT NULL,
  subject_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (group_id, subject_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS teacher_availability (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  teacher_id INT UNSIGNED NOT NULL,
  day_of_week VARCHAR(16) NOT NULL,
  start_time TIME NULL,
  end_time TIME NULL,
  is_available TINYINT(1) NOT NULL DEFAULT 1,
  notes VARCHAR(255) NULL,
  PRIMARY KEY (id),
  KEY idx_teacher_availability (teacher_id, day_of_week)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS timetable_versions (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  academic_year VARCHAR(20) NOT NULL,
  name VARCHAR(160) NOT NULL,
  status ENUM('DRAFT','PUBLISHED','ARCHIVED') NOT NULL DEFAULT 'DRAFT',
  notes TEXT NULL,
  created_by INT UNSIGNED NULL,
  published_by INT UNSIGNED NULL,
  published_at DATETIME NULL,
  restored_from_id INT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_timetable_versions_year (academic_year, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS schedule_groups (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  version_id INT UNSIGNED NOT NULL,
  class_id INT UNSIGNED NOT NULL,
  student_group_id INT UNSIGNED NULL,
  time_slot_id INT UNSIGNED NOT NULL,
  day_of_week VARCHAR(16) NOT NULL,
  name VARCHAR(160) NOT NULL,
  sort_order INT UNSIGNED NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_schedule_groups_cell (version_id, class_id, day_of_week, time_slot_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS schedule_assignments (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  schedule_group_id INT UNSIGNED NOT NULL,
  subject_id INT UNSIGNED NULL,
  assignment_type ENUM('theory', 'practical') NOT NULL DEFAULT 'theory',
  room_id INT UNSIGNED NULL,
  notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_schedule_assignments_group (schedule_group_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS schedule_assignment_teachers (
  assignment_id INT UNSIGNED NOT NULL,
  teacher_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (assignment_id, teacher_id),
  KEY idx_sat_teacher (teacher_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS timetable_audit_logs (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  version_id INT UNSIGNED NULL,
  admin_id INT UNSIGNED NULL,
  action VARCHAR(80) NOT NULL,
  message VARCHAR(255) NOT NULL,
  payload JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_timetable_audit_version (version_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 4. Public Website Content
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS gallery (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(200) NOT NULL,
  description TEXT NULL,
  image VARCHAR(255) NOT NULL,
  category VARCHAR(80) NOT NULL DEFAULT 'General',
  event_name VARCHAR(160) NULL,
  display_order INT NOT NULL DEFAULT 0,
  status ENUM('PUBLISHED', 'DRAFT') NOT NULL DEFAULT 'PUBLISHED',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_gallery_status (status),
  KEY idx_gallery_category (category),
  KEY idx_gallery_order (display_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS blogs (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(220) NOT NULL,
  slug VARCHAR(220) NOT NULL,
  excerpt TEXT NULL,
  content MEDIUMTEXT NULL,
  featured_image VARCHAR(255) NULL,
  author VARCHAR(120) NULL,
  category VARCHAR(80) NULL,
  status ENUM('PUBLISHED', 'DRAFT') NOT NULL DEFAULT 'DRAFT',
  published_at DATETIME NULL,
  seo_title VARCHAR(220) NULL,
  seo_description VARCHAR(320) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_blogs_slug (slug),
  KEY idx_blogs_status (status),
  KEY idx_blogs_published (published_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS events (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(220) NOT NULL,
  description TEXT NULL,
  event_date DATE NOT NULL,
  start_time TIME NULL,
  end_time TIME NULL,
  location VARCHAR(180) NULL,
  image VARCHAR(255) NULL,
  status ENUM('PUBLISHED', 'DRAFT', 'CANCELLED') NOT NULL DEFAULT 'PUBLISHED',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_events_date (event_date),
  KEY idx_events_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS departments (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(160) NOT NULL,
  slug VARCHAR(160) NOT NULL,
  description TEXT NULL,
  hero_image VARCHAR(255) NULL,
  icon_name VARCHAR(80) NULL,
  color VARCHAR(20) NULL,
  extra_json JSON NULL,
  status ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  display_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_departments_slug (slug),
  KEY idx_departments_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS facilities (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(160) NOT NULL,
  slug VARCHAR(160) NOT NULL,
  description TEXT NULL,
  image VARCHAR(255) NULL,
  features JSON NULL,
  extra_json JSON NULL,
  status ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  display_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_facilities_slug (slug),
  KEY idx_facilities_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS laboratories (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(160) NOT NULL,
  slug VARCHAR(160) NOT NULL,
  description TEXT NULL,
  images JSON NULL,
  facilities JSON NULL,
  extra_json JSON NULL,
  status ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  display_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_laboratories_slug (slug),
  KEY idx_laboratories_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS enquiries (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(160) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(40) NULL,
  subject VARCHAR(200) NULL,
  message TEXT NOT NULL,
  status ENUM('PENDING', 'READ', 'RESOLVED') NOT NULL DEFAULT 'PENDING',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_enquiries_status (status),
  KEY idx_enquiries_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 5. Legacy Students & Results Tables (kept for backward compatibility)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS students (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_name VARCHAR(160) NOT NULL,
  normalized_name VARCHAR(160) NULL,
  father_name VARCHAR(160) NULL,
  mother_name VARCHAR(160) NULL,
  date_of_birth DATE NULL,
  class_id INT UNSIGNED NULL,
  class_label VARCHAR(40) NULL,
  normalized_class_label VARCHAR(40) NULL,
  section VARCHAR(20) NULL,
  roll_no VARCHAR(40) NOT NULL,
  normalized_roll_no VARCHAR(40) NULL,
  registration_no VARCHAR(40) NULL,
  session VARCHAR(20) NOT NULL,
  normalized_session VARCHAR(20) NULL,
  import_source VARCHAR(80) NOT NULL DEFAULT 'LEGACY',
  status ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_student_roll_class_session_source (roll_no, class_label, session, import_source),
  KEY idx_students_name (student_name),
  KEY idx_students_class (class_id),
  KEY idx_students_registration_no (registration_no),
  KEY idx_students_result_lookup (normalized_roll_no, normalized_class_label, normalized_session, normalized_name),
  CONSTRAINT fk_students_class
    FOREIGN KEY (class_id) REFERENCES classes (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS results (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_id INT UNSIGNED NOT NULL,
  session VARCHAR(20) NOT NULL,
  overall_grade VARCHAR(10) NULL,
  max_marks INT UNSIGNED NULL,
  obtain_marks INT UNSIGNED NULL,
  percentage DECIMAL(5,2) NULL,
  result_status ENUM('PASS', 'FAIL') NOT NULL DEFAULT 'PASS',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_result_student_session (student_id, session),
  CONSTRAINT fk_results_student
    FOREIGN KEY (student_id) REFERENCES students (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS result_subjects (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  result_id INT UNSIGNED NOT NULL,
  exam_type ENUM('MONTHLY','HALF_YEARLY','ANNUAL') NOT NULL DEFAULT 'ANNUAL',
  subject VARCHAR(120) NOT NULL,
  max_marks INT NOT NULL DEFAULT 100,
  obtain_marks INT NULL DEFAULT NULL,
  grade VARCHAR(10) NULL,
  source_sheet VARCHAR(255) NULL,
  PRIMARY KEY (id),
  KEY idx_result_subjects_result (result_id),
  KEY idx_result_subjects_exam (result_id, exam_type),
  CONSTRAINT fk_result_subjects_result
    FOREIGN KEY (result_id) REFERENCES results (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 6. Batch-Based Student Results System (Admin Results & Public Lookup)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS result_sessions (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(9) NOT NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_result_session_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO result_sessions (name) VALUES ('2024-25'), ('2025-26');

CREATE TABLE IF NOT EXISTS result_batches (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  session VARCHAR(9) NOT NULL,
  class_no TINYINT UNSIGNED NOT NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 0,
  original_filename VARCHAR(255) NULL,
  total_rows INT UNSIGNED NOT NULL DEFAULT 0,
  imported_rows INT UNSIGNED NOT NULL DEFAULT 0,
  skipped_rows INT UNSIGNED NOT NULL DEFAULT 0,
  uploaded_by INT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_result_batch (session, class_no),
  UNIQUE KEY uq_result_batch_identity (id, session, class_no),
  CONSTRAINT fk_result_batch_session
    FOREIGN KEY (session) REFERENCES result_sessions(name)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_result_batch_admin
    FOREIGN KEY (uploaded_by) REFERENCES admins(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS result_subject_config (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  class_no TINYINT UNSIGNED NOT NULL,
  subject_key VARCHAR(40) NOT NULL,
  subject_name VARCHAR(120) NOT NULL,
  display_order TINYINT UNSIGNED NOT NULL,
  monthly_max DECIMAL(6,2) NOT NULL,
  half_yearly_max DECIMAL(6,2) NOT NULL,
  annual_max DECIMAL(6,2) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_result_subject (class_no, subject_key),
  KEY idx_result_subject_class (class_no, display_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS result_students (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  batch_id INT UNSIGNED NOT NULL,
  session VARCHAR(9) NOT NULL,
  class_no TINYINT UNSIGNED NOT NULL,
  roll_no INT UNSIGNED NOT NULL,
  register_no VARCHAR(30) NULL,
  name VARCHAR(150) NOT NULL,
  name_normalized VARCHAR(150) NOT NULL,
  father_name VARCHAR(150) NULL,
  mother_name VARCHAR(150) NULL,
  dob DATE NULL,
  monthly_total DECIMAL(7,2) NOT NULL,
  half_yearly_total DECIMAL(7,2) NOT NULL,
  annual_total DECIMAL(7,2) NOT NULL,
  grand_total DECIMAL(7,2) NOT NULL,
  percentage DECIMAL(5,2) NOT NULL,
  result ENUM('PASS','FAIL') NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_result_student_roll (session, class_no, roll_no),
  KEY idx_result_student_search (session, class_no, name_normalized),
  CONSTRAINT fk_result_student_batch
    FOREIGN KEY (batch_id, session, class_no)
    REFERENCES result_batches(id, session, class_no)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS result_marks (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_id INT UNSIGNED NOT NULL,
  exam_type ENUM('monthly','half_yearly','annual') NOT NULL,
  subject_key VARCHAR(40) NOT NULL,
  marks DECIMAL(6,2) NULL,
  is_absent TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_result_mark (student_id, exam_type, subject_key),
  CONSTRAINT fk_result_mark_student
    FOREIGN KEY (student_id) REFERENCES result_students(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS result_settings (
  setting_key VARCHAR(80) NOT NULL,
  setting_value VARCHAR(255) NULL,
  PRIMARY KEY (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO result_settings (setting_key, setting_value) VALUES
  ('pass_percentage', '33'),
  ('min_subject_percentage', NULL),
  ('school_name', 'Smt. Champi Devi Inter College');

INSERT IGNORE INTO result_subject_config
  (class_no, subject_key, subject_name, display_order, monthly_max, half_yearly_max, annual_max)
SELECT c.class_no, s.subject_key, s.subject_name, s.display_order, 20, s.half_max, s.half_max
FROM (
  SELECT 6 AS class_no UNION SELECT 7 UNION SELECT 8
) c
CROSS JOIN (
  SELECT 'hindi' AS subject_key, 'Hindi' AS subject_name, 1 AS display_order, 100 AS half_max
  UNION ALL SELECT 'mathematics', 'Mathematics', 2, 100
  UNION ALL SELECT 'sanskrit', 'Sanskrit', 3, 50
  UNION ALL SELECT 'english', 'English', 4, 50
  UNION ALL SELECT 'science', 'Science', 5, 50
  UNION ALL SELECT 'social_science', 'Social Science', 6, 100
  UNION ALL SELECT 'computer', 'Computer', 7, 50
  UNION ALL SELECT 'general_knowledge', 'General Knowledge', 8, 50
  UNION ALL SELECT 'sports', 'Sports and Physical Education', 9, 50
  UNION ALL SELECT 'art', 'Art', 10, 50
) s;

-- ---------------------------------------------------------------------
-- 7. Audit Logs
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS activity_logs (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  admin_id INT UNSIGNED NULL,
  action VARCHAR(80) NOT NULL,
  entity VARCHAR(80) NOT NULL,
  entity_id INT UNSIGNED NULL,
  message VARCHAR(255) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_activity_created (created_at),
  KEY idx_activity_admin (admin_id),
  CONSTRAINT fk_activity_admin
    FOREIGN KEY (admin_id) REFERENCES admins (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 8. Safe Idempotent Upgrades for Existing Databases
-- ---------------------------------------------------------------------
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'teachers' AND column_name = 'short_name') = 0,
  'ALTER TABLE teachers ADD COLUMN short_name VARCHAR(40) NULL AFTER name', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'teachers' AND column_name = 'teacher_code') = 0,
  'ALTER TABLE teachers ADD COLUMN teacher_code VARCHAR(40) NULL AFTER short_name', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'teachers' AND column_name = 'availability_notes') = 0,
  'ALTER TABLE teachers ADD COLUMN availability_notes TEXT NULL AFTER bio', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'classes' AND column_name = 'capacity') = 0,
  'ALTER TABLE classes ADD COLUMN capacity INT UNSIGNED NULL AFTER room', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'classes' AND column_name = 'category') = 0,
  'ALTER TABLE classes ADD COLUMN category VARCHAR(40) NULL AFTER capacity', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'subjects' AND column_name = 'category') = 0,
  'ALTER TABLE subjects ADD COLUMN category VARCHAR(80) NULL AFTER weekly_periods', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'rooms' AND column_name = 'building') = 0,
  'ALTER TABLE rooms ADD COLUMN building VARCHAR(80) NULL AFTER room_type', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'rooms' AND column_name = 'capacity') = 0,
  'ALTER TABLE rooms ADD COLUMN capacity INT UNSIGNED NULL AFTER building', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'time_slots' AND column_name = 'academic_year') = 0,
  'ALTER TABLE time_slots ADD COLUMN academic_year VARCHAR(20) NULL AFTER id', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'students' AND column_name = 'normalized_name') = 0,
  'ALTER TABLE students ADD COLUMN normalized_name VARCHAR(160) NULL AFTER student_name', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'students' AND column_name = 'normalized_roll_no') = 0,
  'ALTER TABLE students ADD COLUMN normalized_roll_no VARCHAR(40) NULL AFTER roll_no', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'students' AND column_name = 'normalized_class_label') = 0,
  'ALTER TABLE students ADD COLUMN normalized_class_label VARCHAR(40) NULL AFTER class_label', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'students' AND column_name = 'normalized_session') = 0,
  'ALTER TABLE students ADD COLUMN normalized_session VARCHAR(20) NULL AFTER session', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'students' AND column_name = 'import_source') = 0,
  'ALTER TABLE students ADD COLUMN import_source VARCHAR(80) NOT NULL DEFAULT ''LEGACY'' AFTER session', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'result_subjects' AND column_name = 'source_sheet') = 0,
  'ALTER TABLE result_subjects ADD COLUMN source_sheet VARCHAR(255) NULL AFTER grade', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

UPDATE students
SET normalized_name = LOWER(TRIM(student_name)),
    normalized_roll_no = LOWER(TRIM(roll_no)),
    normalized_class_label = LOWER(TRIM(class_label)),
    normalized_session = LOWER(TRIM(session))
WHERE normalized_name IS NULL
   OR normalized_roll_no IS NULL
   OR normalized_class_label IS NULL
   OR normalized_session IS NULL;

SET @sql = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'students' AND index_name = 'idx_students_result_lookup') = 0,
  'ALTER TABLE students ADD KEY idx_students_result_lookup (normalized_roll_no, normalized_class_label, normalized_session, normalized_name)', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'students' AND index_name = 'uq_student_register_class_session') > 0,
  'ALTER TABLE students DROP INDEX uq_student_register_class_session', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'students' AND index_name = 'uq_student_roll_session') > 0,
  'ALTER TABLE students DROP INDEX uq_student_roll_session', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'students' AND index_name = 'uq_student_roll_class_session_source') = 0,
  'ALTER TABLE students ADD UNIQUE KEY uq_student_roll_class_session_source (roll_no, class_label, session, import_source)', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
