-- =====================================================================
-- Smt. Champi Devi Inter College (CDIC)
-- COMPLETE CONSOLIDATED DATABASE SCHEMA & SEED DATA (MySQL 8 / InnoDB)
-- =====================================================================
-- This single file combines:
--   1. Core schema (database/schema.sql)
--   2. Dynamic timetable tables & columns (lib/timetable-schema.ts)
--   3. All SQL migrations (database/migrations/*.sql)
--   4. Essential configuration + development seed data (database/seed.sql)
--
-- USAGE:
--   - Safe to run on a fresh database.
--   - Every table uses CREATE TABLE IF NOT EXISTS.
--   - Configuration rows use INSERT IGNORE / ON DUPLICATE KEY UPDATE.
--   - Sample / demo data sections are clearly marked with comments.
-- =====================================================================

CREATE DATABASE IF NOT EXISTS cdic
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE cdic;

SET NAMES utf8mb4;


-- =====================================================================
-- SECTION 1: AUTHENTICATION & GLOBAL SETTINGS
-- =====================================================================

-- Admin user accounts for the /admin panel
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

-- Key-value store for school-wide settings (e.g. school_name, academic_year)
CREATE TABLE IF NOT EXISTS settings (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  setting_key VARCHAR(120) NOT NULL,
  setting_value TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_settings_key (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- =====================================================================
-- SECTION 2: ACADEMIC STRUCTURE (YEARS, TEACHERS, CLASSES, SUBJECTS)
-- =====================================================================

-- Academic year master list (e.g. 2025-26)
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

-- Faculty and support staff directory (includes timetable metadata columns)
CREATE TABLE IF NOT EXISTS teachers (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(160) NOT NULL,
  designation VARCHAR(160) NOT NULL,
  department VARCHAR(160) NULL,
  subject VARCHAR(160) NULL,
  qualification VARCHAR(255) NULL,
  experience VARCHAR(80) NULL,
  email VARCHAR(190) NULL,
  phone VARCHAR(40) NULL,
  image VARCHAR(255) NULL,
  bio TEXT NULL,
  staff_type ENUM('TEACHER', 'SUPPORT') NOT NULL DEFAULT 'TEACHER',
  status ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  display_order INT NOT NULL DEFAULT 0,
  short_name VARCHAR(40) NULL,
  teacher_code VARCHAR(40) NULL,
  availability_notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_teachers_status (status),
  KEY idx_teachers_name (name),
  KEY idx_teachers_type (staff_type),
  KEY idx_teachers_order (display_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- School classes and sections per academic year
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

-- Subjects assigned to classes and teachers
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

-- Student batches/groups within a class (renamed from `groups` because GROUPS is reserved in MySQL 8)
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

-- Classrooms and labs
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

-- Bell schedule / daily period slots (prayer, periods, breaks, lunch)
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


-- =====================================================================
-- SECTION 3: TIMETABLE & SCHEDULING TABLES
-- =====================================================================

-- Legacy / simple period-based weekly timetable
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

-- Slot-based timetable entries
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

-- Teacher <-> Subject mapping (used by timetable builder)
CREATE TABLE IF NOT EXISTS teacher_subjects (
  teacher_id INT UNSIGNED NOT NULL,
  subject_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (teacher_id, subject_id),
  KEY idx_teacher_subjects_subject (subject_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Class group <-> Subject mapping
CREATE TABLE IF NOT EXISTS group_subjects (
  group_id INT UNSIGNED NOT NULL,
  subject_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (group_id, subject_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Teacher weekly availability slots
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

-- Timetable draft / published / archived versions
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

-- Timetable cell groups (within a version, class, day, time_slot)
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

-- Assignments inside a schedule_group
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

-- Many-to-many teachers assigned to a schedule_assignment
CREATE TABLE IF NOT EXISTS schedule_assignment_teachers (
  assignment_id INT UNSIGNED NOT NULL,
  teacher_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (assignment_id, teacher_id),
  KEY idx_sat_teacher (teacher_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Audit log for timetable changes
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


-- =====================================================================
-- SECTION 4: PUBLIC WEBSITE CONTENT (GALLERY, BLOGS, EVENTS, ETC.)
-- =====================================================================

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


-- =====================================================================
-- SECTION 5: STUDENT RESULTS SYSTEM (CURRENT BATCHED SYSTEM)
-- Used by /admin/results, /api/admin/results/*, and /api/results/*
-- =====================================================================

-- Academic sessions available for results (e.g. '2024-25', '2025-26')
CREATE TABLE IF NOT EXISTS result_sessions (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(9) NOT NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_result_session_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Publication boundary per (session, class_no); unpublished by default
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
    FOREIGN KEY (session) REFERENCES result_sessions (name)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_result_batch_admin
    FOREIGN KEY (uploaded_by) REFERENCES admins (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Subject list and maximum marks configured per class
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

-- Student result summary records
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
    REFERENCES result_batches (id, session, class_no)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Subject-wise marks per student and exam type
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
    FOREIGN KEY (student_id) REFERENCES result_students (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Global result calculation settings (pass %, min subject %, school name)
CREATE TABLE IF NOT EXISTS result_settings (
  setting_key VARCHAR(80) NOT NULL,
  setting_value VARCHAR(255) NULL,
  PRIMARY KEY (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- =====================================================================
-- SECTION 6: LEGACY STUDENTS & RESULTS TABLES
-- Kept for backward compatibility with older routes/scripts
-- =====================================================================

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


-- =====================================================================
-- SECTION 7: ADMIN ACTIVITY AUDIT LOGS
-- =====================================================================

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


-- =====================================================================
-- SECTION 8: ESSENTIAL CONFIGURATION DATA (SAFE TO RE-RUN)
-- =====================================================================

-- Default development admin account
-- Email:    admin@champidevi.local
-- Password: Admin@12345  (Change this immediately in production!)
INSERT INTO admins (name, email, password_hash, role, status)
VALUES (
  'School Administrator',
  'admin@champidevi.local',
  '$2b$12$yUwwkGakxfbB0inx2wc4.O9kASB.8PTGN8jZ13W8jY52Fc/u3dZWK',
  'ADMIN',
  'ACTIVE'
)
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- Default global school settings
INSERT INTO settings (setting_key, setting_value) VALUES
  ('school_name', 'Smt. Champi Devi Inter College'),
  ('academic_year', '2025-26')
ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value);

-- Default result sessions
INSERT IGNORE INTO result_sessions (name, active) VALUES
  ('2024-25', 1),
  ('2025-26', 1);

-- Default result calculation rules
INSERT IGNORE INTO result_settings (setting_key, setting_value) VALUES
  ('pass_percentage', '33'),
  ('min_subject_percentage', NULL),
  ('school_name', 'Smt. Champi Devi Inter College');

-- Subject configuration for Classes 6, 7, and 8 (10 subjects each)
INSERT IGNORE INTO result_subject_config
  (class_no, subject_key, subject_name, display_order, monthly_max, half_yearly_max, annual_max)
SELECT c.class_no, s.subject_key, s.subject_name, s.display_order, 20, s.half_max, s.half_max
FROM (SELECT 6 class_no UNION SELECT 7 UNION SELECT 8) c
CROSS JOIN (
  SELECT 'hindi'             subject_key, 'Hindi'                         subject_name,  1 display_order, 100 half_max UNION ALL
  SELECT 'mathematics',                   'Mathematics',                                 2,               100          UNION ALL
  SELECT 'sanskrit',                      'Sanskrit',                                    3,                50          UNION ALL
  SELECT 'english',                       'English',                                     4,                50          UNION ALL
  SELECT 'science',                       'Science',                                     5,                50          UNION ALL
  SELECT 'social_science',                'Social Science',                              6,               100          UNION ALL
  SELECT 'computer',                      'Computer',                                    7,                50          UNION ALL
  SELECT 'general_knowledge',             'General Knowledge',                           8,                50          UNION ALL
  SELECT 'sports',                        'Sports and Physical Education',               9,                50          UNION ALL
  SELECT 'art',                           'Art',                                        10,                50
) s;


-- =====================================================================
-- SECTION 9: SAMPLE / DEVELOPMENT DATA
-- NOTE: The inserts below populate academic years, rooms, time slots,
-- teachers, classes, subjects, timetable entries, website content, and
-- sample student results. Comment out any block you do not want in
-- production, or run as-is on a fresh local database.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 9.1 Academic Years, Rooms & Daily Time Slots
-- ---------------------------------------------------------------------
INSERT IGNORE INTO academic_years (name, start_date, end_date, status) VALUES
  ('2025-26', '2025-04-01', '2026-03-31', 'ACTIVE');

-- Room IDs on fresh DB: 101=1, 102=2, 201=3, 202=4, 204=5, 301=6, 302=7, 401=8, 402=9
INSERT IGNORE INTO rooms (name, room_type, active) VALUES
  ('101', 'CLASSROOM', 'ACTIVE'),
  ('102', 'CLASSROOM', 'ACTIVE'),
  ('201', 'CLASSROOM', 'ACTIVE'),
  ('202', 'CLASSROOM', 'ACTIVE'),
  ('204', 'CLASSROOM', 'ACTIVE'),
  ('301', 'CLASSROOM', 'ACTIVE'),
  ('302', 'CLASSROOM', 'ACTIVE'),
  ('401', 'CLASSROOM', 'ACTIVE'),
  ('402', 'CLASSROOM', 'ACTIVE');

-- School day bell schedule (Prayer + 8 Periods + Breaks + Lunch)
INSERT INTO time_slots
  (label, start_time, end_time, slot_order, slot_type, is_break, is_lunch, active)
VALUES
  ('Prayer',          '09:30:00', '09:45:00',  1, 'ASSEMBLY', 0, 0, 'ACTIVE'),
  ('Period I',        '09:45:00', '10:30:00',  2, 'REGULAR',  0, 0, 'ACTIVE'),
  ('Period II',       '10:30:00', '11:15:00',  3, 'REGULAR',  0, 0, 'ACTIVE'),
  ('Morning Break',   '11:15:00', '11:20:00',  4, 'BREAK',    1, 0, 'ACTIVE'),
  ('Period III',      '11:20:00', '12:05:00',  5, 'REGULAR',  0, 0, 'ACTIVE'),
  ('Period IV',       '12:05:00', '12:45:00',  6, 'REGULAR',  0, 0, 'ACTIVE'),
  ('Lunch',           '12:45:00', '13:15:00',  7, 'LUNCH',    0, 1, 'ACTIVE'),
  ('Period V',        '13:15:00', '13:55:00',  8, 'REGULAR',  0, 0, 'ACTIVE'),
  ('Period VI',       '13:55:00', '14:35:00',  9, 'REGULAR',  0, 0, 'ACTIVE'),
  ('Afternoon Break', '14:35:00', '14:40:00', 10, 'BREAK',    1, 0, 'ACTIVE'),
  ('Period VII',      '14:40:00', '15:20:00', 11, 'REGULAR',  0, 0, 'ACTIVE'),
  ('Period VIII',     '15:20:00', '15:50:00', 12, 'REGULAR',  0, 0, 'ACTIVE');

-- ---------------------------------------------------------------------
-- 9.2 Teachers, Classes, Subjects & Sample Timetable
-- ---------------------------------------------------------------------
INSERT INTO teachers
  (name, designation, department, subject, qualification, experience, email, phone, image, bio, staff_type, status, display_order)
VALUES
  ('Bhagwati Prasad',         'Principal',                  'Administration', 'Hindi',       'M.A. (Sanskrit), L.T.',       '20+ Years', 'bhagwati@example.com',        NULL, '/teachers/bhagwati-prasad.png',     NULL, 'TEACHER', 'ACTIVE',  1),
  ('Devki Nandan Sharma',     'Vice-Principal',             'Administration', 'SST',         'M.A., I.G.D. (Bombay)',       '18+ Years', 'dnsharma779@gmail.com',       NULL, '/teachers/devki-nandan-sharma.jpeg',NULL, 'TEACHER', 'ACTIVE',  2),
  ('Krishna Murari Upadhyay', 'Lecturer - Mathematics',     'Mathematics',    'Mathematics', 'M.Sc. (Mathematics), B.Ed.',  '12+ Years', 'krishnamurari8532@gmail.com', NULL, '/teachers/krishna-murari.jpeg',     NULL, 'TEACHER', 'ACTIVE',  3),
  ('Vineet Kumar',            'Lecturer - Chemistry',       'Science',        'Chemistry',   'M.Sc. (Chemistry), B.Ed.',    '10+ Years', 'vineetupadhyay2014@gmail.com',NULL, '/teachers/vineet-kumar.jpeg',       NULL, 'TEACHER', 'ACTIVE',  4),
  ('Megh Shyam',              'Lecturer - English',         'Languages',      'English',     'M.A. (English), B.Ed.',       '9+ Years',  'sharmameghshyam6@gmail.com',  NULL, '/teachers/megh-shyam.jpeg',         NULL, 'TEACHER', 'ACTIVE',  5),
  ('Rakesh Kumar',            'Lecturer - History',         'Social Science', 'History',     'M.A., B.Ed.',                 '11+ Years', 'glpathak779@gmail.com',       NULL, '/teachers/rakesh-kumar.jpeg',       NULL, 'TEACHER', 'ACTIVE',  6),
  ('Sandeep Kumar',           'Lecturer - Physics',         'Science',        'Physics',     'M.Sc. (Physics), B.Ed.',      '8+ Years',  'sandeepksharma4243@gmail.com',NULL, '/teachers/sandeep-kumar.jpeg',      NULL, 'TEACHER', 'ACTIVE',  7),
  ('Vineet Sharma',           'Lecturer - English',         'Languages',      'English',     'M.A., B.Ed.',                 '7+ Years',  'vineetsharma1600@gmail.com',  NULL, '/teachers/vineet-sharma.jpeg',      NULL, 'TEACHER', 'ACTIVE',  8),
  ('Vikram Babu',             'Lecturer - Hindi',           'Languages',      'Hindi',       'M.A., B.Ed.',                 '9+ Years',  'vikrambabu101271@gmail.com',  NULL, '/teachers/vikram-babu.jpeg',        NULL, 'TEACHER', 'ACTIVE',  9),
  ('Shivam Varshney',         'Lecturer - Biology',         'Science',        'Biology',     'M.Sc. (Biology), B.Ed.',      '6+ Years',  'mth.shivam20@gmail.com',      NULL, '/teachers/shivam-varshney.jpeg',    NULL, 'TEACHER', 'ACTIVE', 10),
  ('Anil Kumar Kaushik',      'Lecturer - Physics',         'Science',        'Science',     'M.Sc. (Physics)',             '5+ Years',  'pt.akkaushik1997@gmail.com',  NULL, '/teachers/anilkumar-Kaushik.jpeg',  NULL, 'TEACHER', 'ACTIVE', 11),
  ('Dharmvir Sharma',         'Assistant Teacher - Science','Science',        'Mathematics', 'B.Sc., B.Ed.',                '6+ Years',  'dharmvirsharma15@gmail.com',  NULL, '/teachers/SCHOOL.jpg',              NULL, 'TEACHER', 'ACTIVE', 12),
  ('Hemalata Garg',           'Assistant Teacher - Science','Science',        'Science',     'B.Sc.',                       '4+ Years',  'neerajkaushik734@gmail.com',  NULL, '/teachers/hemalata-garg.jpeg',      NULL, 'TEACHER', 'ACTIVE', 13);

-- Class IDs on fresh DB: 1-A=1, 1-B=2, 2-A=3, 2-B=4, 3-A=5, 3-B=6, 4-A=7, 4-B=8, 10-A=9
INSERT IGNORE INTO classes (class_name, section, academic_year, class_teacher_id, room, status) VALUES
  ('1',  'A', '2025-26', 3,  '101', 'ACTIVE'),
  ('1',  'B', '2025-26', 5,  '102', 'ACTIVE'),
  ('2',  'A', '2025-26', 6,  '201', 'ACTIVE'),
  ('2',  'B', '2025-26', 8,  '202', 'ACTIVE'),
  ('3',  'A', '2025-26', 7,  '301', 'ACTIVE'),
  ('3',  'B', '2025-26', 10, '302', 'ACTIVE'),
  ('4',  'A', '2025-26', 4,  '401', 'ACTIVE'),
  ('4',  'B', '2025-26', 11, '402', 'ACTIVE'),
  ('10', 'A', '2025-26', 3,  '204', 'ACTIVE');

-- Subject IDs on fresh DB: 1..14
INSERT IGNORE INTO subjects (subject_name, subject_code, class_id, teacher_id, weekly_periods, status) VALUES
  ('Mathematics', 'MATH-1A',  1, 3,  6, 'ACTIVE'),
  ('English',     'ENG-1A',   1, 5,  5, 'ACTIVE'),
  ('Hindi',       'HIN-1A',   1, 9,  5, 'ACTIVE'),
  ('Science',     'SCI-1A',   1, 13, 5, 'ACTIVE'),
  ('Mathematics', 'MATH-1B',  2, 12, 6, 'ACTIVE'),
  ('English',     'ENG-1B',   2, 8,  5, 'ACTIVE'),
  ('Physics',     'PHY-2A',   3, 7,  5, 'ACTIVE'),
  ('History',     'HIS-2A',   3, 6,  4, 'ACTIVE'),
  ('Chemistry',   'CHE-2B',   4, 4,  5, 'ACTIVE'),
  ('Biology',     'BIO-3A',   5, 10, 5, 'ACTIVE'),
  ('SST',         'SST-3B',   6, 2,  4, 'ACTIVE'),
  ('Computer',    'COM-4A',   7, 11, 3, 'ACTIVE'),
  ('Mathematics', 'MATH-10A', 9, 3,  6, 'ACTIVE'),
  ('Physics',     'PHY-10A',  9, 7,  5, 'ACTIVE');

-- Sample legacy period-based timetable rows
INSERT INTO schedules
  (teacher_id, class_id, subject_id, day_of_week, period_number, start_time, end_time, room, academic_year, status)
VALUES
  (3,  1, 1,  'Monday',    1, '09:45:00', '10:30:00', '101', '2025-26', 'ACTIVE'),
  (5,  1, 2,  'Monday',    2, '10:30:00', '11:15:00', '101', '2025-26', 'ACTIVE'),
  (9,  1, 3,  'Monday',    3, '11:20:00', '12:05:00', '101', '2025-26', 'ACTIVE'),
  (13, 1, 4,  'Tuesday',   1, '09:45:00', '10:30:00', '101', '2025-26', 'ACTIVE'),
  (3,  1, 1,  'Wednesday', 1, '09:45:00', '10:30:00', '101', '2025-26', 'ACTIVE'),
  (7,  3, 7,  'Monday',    1, '09:45:00', '10:30:00', '201', '2025-26', 'ACTIVE'),
  (6,  3, 8,  'Monday',    2, '10:30:00', '11:15:00', '201', '2025-26', 'ACTIVE'),
  (4,  4, 9,  'Tuesday',   2, '10:30:00', '11:15:00', '202', '2025-26', 'ACTIVE'),
  (10, 5, 10, 'Wednesday', 2, '10:30:00', '11:15:00', '301', '2025-26', 'ACTIVE'),
  (3,  9, 13, 'Monday',    3, '11:20:00', '12:05:00', '204', '2025-26', 'ACTIVE'),
  (7,  9, 14, 'Monday',    4, '12:05:00', '12:45:00', '204', '2025-26', 'ACTIVE'),
  (3,  9, 13, 'Friday',    2, '10:30:00', '11:15:00', '204', '2025-26', 'ACTIVE');

-- Sample slot-based timetable entries (Class 1-A, Monday)
INSERT INTO schedule_entries
  (academic_year_id, class_id, subject_id, teacher_id, room_id, time_slot_id, day_of_week, entry_type, display_label, status)
VALUES
  (1, 1, NULL, NULL, NULL, 1, 'Monday', 'ASSEMBLY', 'Prayer',        'PUBLISHED'),
  (1, 1, 1,    3,    1,    2, 'Monday', 'SUBJECT',  NULL,            'PUBLISHED'),
  (1, 1, 2,    5,    1,    3, 'Monday', 'SUBJECT',  NULL,            'PUBLISHED'),
  (1, 1, NULL, NULL, NULL, 4, 'Monday', 'BREAK',    'Morning Break', 'PUBLISHED'),
  (1, 1, 3,    9,    1,    5, 'Monday', 'SUBJECT',  NULL,            'PUBLISHED'),
  (1, 1, NULL, NULL, NULL, 7, 'Monday', 'LUNCH',    'Lunch',         'PUBLISHED');

-- ---------------------------------------------------------------------
-- 9.3 Public Website Content (Gallery, Blogs, Events, Departments, etc.)
-- ---------------------------------------------------------------------
INSERT INTO gallery (title, description, image, category, event_name, display_order, status) VALUES
  ('Folk Dance Performance',  'Students presenting a folk dance on Annual Day.',       '/images/gallery/school.jpg', 'Cultural Event', 'Annual Cultural Function',  1, 'PUBLISHED'),
  ('Patriotic Song',          'Choir performance during the cultural function.',       '/images/gallery/T2.jpg',     'Cultural Event', 'Annual Cultural Function',  2, 'PUBLISHED'),
  ('Drama Performance',       'Stage drama by senior students.',                       '/images/gallery/school.jpg', 'Cultural Event', 'Annual Cultural Function',  3, 'PUBLISHED'),
  ('Prize Distribution',      'Annual prize distribution ceremony.',                   '/images/gallery/PG9.jpg',    'Cultural Event', 'Annual Cultural Function',  4, 'PUBLISHED'),
  ('Annual Sports Meet',      'Opening ceremony of the sports meet.',                  '/images/gallery/PLA1.jpg',   'Sports',         'Annual Sports Meet',        5, 'PUBLISHED'),
  ('Cricket Tournament',      'Inter-house cricket match.',                            '/images/gallery/PLA1.jpg',   'Sports',         'Annual Sports Meet',        6, 'PUBLISHED'),
  ('Athletics Competition',   'Track events on sports day.',                           '/images/gallery/PG9.jpg',    'Sports',         'Annual Sports Meet',        7, 'PUBLISHED'),
  ('Republic Day Celebration','Flag hoisting and cultural programme.',                 '/images/gallery/PG9.jpg',    'Celebration',    'Republic Day',              8, 'PUBLISHED'),
  ('Independence Day',        'Independence Day assembly.',                            '/images/gallery/PG9.jpg',    'Celebration',    'Independence Day',          9, 'PUBLISHED'),
  ('Science Exhibition',      'Student science models and experiments.',               '/images/gallery/PG9.jpg',    'Academic',       'Science Exhibition',       10, 'PUBLISHED'),
  ('Campus View',             'School campus photograph.',                             '/images/gallery/PG9.jpg',    'Campus',         'Campus Life',              11, 'PUBLISHED');

INSERT IGNORE INTO blogs
  (title, slug, excerpt, content, featured_image, author, category, status, published_at, seo_title, seo_description)
VALUES
  (
    'How Modern Education Builds Better Future',
    'how-modern-education-builds-better-future',
    'Discover innovative learning methods and how students gain confidence through practical education.',
    '<p>Modern classrooms combine practical work, digital tools and mentoring so students can apply what they learn.</p><p>At Smt. Champi Devi Inter College we emphasise hands-on labs, extra classes and character building.</p>',
    '/school.jpg',
    'Admin',
    'Education',
    'PUBLISHED',
    '2026-02-12 10:00:00',
    'How Modern Education Builds Better Future',
    'Innovative learning methods at Champi Devi Inter College.'
  ),
  (
    'Why Students Need Creative Learning',
    'why-students-need-creative-learning',
    'Interactive activities improve understanding and make learning enjoyable.',
    '<p>Creative learning helps students remember concepts and build confidence on stage and in class.</p>',
    '/images/gallery/PG9.jpg',
    'Admin',
    'Learning',
    'PUBLISHED',
    '2026-02-16 10:00:00',
    'Why Students Need Creative Learning',
    'Creative learning at Champi Devi Inter College.'
  ),
  (
    'Building Leadership In School Life',
    'building-leadership-in-school-life',
    'Student development through events, teamwork and practical activities.',
    '<p>Sports, cultural events and classroom responsibilities help students become leaders.</p>',
    '/images/gallery/PLA1.jpg',
    'Admin',
    'Student Life',
    'PUBLISHED',
    '2026-02-22 10:00:00',
    'Building Leadership In School Life',
    'Leadership development at Champi Devi Inter College.'
  );

INSERT INTO events (title, description, event_date, start_time, end_time, location, image, status) VALUES
  ('Annual Sports Meet',       'Athletics, cricket, volleyball and team games.',             '2026-11-20', '08:00:00', '16:00:00', 'School Ground',     '/images/gallery/PLA1.jpg', 'PUBLISHED'),
  ('Annual Cultural Function', 'Folk dance, drama and music performances by students.',      '2026-12-15', '10:00:00', '16:00:00', 'School Auditorium', '/images/gallery/PG9.jpg',  'PUBLISHED'),
  ('Science Exhibition',       'Student projects from Physics, Chemistry and Biology labs.', '2027-01-18', '09:00:00', '13:00:00', 'Science Block',     '/images/gallery/PG9.jpg',  'PUBLISHED');

INSERT IGNORE INTO departments (name, slug, description, hero_image, icon_name, color, extra_json, status, display_order) VALUES
  ('Computer Lab',   'computer-lab', 'Modern computer laboratory equipped with the latest systems, high-speed internet and practical learning environment.', '/department/computer/com-lab-2.jpg', 'MonitorSmartphone', '#DF6525',
    JSON_OBJECT('facilities', JSON_ARRAY('Computer Lab','High Speed Internet','Projector','Digital Classroom','Air Conditioned Lab','Practical Sessions')), 'ACTIVE', 1),
  ('Library',        'library',      'A quiet learning space with books and reference material for students.', '/department/library/banner.jpg', 'Library', '#2563EB',
    JSON_OBJECT('facilities', JSON_ARRAY()), 'ACTIVE', 2),
  ('Science Lab',    'science-lab',  'Practical science learning through experiments and observation.', '/department/science/banner.jpg', 'FlaskConical', '#16A34A',
    JSON_OBJECT('facilities', JSON_ARRAY()), 'ACTIVE', 3),
  ('Math Lab',       'math-lab',     'Activity-based mathematics learning.', '/department/math/banner.jpg', 'Calculator', '#7C3AED',
    JSON_OBJECT('facilities', JSON_ARRAY()), 'ACTIVE', 4),
  ('Games & Sports', 'games-sports', 'Sports facilities that build teamwork, fitness and discipline.', '/department/sports/banner.jpg', 'Trophy', '#DC2626',
    JSON_OBJECT('facilities', JSON_ARRAY()), 'ACTIVE', 5);

INSERT IGNORE INTO facilities (name, slug, description, image, features, extra_json, status, display_order) VALUES
  ('Spiritual Tour',     'spiritual-tour',     'Annual value-based spiritual tours in collaboration with ISKCON Vrindavan for moral science and character building.', '/why/scho.png',
    JSON_ARRAY('Educational visits','Cultural experiences','Spiritual learning','Real-world exploration'),
    JSON_OBJECT('contentImage','/why/scho1.png','label','Explore & Learn','heading','Learning Beyond The Classroom'), 'ACTIVE', 1),
  ('Certified Teachers', 'certified-teachers', 'Dedicated certified lecturers providing personalized academic attention.', '/why/digi1.png',
    JSON_ARRAY('Qualified and experienced educators','Student-focused teaching approach','Academic guidance and mentorship','Supportive classroom environment'),
    JSON_OBJECT('contentImage','/why/ext-class.png','label','Our Educators','heading','Inspiring Students To Achieve More'), 'ACTIVE', 2),
  ('English Speaking',   'english-speaking',   'English speaking and personality development sessions for rural students.', '/why/spo.png',
    JSON_ARRAY('Improved communication skills','Better vocabulary','Better pronunciation','Increased speaking confidence'),
    JSON_OBJECT('contentImage','/why/spo1.png','label','Communication Skills','heading','Speak With Confidence'), 'ACTIVE', 3),
  ('Extra Classes',      'extra-classes',      'Regular extra classes to support students preparing for board exams.', '/why/ext-class.png',
    JSON_ARRAY('Extra support for difficult subjects','Concept clarification','Additional practice sessions','Academic performance improvement'),
    JSON_OBJECT('contentImage','/why/sc4.jpg','label','Academic Support','heading','Helping Students Learn Better'), 'ACTIVE', 4),
  ('Scholarship',        'scholarship',        'Scholarship opportunities for talented and hardworking students.', '/why/scho.png',
    JSON_ARRAY('Encourages academic excellence','Supports deserving students','Motivates students to achieve higher goals','Helps support quality education'),
    JSON_OBJECT('contentImage','/why/scho2.png','label','Scholarship Program','heading','Rewarding Talent & Hard Work'), 'ACTIVE', 5);

INSERT IGNORE INTO laboratories (name, slug, description, images, facilities, extra_json, status, display_order) VALUES
  ('Physics Lab',   'physics-lab',   'Practical knowledge of mechanics, electricity, optics and magnetism.',
    JSON_ARRAY('/labs/physics/phy-2.png','/labs/physics/physics-1.jpg'),
    JSON_ARRAY('Modern Physics Equipment','Electricity Experiments','Optics Practical','Measurement Instruments'),
    JSON_OBJECT('shortTitle','Physics Laboratory','icon','Atom'), 'ACTIVE', 1),
  ('Chemistry Lab', 'chemistry-lab', 'Fully equipped chemistry laboratory for reactions, observation and safe practical work.',
    JSON_ARRAY('/labs/chemistry/chem1.png'),
    JSON_ARRAY('Chemical Reactions','Laboratory Safety','Glassware Practice','Scientific Observation'),
    JSON_OBJECT('shortTitle','Chemistry Laboratory','icon','FlaskConical'), 'ACTIVE', 2),
  ('Biology Lab',   'biology-lab',   'Hands-on biology practicals with specimens and microscopes.',
    JSON_ARRAY('/labs/biology/bio1.png'),
    JSON_ARRAY('Microscopes','Specimens','Practical Observation'),
    JSON_OBJECT('shortTitle','Biology Laboratory','icon','Microscope'), 'ACTIVE', 3);

-- ---------------------------------------------------------------------
-- 9.4 Sample Student Results (New Batched System: Classes 6-8)
-- Uncomment this block if you want a pre-published sample student in
-- /admin/results and /student-corner/result.
-- ---------------------------------------------------------------------
/*
INSERT IGNORE INTO result_batches
  (session, class_no, is_published, original_filename, total_rows, imported_rows, skipped_rows, uploaded_by)
VALUES
  ('2024-25', 6, 1, 'sample_class_6.xlsx', 1, 1, 0, 1);

INSERT IGNORE INTO result_students
  (batch_id, session, class_no, roll_no, register_no, name, name_normalized,
   father_name, mother_name, dob, monthly_total, half_yearly_total, annual_total,
   grand_total, percentage, result)
SELECT
  rb.id, '2024-25', 6, 601, 'REG-601', 'Aarav Sharma', 'aarav sharma',
  'Rakesh Sharma', 'Sunita Sharma', '2013-01-15', 174.00, 520.00, 540.00,
  1234.00, 82.27, 'PASS'
FROM result_batches rb
WHERE rb.session = '2024-25' AND rb.class_no = 6;

INSERT IGNORE INTO result_marks (student_id, exam_type, subject_key, marks, is_absent)
SELECT rs.id, m.exam_type, m.subject_key, m.marks, 0
FROM result_students rs
CROSS JOIN (
  SELECT 'monthly' exam_type, 'hindi'             subject_key, 18 marks UNION ALL
  SELECT 'monthly',           'mathematics',                   17       UNION ALL
  SELECT 'monthly',           'sanskrit',                      18       UNION ALL
  SELECT 'monthly',           'english',                       16       UNION ALL
  SELECT 'monthly',           'science',                       17       UNION ALL
  SELECT 'monthly',           'social_science',                18       UNION ALL
  SELECT 'monthly',           'computer',                      19       UNION ALL
  SELECT 'monthly',           'general_knowledge',             17       UNION ALL
  SELECT 'monthly',           'sports',                        17       UNION ALL
  SELECT 'monthly',           'art',                           17       UNION ALL
  SELECT 'half_yearly',       'hindi',                         80       UNION ALL
  SELECT 'half_yearly',       'mathematics',                   85       UNION ALL
  SELECT 'half_yearly',       'sanskrit',                      42       UNION ALL
  SELECT 'half_yearly',       'english',                       40       UNION ALL
  SELECT 'half_yearly',       'science',                       43       UNION ALL
  SELECT 'half_yearly',       'social_science',                82       UNION ALL
  SELECT 'half_yearly',       'computer',                      44       UNION ALL
  SELECT 'half_yearly',       'general_knowledge',             36       UNION ALL
  SELECT 'half_yearly',       'sports',                        34       UNION ALL
  SELECT 'half_yearly',       'art',                           34       UNION ALL
  SELECT 'annual',            'hindi',                         82       UNION ALL
  SELECT 'annual',            'mathematics',                   88       UNION ALL
  SELECT 'annual',            'sanskrit',                      44       UNION ALL
  SELECT 'annual',            'english',                       42       UNION ALL
  SELECT 'annual',            'science',                       45       UNION ALL
  SELECT 'annual',            'social_science',                85       UNION ALL
  SELECT 'annual',            'computer',                      45       UNION ALL
  SELECT 'annual',            'general_knowledge',             37       UNION ALL
  SELECT 'annual',            'sports',                        36       UNION ALL
  SELECT 'annual',            'art',                           36
) m
WHERE rs.session = '2024-25' AND rs.class_no = 6 AND rs.roll_no = 601;
*/

-- ---------------------------------------------------------------------
-- 9.5 Sample Legacy Student Results (Old tables: students/results/result_subjects)
-- ---------------------------------------------------------------------
/*
INSERT INTO students
  (student_name, normalized_name, father_name, mother_name, date_of_birth, class_id, class_label,
   normalized_class_label, section, roll_no, normalized_roll_no, registration_no, session, normalized_session, status)
VALUES
  ('Aarav Sharma', 'aarav sharma', 'Rakesh Sharma', 'Sunita Sharma', NULL, 9, '10', '10', 'A', '1001', '1001', NULL, '2025-26', '2025-26', 'ACTIVE'),
  ('Demo Student', 'demo student', 'Demo Father',   'Demo Mother',   '2013-01-15', NULL, '6', '6', NULL, 'DUMMY-601', 'dummy-601', 'DUMMY-REG-601', '2024-25', '2024-25', 'ACTIVE');

INSERT INTO results
  (student_id, session, overall_grade, max_marks, obtain_marks, percentage, result_status)
VALUES
  (1, '2025-26', 'A+',  500,  443, 88.60, 'PASS'),
  (2, '2024-25', NULL, 1500, 1244, 82.93, 'PASS');

INSERT INTO result_subjects (result_id, exam_type, subject, max_marks, obtain_marks, grade) VALUES
  (1, 'ANNUAL', 'English',        100, 90, 'A+'),
  (1, 'ANNUAL', 'Hindi',          100, 82, 'A'),
  (1, 'ANNUAL', 'Mathematics',    100, 98, 'A+'),
  (1, 'ANNUAL', 'Science',        100, 88, 'A'),
  (1, 'ANNUAL', 'Social Science', 100, 85, 'A');
*/

-- ---------------------------------------------------------------------
-- 9.6 Initial Activity Log
-- ---------------------------------------------------------------------
INSERT INTO activity_logs (admin_id, action, entity, entity_id, message) VALUES
  (1, 'SEED', 'system', NULL, 'Consolidated database schema and seed initialized');
