-- =====================================================================
-- Smt. Champi Devi Inter College (CDIC)
-- SINGLE CONSOLIDATED DATABASE FILE (MySQL 8.0+ / InnoDB)
-- =====================================================================
-- This is the ONLY SQL file for the entire project, combining:
--   1. Core schema (auth, settings, academics, timetable, CMS, audit)
--   2. Timetable v2 tables & columns (versions, groups, assignments)
--   3. Batched student results system (Classes 1-12 universal proforma)
--   4. Legacy students/results tables (backward compatibility)
--   5. Safe idempotent schema upgrades for existing databases
--   6. Essential configuration & guarded initial seed data
--
-- USAGE:
--   - Import this single file via phpMyAdmin OR run:
--       mysql -u root < database/full_database.sql
--   - Safe to run on a fresh database OR re-run on an existing database.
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
  half_yearly_practical_max DECIMAL(6,2) NOT NULL DEFAULT 0,
  annual_practical_max DECIMAL(6,2) NOT NULL DEFAULT 0,
  is_aggregate TINYINT(1) NOT NULL DEFAULT 1,
  stream VARCHAR(30) NULL,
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
  stream VARCHAR(30) NULL,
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
  practical_marks DECIMAL(6,2) NULL,
  is_practical_absent TINYINT(1) NOT NULL DEFAULT 0,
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
-- SECTION 8: SAFE IDEMPOTENT SCHEMA UPGRADES (FOR EXISTING DATABASES)
-- Safe to re-run; only adds missing columns/indexes and drops obsolete keys.
-- =====================================================================

-- Teachers timetable metadata columns
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'teachers' AND column_name = 'short_name') = 0,
  'ALTER TABLE teachers ADD COLUMN short_name VARCHAR(40) NULL AFTER name', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'teachers' AND column_name = 'teacher_code') = 0,
  'ALTER TABLE teachers ADD COLUMN teacher_code VARCHAR(40) NULL AFTER short_name', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'teachers' AND column_name = 'availability_notes') = 0,
  'ALTER TABLE teachers ADD COLUMN availability_notes TEXT NULL AFTER bio', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Classes columns & obsolete index cleanup
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'classes' AND column_name = 'capacity') = 0,
  'ALTER TABLE classes ADD COLUMN capacity INT UNSIGNED NULL AFTER room', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'classes' AND column_name = 'category') = 0,
  'ALTER TABLE classes ADD COLUMN category VARCHAR(40) NULL AFTER capacity', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'classes' AND index_name = 'uq_class_section_year') > 0,
  'ALTER TABLE classes DROP INDEX uq_class_section_year', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Subjects column & obsolete index cleanup
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'subjects' AND column_name = 'category') = 0,
  'ALTER TABLE subjects ADD COLUMN category VARCHAR(80) NULL AFTER weekly_periods', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'subjects' AND index_name = 'uq_subject_code_class') > 0,
  'ALTER TABLE subjects DROP INDEX uq_subject_code_class', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Rooms, time_slots, schedules & schedule_assignments upgrades
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'rooms' AND column_name = 'building') = 0,
  'ALTER TABLE rooms ADD COLUMN building VARCHAR(80) NULL AFTER room_type', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'rooms' AND column_name = 'capacity') = 0,
  'ALTER TABLE rooms ADD COLUMN capacity INT UNSIGNED NULL AFTER building', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'time_slots' AND column_name = 'academic_year') = 0,
  'ALTER TABLE time_slots ADD COLUMN academic_year VARCHAR(20) NULL AFTER id', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'schedule_assignments' AND column_name = 'assignment_type') = 0,
  'ALTER TABLE schedule_assignments ADD COLUMN assignment_type ENUM(''theory'', ''practical'') NOT NULL DEFAULT ''theory'' AFTER subject_id', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
ALTER TABLE schedules MODIFY COLUMN day_of_week ENUM('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday') NOT NULL;

-- Legacy students/results/result_subjects upgrades
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'students' AND column_name = 'date_of_birth') = 0,
  'ALTER TABLE students ADD COLUMN date_of_birth DATE NULL AFTER mother_name', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'students' AND column_name = 'registration_no') = 0,
  'ALTER TABLE students ADD COLUMN registration_no VARCHAR(40) NULL AFTER roll_no', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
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
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'results' AND column_name = 'max_marks') = 0,
  'ALTER TABLE results ADD COLUMN max_marks INT UNSIGNED NULL AFTER overall_grade', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'results' AND column_name = 'obtain_marks') = 0,
  'ALTER TABLE results ADD COLUMN obtain_marks INT UNSIGNED NULL AFTER max_marks', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'results' AND column_name = 'percentage') = 0,
  'ALTER TABLE results ADD COLUMN percentage DECIMAL(5,2) NULL AFTER obtain_marks', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'result_subjects' AND column_name = 'exam_type') = 0,
  'ALTER TABLE result_subjects ADD COLUMN exam_type ENUM(''MONTHLY'',''HALF_YEARLY'',''ANNUAL'') NOT NULL DEFAULT ''ANNUAL'' AFTER result_id', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'result_subjects' AND column_name = 'source_sheet') = 0,
  'ALTER TABLE result_subjects ADD COLUMN source_sheet VARCHAR(255) NULL AFTER grade', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
ALTER TABLE result_subjects MODIFY COLUMN obtain_marks INT NULL DEFAULT NULL;

UPDATE students
SET normalized_name = LOWER(TRIM(student_name)),
    normalized_roll_no = LOWER(TRIM(roll_no)),
    normalized_class_label = LOWER(TRIM(class_label)),
    normalized_session = LOWER(TRIM(session))
WHERE normalized_name IS NULL
   OR normalized_roll_no IS NULL
   OR normalized_class_label IS NULL
   OR normalized_session IS NULL;

SET @sql = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'students' AND index_name = 'idx_students_registration_no') = 0,
  'ALTER TABLE students ADD KEY idx_students_registration_no (registration_no)', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'students' AND index_name = 'idx_students_result_lookup') = 0,
  'ALTER TABLE students ADD KEY idx_students_result_lookup (normalized_roll_no, normalized_class_label, normalized_session, normalized_name)', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'result_subjects' AND index_name = 'idx_result_subjects_exam') = 0,
  'ALTER TABLE result_subjects ADD KEY idx_result_subjects_exam (result_id, exam_type)', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'students' AND index_name = 'uq_student_register_class_session') > 0,
  'ALTER TABLE students DROP INDEX uq_student_register_class_session', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'students' AND index_name = 'uq_student_roll_session') > 0,
  'ALTER TABLE students DROP INDEX uq_student_roll_session', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'students' AND index_name = 'uq_student_roll_class_session_source') = 0,
  'ALTER TABLE students ADD UNIQUE KEY uq_student_roll_class_session_source (roll_no, class_label, session, import_source)', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Class 9 & Class 11 marksheet schema upgrades
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'result_subject_config' AND column_name = 'half_yearly_practical_max') = 0,
  'ALTER TABLE result_subject_config ADD COLUMN half_yearly_practical_max DECIMAL(6,2) NOT NULL DEFAULT 0 AFTER annual_max', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'result_subject_config' AND column_name = 'annual_practical_max') = 0,
  'ALTER TABLE result_subject_config ADD COLUMN annual_practical_max DECIMAL(6,2) NOT NULL DEFAULT 0 AFTER half_yearly_practical_max', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'result_subject_config' AND column_name = 'is_aggregate') = 0,
  'ALTER TABLE result_subject_config ADD COLUMN is_aggregate TINYINT(1) NOT NULL DEFAULT 1 AFTER annual_practical_max', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'result_subject_config' AND column_name = 'stream') = 0,
  'ALTER TABLE result_subject_config ADD COLUMN stream VARCHAR(30) NULL AFTER is_aggregate', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'result_students' AND column_name = 'stream') = 0,
  'ALTER TABLE result_students ADD COLUMN stream VARCHAR(30) NULL AFTER class_no', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'result_marks' AND column_name = 'practical_marks') = 0,
  'ALTER TABLE result_marks ADD COLUMN practical_marks DECIMAL(6,2) NULL AFTER is_absent', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'result_marks' AND column_name = 'is_practical_absent') = 0,
  'ALTER TABLE result_marks ADD COLUMN is_practical_absent TINYINT(1) NOT NULL DEFAULT 0 AFTER practical_marks', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;


-- =====================================================================
-- SECTION 9: ESSENTIAL CONFIGURATION DATA (SAFE TO RE-RUN)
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

-- Subject configuration for Classes 1-8, 10, 12 (unified 10-subject proforma)
INSERT IGNORE INTO result_subject_config
  (class_no, subject_key, subject_name, display_order, monthly_max, half_yearly_max, annual_max)
SELECT c.class_no, s.subject_key, s.subject_name, s.display_order, 20, s.half_max, s.half_max
FROM (
  SELECT 1 class_no UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5 UNION SELECT 6
  UNION SELECT 7 UNION SELECT 8 UNION SELECT 10 UNION SELECT 12
) c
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

-- Class 9 subject configuration (6 subjects: Half-Yearly 70 + Internal Assessment 30 + Annual 70 = 170, Total 1020)
DELETE FROM result_subject_config
WHERE class_no = 9
  AND NOT EXISTS (SELECT 1 FROM result_subject_config r9 WHERE r9.class_no = 9 AND r9.subject_key = 'math_home_science');

INSERT IGNORE INTO result_subject_config
  (class_no, subject_key, subject_name, display_order, monthly_max, half_yearly_max, annual_max, half_yearly_practical_max, annual_practical_max, is_aggregate, stream)
VALUES
  (9, 'hindi',             'Hindi',             1, 30, 70, 70, 0, 0, 1, NULL),
  (9, 'english',           'English',           2, 30, 70, 70, 0, 0, 1, NULL),
  (9, 'math_home_science', 'Math/Home Science', 3, 30, 70, 70, 0, 0, 1, NULL),
  (9, 'social_science',    'Social Science',    4, 30, 70, 70, 0, 0, 1, NULL),
  (9, 'science',           'Science',           5, 30, 70, 70, 0, 0, 1, NULL),
  (9, 'art',               'Art',               6, 30, 70, 70, 0, 0, 1, NULL);

-- Class 11 subject configuration (Science & Arts streams + Theory/Practical + Moral/Sports outside 1000 total)
DELETE FROM result_subject_config
WHERE class_no = 11
  AND NOT EXISTS (SELECT 1 FROM result_subject_config r11 WHERE r11.class_no = 11 AND r11.subject_key = 'physics');

INSERT IGNORE INTO result_subject_config
  (class_no, subject_key, subject_name, display_order, monthly_max, half_yearly_max, annual_max, half_yearly_practical_max, annual_practical_max, is_aggregate, stream)
VALUES
  (11, 'hindi',        'Hindi',                              1, 0, 100, 100,  0,  0, 1, 'common'),
  (11, 'english',      'English',                            2, 0, 100, 100,  0,  0, 1, 'common'),
  (11, 'physics',      'Physics',                            3, 0, 100, 100, 30, 30, 1, 'science'),
  (11, 'chemistry',    'Chemistry',                          4, 0, 100, 100, 30, 30, 1, 'science'),
  (11, 'mathematics',  'Mathematics',                        5, 0, 100, 100,  0,  0, 1, 'science_math'),
  (11, 'biology',      'Biology',                            6, 0, 100, 100, 30, 30, 1, 'science_bio'),
  (11, 'sociology',    'Sociology',                          7, 0, 100, 100,  0,  0, 1, 'arts'),
  (11, 'home_science', 'Home Science',                       8, 0, 100, 100, 30, 30, 1, 'arts'),
  (11, 'art',          'Art',                                9, 0, 100, 100,  0,  0, 1, 'arts'),
  (11, 'naitik_khel',  'Moral, Sports & Physical Education', 10, 0, 100, 100, 30, 30, 0, 'common');


-- =====================================================================
-- SECTION 10: INITIAL / DEVELOPMENT SEED DATA (SAFE TO RE-RUN)
-- NOTE: Populates initial academic years, rooms, time slots, teachers,
-- classes, subjects, timetable entries, and website content ONLY if those
-- tables are empty, so re-importing this file never creates duplicates.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 10.1 Academic Years, Rooms & Daily Time Slots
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
SELECT label, start_time, end_time, slot_order, slot_type, is_break, is_lunch, active
FROM (
  SELECT 'Prayer' AS label, '09:30:00' AS start_time, '09:45:00' AS end_time, 1 AS slot_order, 'ASSEMBLY' AS slot_type, 0 AS is_break, 0 AS is_lunch, 'ACTIVE' AS active UNION ALL
  SELECT 'Period I',        '09:45:00', '10:30:00',  2, 'REGULAR',  0, 0, 'ACTIVE' UNION ALL
  SELECT 'Period II',       '10:30:00', '11:15:00',  3, 'REGULAR',  0, 0, 'ACTIVE' UNION ALL
  SELECT 'Morning Break',   '11:15:00', '11:20:00',  4, 'BREAK',    1, 0, 'ACTIVE' UNION ALL
  SELECT 'Period III',      '11:20:00', '12:05:00',  5, 'REGULAR',  0, 0, 'ACTIVE' UNION ALL
  SELECT 'Period IV',       '12:05:00', '12:45:00',  6, 'REGULAR',  0, 0, 'ACTIVE' UNION ALL
  SELECT 'Lunch',           '12:45:00', '13:15:00',  7, 'LUNCH',    0, 1, 'ACTIVE' UNION ALL
  SELECT 'Period V',        '13:15:00', '13:55:00',  8, 'REGULAR',  0, 0, 'ACTIVE' UNION ALL
  SELECT 'Period VI',       '13:55:00', '14:35:00',  9, 'REGULAR',  0, 0, 'ACTIVE' UNION ALL
  SELECT 'Afternoon Break', '14:35:00', '14:40:00', 10, 'BREAK',    1, 0, 'ACTIVE' UNION ALL
  SELECT 'Period VII',      '14:40:00', '15:20:00', 11, 'REGULAR',  0, 0, 'ACTIVE' UNION ALL
  SELECT 'Period VIII',     '15:20:00', '15:50:00', 12, 'REGULAR',  0, 0, 'ACTIVE'
) AS seed_slots
WHERE NOT EXISTS (SELECT 1 FROM time_slots);

-- ---------------------------------------------------------------------
-- 10.2 Teachers, Classes, Subjects & Sample Timetable
-- ---------------------------------------------------------------------
INSERT INTO teachers
  (name, designation, department, subject, qualification, experience, email, phone, image, bio, staff_type, status, display_order)
SELECT name, designation, department, subject, qualification, experience, email, phone, image, bio, staff_type, status, display_order
FROM (
  SELECT 'Bhagwati Prasad' AS name, 'Principal' AS designation, 'Administration' AS department, 'Hindi' AS subject, 'M.A. (Sanskrit), L.T.' AS qualification, '20+ Years' AS experience, 'bhagwati@example.com' AS email, NULL AS phone, '/teachers/bhagwati-prasad.png' AS image, NULL AS bio, 'TEACHER' AS staff_type, 'ACTIVE' AS status, 1 AS display_order UNION ALL
  SELECT 'Devki Nandan Sharma',     'Vice-Principal',             'Administration', 'SST',         'M.A., I.G.D. (Bombay)',       '18+ Years', 'dnsharma779@gmail.com',       NULL, '/teachers/devki-nandan-sharma.jpeg',NULL, 'TEACHER', 'ACTIVE',  2 UNION ALL
  SELECT 'Krishna Murari Upadhyay', 'Lecturer - Mathematics',     'Mathematics',    'Mathematics', 'M.Sc. (Mathematics), B.Ed.',  '12+ Years', 'krishnamurari8532@gmail.com', NULL, '/teachers/krishna-murari.jpeg',     NULL, 'TEACHER', 'ACTIVE',  3 UNION ALL
  SELECT 'Vineet Kumar',            'Lecturer - Chemistry',       'Science',        'Chemistry',   'M.Sc. (Chemistry), B.Ed.',    '10+ Years', 'vineetupadhyay2014@gmail.com',NULL, '/teachers/vineet-kumar.jpeg',       NULL, 'TEACHER', 'ACTIVE',  4 UNION ALL
  SELECT 'Megh Shyam',              'Lecturer - English',         'Languages',      'English',     'M.A. (English), B.Ed.',       '9+ Years',  'sharmameghshyam6@gmail.com',  NULL, '/teachers/megh-shyam.jpeg',         NULL, 'TEACHER', 'ACTIVE',  5 UNION ALL
  SELECT 'Rakesh Kumar',            'Lecturer - History',         'Social Science', 'History',     'M.A., B.Ed.',                 '11+ Years', 'glpathak779@gmail.com',       NULL, '/teachers/rakesh-kumar.jpeg',       NULL, 'TEACHER', 'ACTIVE',  6 UNION ALL
  SELECT 'Sandeep Kumar',           'Lecturer - Physics',         'Science',        'Physics',     'M.Sc. (Physics), B.Ed.',      '8+ Years',  'sandeepksharma4243@gmail.com',NULL, '/teachers/sandeep-kumar.jpeg',      NULL, 'TEACHER', 'ACTIVE',  7 UNION ALL
  SELECT 'Vineet Sharma',           'Lecturer - English',         'Languages',      'English',     'M.A., B.Ed.',                 '7+ Years',  'vineetsharma1600@gmail.com',  NULL, '/teachers/vineet-sharma.jpeg',      NULL, 'TEACHER', 'ACTIVE',  8 UNION ALL
  SELECT 'Vikram Babu',             'Lecturer - Hindi',           'Languages',      'Hindi',       'M.A., B.Ed.',                 '9+ Years',  'vikrambabu101271@gmail.com',  NULL, '/teachers/vikram-babu.jpeg',        NULL, 'TEACHER', 'ACTIVE',  9 UNION ALL
  SELECT 'Shivam Varshney',         'Lecturer - Biology',         'Science',        'Biology',     'M.Sc. (Biology), B.Ed.',      '6+ Years',  'mth.shivam20@gmail.com',      NULL, '/teachers/shivam-varshney.jpeg',    NULL, 'TEACHER', 'ACTIVE', 10 UNION ALL
  SELECT 'Anil Kumar Kaushik',      'Lecturer - Physics',         'Science',        'Science',     'M.Sc. (Physics)',             '5+ Years',  'pt.akkaushik1997@gmail.com',  NULL, '/teachers/anilkumar-Kaushik.jpeg',  NULL, 'TEACHER', 'ACTIVE', 11 UNION ALL
  SELECT 'Dharmvir Sharma',         'Assistant Teacher - Science','Science',        'Mathematics', 'B.Sc., B.Ed.',                '6+ Years',  'dharmvirsharma15@gmail.com',  NULL, '/teachers/SCHOOL.jpg',              NULL, 'TEACHER', 'ACTIVE', 12 UNION ALL
  SELECT 'Hemalata Garg',           'Assistant Teacher - Science','Science',        'Science',     'B.Sc.',                       '4+ Years',  'neerajkaushik734@gmail.com',  NULL, '/teachers/hemalata-garg.jpeg',      NULL, 'TEACHER', 'ACTIVE', 13
) AS seed_teachers
WHERE NOT EXISTS (SELECT 1 FROM teachers);

-- Class IDs on fresh DB: 1-A=1, 1-B=2, 2-A=3, 2-B=4, 3-A=5, 3-B=6, 4-A=7, 4-B=8, 10-A=9
INSERT IGNORE INTO classes (class_name, section, academic_year, class_teacher_id, room, status, category) VALUES
  ('1',  'A', '2025-26', 3,  '101', 'ACTIVE', 'PRIMARY'),
  ('1',  'B', '2025-26', 5,  '102', 'ACTIVE', 'PRIMARY'),
  ('2',  'A', '2025-26', 6,  '201', 'ACTIVE', 'PRIMARY'),
  ('2',  'B', '2025-26', 8,  '202', 'ACTIVE', 'PRIMARY'),
  ('3',  'A', '2025-26', 7,  '301', 'ACTIVE', 'PRIMARY'),
  ('3',  'B', '2025-26', 10, '302', 'ACTIVE', 'PRIMARY'),
  ('4',  'A', '2025-26', 4,  '401', 'ACTIVE', 'PRIMARY'),
  ('4',  'B', '2025-26', 11, '402', 'ACTIVE', 'PRIMARY'),
  ('10', 'A', '2025-26', 3,  '204', 'ACTIVE', 'MIDDLE'),
  ('6',  'A', '2025-26', NULL, NULL, 'ACTIVE', 'JUNIOR'),
  ('7',  'A', '2025-26', NULL, NULL, 'ACTIVE', 'JUNIOR'),
  ('8',  'A', '2025-26', NULL, NULL, 'ACTIVE', 'JUNIOR'),
  ('Junior Extra', 'A', '2025-26', NULL, NULL, 'ACTIVE', 'JUNIOR'),
  ('9',  'A', '2025-26', NULL, NULL, 'ACTIVE', 'MIDDLE'),
  ('11', 'A', '2025-26', NULL, NULL, 'ACTIVE', 'SENIOR'),
  ('12', 'A', '2025-26', NULL, NULL, 'ACTIVE', 'SENIOR');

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
SELECT teacher_id, class_id, subject_id, day_of_week, period_number, start_time, end_time, room, academic_year, status
FROM (
  SELECT 3  AS teacher_id, 1 AS class_id, 1  AS subject_id, 'Monday'    AS day_of_week, 1 AS period_number, '09:45:00' AS start_time, '10:30:00' AS end_time, '101' AS room, '2025-26' AS academic_year, 'ACTIVE' AS status UNION ALL
  SELECT 5,  1, 2,  'Monday',    2, '10:30:00', '11:15:00', '101', '2025-26', 'ACTIVE' UNION ALL
  SELECT 9,  1, 3,  'Monday',    3, '11:20:00', '12:05:00', '101', '2025-26', 'ACTIVE' UNION ALL
  SELECT 13, 1, 4,  'Tuesday',   1, '09:45:00', '10:30:00', '101', '2025-26', 'ACTIVE' UNION ALL
  SELECT 3,  1, 1,  'Wednesday', 1, '09:45:00', '10:30:00', '101', '2025-26', 'ACTIVE' UNION ALL
  SELECT 7,  3, 7,  'Monday',    1, '09:45:00', '10:30:00', '201', '2025-26', 'ACTIVE' UNION ALL
  SELECT 6,  3, 8,  'Monday',    2, '10:30:00', '11:15:00', '201', '2025-26', 'ACTIVE' UNION ALL
  SELECT 4,  4, 9,  'Tuesday',   2, '10:30:00', '11:15:00', '202', '2025-26', 'ACTIVE' UNION ALL
  SELECT 10, 5, 10, 'Wednesday', 2, '10:30:00', '11:15:00', '301', '2025-26', 'ACTIVE' UNION ALL
  SELECT 3,  9, 13, 'Monday',    3, '11:20:00', '12:05:00', '204', '2025-26', 'ACTIVE' UNION ALL
  SELECT 7,  9, 14, 'Monday',    4, '12:05:00', '12:45:00', '204', '2025-26', 'ACTIVE' UNION ALL
  SELECT 3,  9, 13, 'Friday',    2, '10:30:00', '11:15:00', '204', '2025-26', 'ACTIVE'
) AS seed_schedules
WHERE NOT EXISTS (SELECT 1 FROM schedules)
  AND EXISTS (SELECT 1 FROM classes WHERE id = 9)
  AND EXISTS (SELECT 1 FROM teachers WHERE id = 13)
  AND EXISTS (SELECT 1 FROM subjects WHERE id = 14);

-- Sample slot-based timetable entries (Class 1-A, Monday)
INSERT INTO schedule_entries
  (academic_year_id, class_id, subject_id, teacher_id, room_id, time_slot_id, day_of_week, entry_type, display_label, status)
SELECT academic_year_id, class_id, subject_id, teacher_id, room_id, time_slot_id, day_of_week, entry_type, display_label, status
FROM (
  SELECT 1 AS academic_year_id, 1 AS class_id, NULL AS subject_id, NULL AS teacher_id, NULL AS room_id, 1 AS time_slot_id, 'Monday' AS day_of_week, 'ASSEMBLY' AS entry_type, 'Prayer' AS display_label, 'PUBLISHED' AS status UNION ALL
  SELECT 1, 1, 1,    3,    1,    2, 'Monday', 'SUBJECT',  NULL,            'PUBLISHED' UNION ALL
  SELECT 1, 1, 2,    5,    1,    3, 'Monday', 'SUBJECT',  NULL,            'PUBLISHED' UNION ALL
  SELECT 1, 1, NULL, NULL, NULL, 4, 'Monday', 'BREAK',    'Morning Break', 'PUBLISHED' UNION ALL
  SELECT 1, 1, 3,    9,    1,    5, 'Monday', 'SUBJECT',  NULL,            'PUBLISHED' UNION ALL
  SELECT 1, 1, NULL, NULL, NULL, 7, 'Monday', 'LUNCH',    'Lunch',         'PUBLISHED'
) AS seed_entries
WHERE NOT EXISTS (SELECT 1 FROM schedule_entries)
  AND EXISTS (SELECT 1 FROM academic_years WHERE id = 1)
  AND EXISTS (SELECT 1 FROM classes WHERE id = 1)
  AND EXISTS (SELECT 1 FROM rooms WHERE id = 1)
  AND EXISTS (SELECT 1 FROM time_slots WHERE id = 7);

-- ---------------------------------------------------------------------
-- 10.3 Public Website Content (Gallery, Blogs, Events, Departments, etc.)
-- ---------------------------------------------------------------------
INSERT INTO gallery (title, description, image, category, event_name, display_order, status)
SELECT title, description, image, category, event_name, display_order, status
FROM (
  SELECT 'Folk Dance Performance' AS title, 'Students presenting a folk dance on Annual Day.' AS description, '/images/gallery/school.jpg' AS image, 'Cultural Event' AS category, 'Annual Cultural Function' AS event_name, 1 AS display_order, 'PUBLISHED' AS status UNION ALL
  SELECT 'Patriotic Song',          'Choir performance during the cultural function.',       '/images/gallery/T2.jpg',     'Cultural Event', 'Annual Cultural Function',  2, 'PUBLISHED' UNION ALL
  SELECT 'Drama Performance',       'Stage drama by senior students.',                       '/images/gallery/school.jpg', 'Cultural Event', 'Annual Cultural Function',  3, 'PUBLISHED' UNION ALL
  SELECT 'Prize Distribution',      'Annual prize distribution ceremony.',                   '/images/gallery/PG9.jpg',    'Cultural Event', 'Annual Cultural Function',  4, 'PUBLISHED' UNION ALL
  SELECT 'Annual Sports Meet',      'Opening ceremony of the sports meet.',                  '/images/gallery/PLA1.jpg',   'Sports',         'Annual Sports Meet',        5, 'PUBLISHED' UNION ALL
  SELECT 'Cricket Tournament',      'Inter-house cricket match.',                            '/images/gallery/PLA1.jpg',   'Sports',         'Annual Sports Meet',        6, 'PUBLISHED' UNION ALL
  SELECT 'Athletics Competition',   'Track events on sports day.',                           '/images/gallery/PG9.jpg',    'Sports',         'Annual Sports Meet',        7, 'PUBLISHED' UNION ALL
  SELECT 'Republic Day Celebration','Flag hoisting and cultural programme.',                 '/images/gallery/PG9.jpg',    'Celebration',    'Republic Day',              8, 'PUBLISHED' UNION ALL
  SELECT 'Independence Day',        'Independence Day assembly.',                            '/images/gallery/PG9.jpg',    'Celebration',    'Independence Day',          9, 'PUBLISHED' UNION ALL
  SELECT 'Science Exhibition',      'Student science models and experiments.',               '/images/gallery/PG9.jpg',    'Academic',       'Science Exhibition',       10, 'PUBLISHED' UNION ALL
  SELECT 'Campus View',             'School campus photograph.',                             '/images/gallery/PG9.jpg',    'Campus',         'Campus Life',              11, 'PUBLISHED'
) AS seed_gallery
WHERE NOT EXISTS (SELECT 1 FROM gallery);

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

INSERT INTO events (title, description, event_date, start_time, end_time, location, image, status)
SELECT title, description, event_date, start_time, end_time, location, image, status
FROM (
  SELECT 'Annual Sports Meet' AS title, 'Athletics, cricket, volleyball and team games.' AS description, '2026-11-20' AS event_date, '08:00:00' AS start_time, '16:00:00' AS end_time, 'School Ground' AS location, '/images/gallery/PLA1.jpg' AS image, 'PUBLISHED' AS status UNION ALL
  SELECT 'Annual Cultural Function', 'Folk dance, drama and music performances by students.',      '2026-12-15', '10:00:00', '16:00:00', 'School Auditorium', '/images/gallery/PG9.jpg',  'PUBLISHED' UNION ALL
  SELECT 'Science Exhibition',       'Student projects from Physics, Chemistry and Biology labs.', '2027-01-18', '09:00:00', '13:00:00', 'Science Block',     '/images/gallery/PG9.jpg',  'PUBLISHED'
) AS seed_events
WHERE NOT EXISTS (SELECT 1 FROM events);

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
-- 10.4 Sample Student Results (New Batched System: Classes 1-12)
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
-- 10.5 Sample Legacy Student Results (Old tables: students/results/result_subjects)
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
-- 10.6 Sample Class 9 & Class 11 Student Results (Session 2025-26)
-- Valid MySQL/MariaDB replacement for the old seed_class9_class11_dummy.sql.
-- Safe to re-run (uses INSERT IGNORE + matches students by roll_no).
-- ---------------------------------------------------------------------
INSERT IGNORE INTO result_batches
  (session, class_no, is_published, original_filename, total_rows, imported_rows, skipped_rows, uploaded_by)
VALUES
  ('2025-26', 9,  1, 'class9_dummy_import.xlsx',  8, 8, 0, 1),
  ('2025-26', 11, 1, 'class11_dummy_import.xlsx', 8, 8, 0, 1);

UPDATE result_batches
SET is_published = 1, total_rows = 8, imported_rows = 8, skipped_rows = 0
WHERE session = '2025-26' AND class_no IN (9, 11) AND imported_rows = 0;

INSERT IGNORE INTO result_students
  (batch_id, session, class_no, roll_no, register_no, name, name_normalized,
   father_name, mother_name, dob, monthly_total, half_yearly_total, annual_total,
   grand_total, percentage, result, stream)
SELECT rb.id, s.session, s.class_no, s.roll_no, s.register_no, s.name, LOWER(TRIM(s.name)),
       s.father_name, s.mother_name, s.dob, s.monthly_total, s.half_yearly_total, s.annual_total,
       s.grand_total, s.percentage, s.result, s.stream
FROM (
  SELECT '2025-26' AS session, 9 AS class_no, 1 AS roll_no, 'REG-901' AS register_no, 'Ankit Sharma' AS name, 'Rajesh Sharma' AS father_name, 'Sunita Sharma' AS mother_name, '2013-04-15' AS dob, 159.00 AS monthly_total, 364.00 AS half_yearly_total, 375.00 AS annual_total, 898.00 AS grand_total, 88.04 AS percentage, 'PASS' AS result, NULL AS stream UNION ALL
  SELECT '2025-26' AS session, 9 AS class_no, 2 AS roll_no, 'REG-902' AS register_no, 'Priya Singh' AS name, 'Vijay Singh' AS father_name, 'Malti Singh' AS mother_name, '2013-05-20' AS dob, 147.00 AS monthly_total, 333.00 AS half_yearly_total, 345.00 AS annual_total, 825.00 AS grand_total, 80.88 AS percentage, 'PASS' AS result, NULL AS stream UNION ALL
  SELECT '2025-26' AS session, 9 AS class_no, 3 AS roll_no, 'REG-903' AS register_no, 'Rohit Patel' AS name, 'Mahendra Patel' AS father_name, 'Kusum Patel' AS mother_name, '2013-06-10' AS dob, 127.00 AS monthly_total, 276.00 AS half_yearly_total, 288.00 AS annual_total, 691.00 AS grand_total, 67.75 AS percentage, 'PASS' AS result, NULL AS stream UNION ALL
  SELECT '2025-26' AS session, 9 AS class_no, 4 AS roll_no, 'REG-904' AS register_no, 'Sneha Roy' AS name, 'Amit Roy' AS father_name, 'Sumitra Roy' AS mother_name, '2013-07-22' AS dob, 113.00 AS monthly_total, 245.00 AS half_yearly_total, 257.00 AS annual_total, 615.00 AS grand_total, 60.29 AS percentage, 'PASS' AS result, NULL AS stream UNION ALL
  SELECT '2025-26' AS session, 9 AS class_no, 5 AS roll_no, 'REG-905' AS register_no, 'Aman Verma' AS name, 'Suresh Verma' AS father_name, 'Anju Verma' AS mother_name, '2013-08-05' AS dob, 64.00 AS monthly_total, 128.00 AS half_yearly_total, 141.00 AS annual_total, 333.00 AS grand_total, 32.65 AS percentage, 'FAIL' AS result, NULL AS stream UNION ALL
  SELECT '2025-26' AS session, 9 AS class_no, 6 AS roll_no, 'REG-906' AS register_no, 'Kavya Menon' AS name, 'Kailash Menon' AS father_name, 'Sreela Menon' AS mother_name, '2013-09-12' AS dob, 56.00 AS monthly_total, 110.00 AS half_yearly_total, 121.00 AS annual_total, 287.00 AS grand_total, 28.14 AS percentage, 'FAIL' AS result, NULL AS stream UNION ALL
  SELECT '2025-26' AS session, 9 AS class_no, 7 AS roll_no, 'REG-907' AS register_no, 'Divya Agarwal' AS name, 'Prakash Agarwal' AS father_name, 'Neelam Agarwal' AS mother_name, '2013-10-18' AS dob, 45.00 AS monthly_total, 88.00 AS half_yearly_total, 97.00 AS annual_total, 230.00 AS grand_total, 22.55 AS percentage, 'FAIL' AS result, NULL AS stream UNION ALL
  SELECT '2025-26' AS session, 9 AS class_no, 8 AS roll_no, 'REG-908' AS register_no, 'Arjun Singh' AS name, 'Raghubir Singh' AS father_name, 'Kamlesh Singh' AS mother_name, '2013-11-30' AS dob, 27.00 AS monthly_total, 53.00 AS half_yearly_total, 61.00 AS annual_total, 141.00 AS grand_total, 13.82 AS percentage, 'FAIL' AS result, NULL AS stream UNION ALL
  SELECT '2025-26' AS session, 11 AS class_no, 1 AS roll_no, 'REG-1101' AS register_no, 'Rohit Science' AS name, 'Prakash Science' AS father_name, 'Reema Science' AS mother_name, '2007-03-15' AS dob, 0.00 AS monthly_total, 405.00 AS half_yearly_total, 418.00 AS annual_total, 823.00 AS grand_total, 82.30 AS percentage, 'PASS' AS result, 'science_math' AS stream UNION ALL
  SELECT '2025-26' AS session, 11 AS class_no, 2 AS roll_no, 'REG-1102' AS register_no, 'Pooja Math' AS name, 'Sunil Math' AS father_name, 'Anita Math' AS mother_name, '2007-04-20' AS dob, 0.00 AS monthly_total, 379.00 AS half_yearly_total, 394.00 AS annual_total, 773.00 AS grand_total, 77.30 AS percentage, 'PASS' AS result, 'science_math' AS stream UNION ALL
  SELECT '2025-26' AS session, 11 AS class_no, 3 AS roll_no, 'REG-1103' AS register_no, 'Amit Physics' AS name, 'Rajesh Physics' AS father_name, 'Sneh Physics' AS mother_name, '2007-05-10' AS dob, 0.00 AS monthly_total, 327.00 AS half_yearly_total, 343.00 AS annual_total, 670.00 AS grand_total, 67.00 AS percentage, 'PASS' AS result, 'science_math' AS stream UNION ALL
  SELECT '2025-26' AS session, 11 AS class_no, 4 AS roll_no, 'REG-1104' AS register_no, 'Kavya Bio' AS name, 'Vinay Bio' AS father_name, 'Sunita Bio' AS mother_name, '2007-06-15' AS dob, 0.00 AS monthly_total, 371.00 AS half_yearly_total, 388.00 AS annual_total, 759.00 AS grand_total, 75.90 AS percentage, 'PASS' AS result, 'science_bio' AS stream UNION ALL
  SELECT '2025-26' AS session, 11 AS class_no, 5 AS roll_no, 'REG-1105' AS register_no, 'Sameer Verma' AS name, 'Ravi Verma' AS father_name, 'Sunita Verma' AS mother_name, '2007-07-22' AS dob, 0.00 AS monthly_total, 129.00 AS half_yearly_total, 141.00 AS annual_total, 270.00 AS grand_total, 27.00 AS percentage, 'FAIL' AS result, 'science_math' AS stream UNION ALL
  SELECT '2025-26' AS session, 11 AS class_no, 6 AS roll_no, 'REG-1106' AS register_no, 'Neha Arts' AS name, 'Gopal Arts' AS father_name, 'Kamla Arts' AS mother_name, '2007-08-05' AS dob, 0.00 AS monthly_total, 324.00 AS half_yearly_total, 341.00 AS annual_total, 665.00 AS grand_total, 66.50 AS percentage, 'PASS' AS result, 'arts' AS stream UNION ALL
  SELECT '2025-26' AS session, 11 AS class_no, 7 AS roll_no, 'REG-1107' AS register_no, 'Vikram Kumar' AS name, 'Vijay Kumar' AS father_name, 'Kavita Kumar' AS mother_name, '2007-09-12' AS dob, 0.00 AS monthly_total, 112.00 AS half_yearly_total, 123.00 AS annual_total, 235.00 AS grand_total, 23.50 AS percentage, 'FAIL' AS result, 'science_bio' AS stream UNION ALL
  SELECT '2025-26' AS session, 11 AS class_no, 8 AS roll_no, 'REG-1108' AS register_no, 'Riya Sharma' AS name, 'Ramesh Sharma' AS father_name, 'Sunita Sharma' AS mother_name, '2007-10-18' AS dob, 0.00 AS monthly_total, 131.00 AS half_yearly_total, 142.00 AS annual_total, 273.00 AS grand_total, 27.30 AS percentage, 'FAIL' AS result, 'arts' AS stream
) s
JOIN result_batches rb ON rb.session = s.session AND rb.class_no = s.class_no;

INSERT IGNORE INTO result_marks
  (student_id, exam_type, subject_key, marks, is_absent, practical_marks, is_practical_absent)
SELECT rs.id, m.exam_type, m.subject_key, m.marks, 0, m.practical_marks, 0
FROM (
  SELECT 9 AS class_no, 1 AS roll_no, 'monthly' AS exam_type, 'hindi' AS subject_key, 27.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 1, 'half_yearly', 'hindi', 62.00, NULL UNION ALL
  SELECT 9, 1, 'annual', 'hindi', 64.00, NULL UNION ALL
  SELECT 9 AS class_no, 1 AS roll_no, 'monthly' AS exam_type, 'english' AS subject_key, 26.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 1, 'half_yearly', 'english', 58.00, NULL UNION ALL
  SELECT 9, 1, 'annual', 'english', 60.00, NULL UNION ALL
  SELECT 9 AS class_no, 1 AS roll_no, 'monthly' AS exam_type, 'math_home_science' AS subject_key, 28.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 1, 'half_yearly', 'math_home_science', 65.00, NULL UNION ALL
  SELECT 9, 1, 'annual', 'math_home_science', 66.00, NULL UNION ALL
  SELECT 9 AS class_no, 1 AS roll_no, 'monthly' AS exam_type, 'social_science' AS subject_key, 26.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 1, 'half_yearly', 'social_science', 60.00, NULL UNION ALL
  SELECT 9, 1, 'annual', 'social_science', 62.00, NULL UNION ALL
  SELECT 9 AS class_no, 1 AS roll_no, 'monthly' AS exam_type, 'science' AS subject_key, 27.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 1, 'half_yearly', 'science', 63.00, NULL UNION ALL
  SELECT 9, 1, 'annual', 'science', 65.00, NULL UNION ALL
  SELECT 9 AS class_no, 1 AS roll_no, 'monthly' AS exam_type, 'art' AS subject_key, 25.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 1, 'half_yearly', 'art', 56.00, NULL UNION ALL
  SELECT 9, 1, 'annual', 'art', 58.00, NULL UNION ALL
  SELECT 9 AS class_no, 2 AS roll_no, 'monthly' AS exam_type, 'hindi' AS subject_key, 25.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 2, 'half_yearly', 'hindi', 56.00, NULL UNION ALL
  SELECT 9, 2, 'annual', 'hindi', 58.00, NULL UNION ALL
  SELECT 9 AS class_no, 2 AS roll_no, 'monthly' AS exam_type, 'english' AS subject_key, 24.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 2, 'half_yearly', 'english', 54.00, NULL UNION ALL
  SELECT 9, 2, 'annual', 'english', 55.00, NULL UNION ALL
  SELECT 9 AS class_no, 2 AS roll_no, 'monthly' AS exam_type, 'math_home_science' AS subject_key, 23.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 2, 'half_yearly', 'math_home_science', 50.00, NULL UNION ALL
  SELECT 9, 2, 'annual', 'math_home_science', 53.00, NULL UNION ALL
  SELECT 9 AS class_no, 2 AS roll_no, 'monthly' AS exam_type, 'social_science' AS subject_key, 25.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 2, 'half_yearly', 'social_science', 58.00, NULL UNION ALL
  SELECT 9, 2, 'annual', 'social_science', 60.00, NULL UNION ALL
  SELECT 9 AS class_no, 2 AS roll_no, 'monthly' AS exam_type, 'science' AS subject_key, 24.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 2, 'half_yearly', 'science', 55.00, NULL UNION ALL
  SELECT 9, 2, 'annual', 'science', 57.00, NULL UNION ALL
  SELECT 9 AS class_no, 2 AS roll_no, 'monthly' AS exam_type, 'art' AS subject_key, 26.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 2, 'half_yearly', 'art', 60.00, NULL UNION ALL
  SELECT 9, 2, 'annual', 'art', 62.00, NULL UNION ALL
  SELECT 9 AS class_no, 3 AS roll_no, 'monthly' AS exam_type, 'hindi' AS subject_key, 22.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 3, 'half_yearly', 'hindi', 48.00, NULL UNION ALL
  SELECT 9, 3, 'annual', 'hindi', 50.00, NULL UNION ALL
  SELECT 9 AS class_no, 3 AS roll_no, 'monthly' AS exam_type, 'english' AS subject_key, 20.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 3, 'half_yearly', 'english', 44.00, NULL UNION ALL
  SELECT 9, 3, 'annual', 'english', 46.00, NULL UNION ALL
  SELECT 9 AS class_no, 3 AS roll_no, 'monthly' AS exam_type, 'math_home_science' AS subject_key, 21.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 3, 'half_yearly', 'math_home_science', 45.00, NULL UNION ALL
  SELECT 9, 3, 'annual', 'math_home_science', 47.00, NULL UNION ALL
  SELECT 9 AS class_no, 3 AS roll_no, 'monthly' AS exam_type, 'social_science' AS subject_key, 22.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 3, 'half_yearly', 'social_science', 47.00, NULL UNION ALL
  SELECT 9, 3, 'annual', 'social_science', 49.00, NULL UNION ALL
  SELECT 9 AS class_no, 3 AS roll_no, 'monthly' AS exam_type, 'science' AS subject_key, 19.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 3, 'half_yearly', 'science', 42.00, NULL UNION ALL
  SELECT 9, 3, 'annual', 'science', 44.00, NULL UNION ALL
  SELECT 9 AS class_no, 3 AS roll_no, 'monthly' AS exam_type, 'art' AS subject_key, 23.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 3, 'half_yearly', 'art', 50.00, NULL UNION ALL
  SELECT 9, 3, 'annual', 'art', 52.00, NULL UNION ALL
  SELECT 9 AS class_no, 4 AS roll_no, 'monthly' AS exam_type, 'hindi' AS subject_key, 19.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 4, 'half_yearly', 'hindi', 42.00, NULL UNION ALL
  SELECT 9, 4, 'annual', 'hindi', 44.00, NULL UNION ALL
  SELECT 9 AS class_no, 4 AS roll_no, 'monthly' AS exam_type, 'english' AS subject_key, 18.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 4, 'half_yearly', 'english', 38.00, NULL UNION ALL
  SELECT 9, 4, 'annual', 'english', 40.00, NULL UNION ALL
  SELECT 9 AS class_no, 4 AS roll_no, 'monthly' AS exam_type, 'math_home_science' AS subject_key, 17.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 4, 'half_yearly', 'math_home_science', 36.00, NULL UNION ALL
  SELECT 9, 4, 'annual', 'math_home_science', 39.00, NULL UNION ALL
  SELECT 9 AS class_no, 4 AS roll_no, 'monthly' AS exam_type, 'social_science' AS subject_key, 20.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 4, 'half_yearly', 'social_science', 44.00, NULL UNION ALL
  SELECT 9, 4, 'annual', 'social_science', 46.00, NULL UNION ALL
  SELECT 9 AS class_no, 4 AS roll_no, 'monthly' AS exam_type, 'science' AS subject_key, 18.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 4, 'half_yearly', 'science', 40.00, NULL UNION ALL
  SELECT 9, 4, 'annual', 'science', 41.00, NULL UNION ALL
  SELECT 9 AS class_no, 4 AS roll_no, 'monthly' AS exam_type, 'art' AS subject_key, 21.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 4, 'half_yearly', 'art', 45.00, NULL UNION ALL
  SELECT 9, 4, 'annual', 'art', 47.00, NULL UNION ALL
  SELECT 9 AS class_no, 5 AS roll_no, 'monthly' AS exam_type, 'hindi' AS subject_key, 12.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 5, 'half_yearly', 'hindi', 25.00, NULL UNION ALL
  SELECT 9, 5, 'annual', 'hindi', 28.00, NULL UNION ALL
  SELECT 9 AS class_no, 5 AS roll_no, 'monthly' AS exam_type, 'english' AS subject_key, 10.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 5, 'half_yearly', 'english', 20.00, NULL UNION ALL
  SELECT 9, 5, 'annual', 'english', 22.00, NULL UNION ALL
  SELECT 9 AS class_no, 5 AS roll_no, 'monthly' AS exam_type, 'math_home_science' AS subject_key, 9.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 5, 'half_yearly', 'math_home_science', 18.00, NULL UNION ALL
  SELECT 9, 5, 'annual', 'math_home_science', 20.00, NULL UNION ALL
  SELECT 9 AS class_no, 5 AS roll_no, 'monthly' AS exam_type, 'social_science' AS subject_key, 11.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 5, 'half_yearly', 'social_science', 22.00, NULL UNION ALL
  SELECT 9, 5, 'annual', 'social_science', 24.00, NULL UNION ALL
  SELECT 9 AS class_no, 5 AS roll_no, 'monthly' AS exam_type, 'science' AS subject_key, 10.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 5, 'half_yearly', 'science', 19.00, NULL UNION ALL
  SELECT 9, 5, 'annual', 'science', 21.00, NULL UNION ALL
  SELECT 9 AS class_no, 5 AS roll_no, 'monthly' AS exam_type, 'art' AS subject_key, 12.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 5, 'half_yearly', 'art', 24.00, NULL UNION ALL
  SELECT 9, 5, 'annual', 'art', 26.00, NULL UNION ALL
  SELECT 9 AS class_no, 6 AS roll_no, 'monthly' AS exam_type, 'hindi' AS subject_key, 10.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 6, 'half_yearly', 'hindi', 20.00, NULL UNION ALL
  SELECT 9, 6, 'annual', 'hindi', 22.00, NULL UNION ALL
  SELECT 9 AS class_no, 6 AS roll_no, 'monthly' AS exam_type, 'english' AS subject_key, 9.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 6, 'half_yearly', 'english', 18.00, NULL UNION ALL
  SELECT 9, 6, 'annual', 'english', 19.00, NULL UNION ALL
  SELECT 9 AS class_no, 6 AS roll_no, 'monthly' AS exam_type, 'math_home_science' AS subject_key, 8.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 6, 'half_yearly', 'math_home_science', 15.00, NULL UNION ALL
  SELECT 9, 6, 'annual', 'math_home_science', 17.00, NULL UNION ALL
  SELECT 9 AS class_no, 6 AS roll_no, 'monthly' AS exam_type, 'social_science' AS subject_key, 10.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 6, 'half_yearly', 'social_science', 20.00, NULL UNION ALL
  SELECT 9, 6, 'annual', 'social_science', 22.00, NULL UNION ALL
  SELECT 9 AS class_no, 6 AS roll_no, 'monthly' AS exam_type, 'science' AS subject_key, 8.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 6, 'half_yearly', 'science', 16.00, NULL UNION ALL
  SELECT 9, 6, 'annual', 'science', 18.00, NULL UNION ALL
  SELECT 9 AS class_no, 6 AS roll_no, 'monthly' AS exam_type, 'art' AS subject_key, 11.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 6, 'half_yearly', 'art', 21.00, NULL UNION ALL
  SELECT 9, 6, 'annual', 'art', 23.00, NULL UNION ALL
  SELECT 9 AS class_no, 7 AS roll_no, 'monthly' AS exam_type, 'hindi' AS subject_key, 8.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 7, 'half_yearly', 'hindi', 15.00, NULL UNION ALL
  SELECT 9, 7, 'annual', 'hindi', 17.00, NULL UNION ALL
  SELECT 9 AS class_no, 7 AS roll_no, 'monthly' AS exam_type, 'english' AS subject_key, 7.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 7, 'half_yearly', 'english', 14.00, NULL UNION ALL
  SELECT 9, 7, 'annual', 'english', 15.00, NULL UNION ALL
  SELECT 9 AS class_no, 7 AS roll_no, 'monthly' AS exam_type, 'math_home_science' AS subject_key, 6.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 7, 'half_yearly', 'math_home_science', 12.00, NULL UNION ALL
  SELECT 9, 7, 'annual', 'math_home_science', 14.00, NULL UNION ALL
  SELECT 9 AS class_no, 7 AS roll_no, 'monthly' AS exam_type, 'social_science' AS subject_key, 8.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 7, 'half_yearly', 'social_science', 16.00, NULL UNION ALL
  SELECT 9, 7, 'annual', 'social_science', 18.00, NULL UNION ALL
  SELECT 9 AS class_no, 7 AS roll_no, 'monthly' AS exam_type, 'science' AS subject_key, 7.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 7, 'half_yearly', 'science', 13.00, NULL UNION ALL
  SELECT 9, 7, 'annual', 'science', 14.00, NULL UNION ALL
  SELECT 9 AS class_no, 7 AS roll_no, 'monthly' AS exam_type, 'art' AS subject_key, 9.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 7, 'half_yearly', 'art', 18.00, NULL UNION ALL
  SELECT 9, 7, 'annual', 'art', 19.00, NULL UNION ALL
  SELECT 9 AS class_no, 8 AS roll_no, 'monthly' AS exam_type, 'hindi' AS subject_key, 5.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 8, 'half_yearly', 'hindi', 10.00, NULL UNION ALL
  SELECT 9, 8, 'annual', 'hindi', 12.00, NULL UNION ALL
  SELECT 9 AS class_no, 8 AS roll_no, 'monthly' AS exam_type, 'english' AS subject_key, 4.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 8, 'half_yearly', 'english', 8.00, NULL UNION ALL
  SELECT 9, 8, 'annual', 'english', 10.00, NULL UNION ALL
  SELECT 9 AS class_no, 8 AS roll_no, 'monthly' AS exam_type, 'math_home_science' AS subject_key, 3.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 8, 'half_yearly', 'math_home_science', 7.00, NULL UNION ALL
  SELECT 9, 8, 'annual', 'math_home_science', 8.00, NULL UNION ALL
  SELECT 9 AS class_no, 8 AS roll_no, 'monthly' AS exam_type, 'social_science' AS subject_key, 5.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 8, 'half_yearly', 'social_science', 9.00, NULL UNION ALL
  SELECT 9, 8, 'annual', 'social_science', 10.00, NULL UNION ALL
  SELECT 9 AS class_no, 8 AS roll_no, 'monthly' AS exam_type, 'science' AS subject_key, 4.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 8, 'half_yearly', 'science', 8.00, NULL UNION ALL
  SELECT 9, 8, 'annual', 'science', 9.00, NULL UNION ALL
  SELECT 9 AS class_no, 8 AS roll_no, 'monthly' AS exam_type, 'art' AS subject_key, 6.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 9, 8, 'half_yearly', 'art', 11.00, NULL UNION ALL
  SELECT 9, 8, 'annual', 'art', 12.00, NULL UNION ALL
  SELECT 11 AS class_no, 1 AS roll_no, 'half_yearly' AS exam_type, 'hindi' AS subject_key, 82.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 11, 1, 'annual', 'hindi', 85.00, NULL UNION ALL
  SELECT 11 AS class_no, 1 AS roll_no, 'half_yearly' AS exam_type, 'english' AS subject_key, 78.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 11, 1, 'annual', 'english', 80.00, NULL UNION ALL
  SELECT 11 AS class_no, 1 AS roll_no, 'half_yearly' AS exam_type, 'physics' AS subject_key, 56.00 AS marks, 26.00 AS practical_marks UNION ALL
  SELECT 11, 1, 'annual', 'physics', 58.00, 27.00 UNION ALL
  SELECT 11 AS class_no, 1 AS roll_no, 'half_yearly' AS exam_type, 'chemistry' AS subject_key, 54.00 AS marks, 25.00 AS practical_marks UNION ALL
  SELECT 11, 1, 'annual', 'chemistry', 56.00, 26.00 UNION ALL
  SELECT 11 AS class_no, 1 AS roll_no, 'half_yearly' AS exam_type, 'mathematics' AS subject_key, 84.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 11, 1, 'annual', 'mathematics', 86.00, NULL UNION ALL
  SELECT 11 AS class_no, 1 AS roll_no, 'half_yearly' AS exam_type, 'naitik_khel' AS subject_key, 60.00 AS marks, 27.00 AS practical_marks UNION ALL
  SELECT 11, 1, 'annual', 'naitik_khel', 62.00, 28.00 UNION ALL
  SELECT 11 AS class_no, 2 AS roll_no, 'half_yearly' AS exam_type, 'hindi' AS subject_key, 76.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 11, 2, 'annual', 'hindi', 79.00, NULL UNION ALL
  SELECT 11 AS class_no, 2 AS roll_no, 'half_yearly' AS exam_type, 'english' AS subject_key, 74.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 11, 2, 'annual', 'english', 76.00, NULL UNION ALL
  SELECT 11 AS class_no, 2 AS roll_no, 'half_yearly' AS exam_type, 'physics' AS subject_key, 52.00 AS marks, 24.00 AS practical_marks UNION ALL
  SELECT 11, 2, 'annual', 'physics', 55.00, 25.00 UNION ALL
  SELECT 11 AS class_no, 2 AS roll_no, 'half_yearly' AS exam_type, 'chemistry' AS subject_key, 50.00 AS marks, 25.00 AS practical_marks UNION ALL
  SELECT 11, 2, 'annual', 'chemistry', 53.00, 26.00 UNION ALL
  SELECT 11 AS class_no, 2 AS roll_no, 'half_yearly' AS exam_type, 'mathematics' AS subject_key, 78.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 11, 2, 'annual', 'mathematics', 80.00, NULL UNION ALL
  SELECT 11 AS class_no, 2 AS roll_no, 'half_yearly' AS exam_type, 'naitik_khel' AS subject_key, 58.00 AS marks, 26.00 AS practical_marks UNION ALL
  SELECT 11, 2, 'annual', 'naitik_khel', 60.00, 27.00 UNION ALL
  SELECT 11 AS class_no, 3 AS roll_no, 'half_yearly' AS exam_type, 'hindi' AS subject_key, 64.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 11, 3, 'annual', 'hindi', 68.00, NULL UNION ALL
  SELECT 11 AS class_no, 3 AS roll_no, 'half_yearly' AS exam_type, 'english' AS subject_key, 62.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 11, 3, 'annual', 'english', 65.00, NULL UNION ALL
  SELECT 11 AS class_no, 3 AS roll_no, 'half_yearly' AS exam_type, 'physics' AS subject_key, 46.00 AS marks, 22.00 AS practical_marks UNION ALL
  SELECT 11, 3, 'annual', 'physics', 48.00, 23.00 UNION ALL
  SELECT 11 AS class_no, 3 AS roll_no, 'half_yearly' AS exam_type, 'chemistry' AS subject_key, 44.00 AS marks, 21.00 AS practical_marks UNION ALL
  SELECT 11, 3, 'annual', 'chemistry', 47.00, 22.00 UNION ALL
  SELECT 11 AS class_no, 3 AS roll_no, 'half_yearly' AS exam_type, 'mathematics' AS subject_key, 68.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 11, 3, 'annual', 'mathematics', 70.00, NULL UNION ALL
  SELECT 11 AS class_no, 3 AS roll_no, 'half_yearly' AS exam_type, 'naitik_khel' AS subject_key, 54.00 AS marks, 25.00 AS practical_marks UNION ALL
  SELECT 11, 3, 'annual', 'naitik_khel', 56.00, 26.00 UNION ALL
  SELECT 11 AS class_no, 4 AS roll_no, 'half_yearly' AS exam_type, 'hindi' AS subject_key, 74.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 11, 4, 'annual', 'hindi', 77.00, NULL UNION ALL
  SELECT 11 AS class_no, 4 AS roll_no, 'half_yearly' AS exam_type, 'english' AS subject_key, 72.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 11, 4, 'annual', 'english', 74.00, NULL UNION ALL
  SELECT 11 AS class_no, 4 AS roll_no, 'half_yearly' AS exam_type, 'physics' AS subject_key, 50.00 AS marks, 24.00 AS practical_marks UNION ALL
  SELECT 11, 4, 'annual', 'physics', 53.00, 25.00 UNION ALL
  SELECT 11 AS class_no, 4 AS roll_no, 'half_yearly' AS exam_type, 'chemistry' AS subject_key, 48.00 AS marks, 23.00 AS practical_marks UNION ALL
  SELECT 11, 4, 'annual', 'chemistry', 51.00, 24.00 UNION ALL
  SELECT 11 AS class_no, 4 AS roll_no, 'half_yearly' AS exam_type, 'biology' AS subject_key, 54.00 AS marks, 26.00 AS practical_marks UNION ALL
  SELECT 11, 4, 'annual', 'biology', 57.00, 27.00 UNION ALL
  SELECT 11 AS class_no, 4 AS roll_no, 'half_yearly' AS exam_type, 'naitik_khel' AS subject_key, 58.00 AS marks, 26.00 AS practical_marks UNION ALL
  SELECT 11, 4, 'annual', 'naitik_khel', 60.00, 27.00 UNION ALL
  SELECT 11 AS class_no, 5 AS roll_no, 'half_yearly' AS exam_type, 'hindi' AS subject_key, 28.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 11, 5, 'annual', 'hindi', 30.00, NULL UNION ALL
  SELECT 11 AS class_no, 5 AS roll_no, 'half_yearly' AS exam_type, 'english' AS subject_key, 25.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 11, 5, 'annual', 'english', 27.00, NULL UNION ALL
  SELECT 11 AS class_no, 5 AS roll_no, 'half_yearly' AS exam_type, 'physics' AS subject_key, 18.00 AS marks, 10.00 AS practical_marks UNION ALL
  SELECT 11, 5, 'annual', 'physics', 20.00, 11.00 UNION ALL
  SELECT 11 AS class_no, 5 AS roll_no, 'half_yearly' AS exam_type, 'chemistry' AS subject_key, 16.00 AS marks, 10.00 AS practical_marks UNION ALL
  SELECT 11, 5, 'annual', 'chemistry', 18.00, 11.00 UNION ALL
  SELECT 11 AS class_no, 5 AS roll_no, 'half_yearly' AS exam_type, 'mathematics' AS subject_key, 22.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 11, 5, 'annual', 'mathematics', 24.00, NULL UNION ALL
  SELECT 11 AS class_no, 5 AS roll_no, 'half_yearly' AS exam_type, 'naitik_khel' AS subject_key, 40.00 AS marks, 20.00 AS practical_marks UNION ALL
  SELECT 11, 5, 'annual', 'naitik_khel', 42.00, 21.00 UNION ALL
  SELECT 11 AS class_no, 6 AS roll_no, 'half_yearly' AS exam_type, 'hindi' AS subject_key, 66.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 11, 6, 'annual', 'hindi', 70.00, NULL UNION ALL
  SELECT 11 AS class_no, 6 AS roll_no, 'half_yearly' AS exam_type, 'english' AS subject_key, 60.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 11, 6, 'annual', 'english', 63.00, NULL UNION ALL
  SELECT 11 AS class_no, 6 AS roll_no, 'half_yearly' AS exam_type, 'sociology' AS subject_key, 62.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 11, 6, 'annual', 'sociology', 65.00, NULL UNION ALL
  SELECT 11 AS class_no, 6 AS roll_no, 'half_yearly' AS exam_type, 'home_science' AS subject_key, 44.00 AS marks, 24.00 AS practical_marks UNION ALL
  SELECT 11, 6, 'annual', 'home_science', 46.00, 25.00 UNION ALL
  SELECT 11 AS class_no, 6 AS roll_no, 'half_yearly' AS exam_type, 'art' AS subject_key, 68.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 11, 6, 'annual', 'art', 72.00, NULL UNION ALL
  SELECT 11 AS class_no, 6 AS roll_no, 'half_yearly' AS exam_type, 'naitik_khel' AS subject_key, 56.00 AS marks, 25.00 AS practical_marks UNION ALL
  SELECT 11, 6, 'annual', 'naitik_khel', 58.00, 26.00 UNION ALL
  SELECT 11 AS class_no, 7 AS roll_no, 'half_yearly' AS exam_type, 'hindi' AS subject_key, 22.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 11, 7, 'annual', 'hindi', 24.00, NULL UNION ALL
  SELECT 11 AS class_no, 7 AS roll_no, 'half_yearly' AS exam_type, 'english' AS subject_key, 20.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 11, 7, 'annual', 'english', 22.00, NULL UNION ALL
  SELECT 11 AS class_no, 7 AS roll_no, 'half_yearly' AS exam_type, 'physics' AS subject_key, 15.00 AS marks, 8.00 AS practical_marks UNION ALL
  SELECT 11, 7, 'annual', 'physics', 16.00, 9.00 UNION ALL
  SELECT 11 AS class_no, 7 AS roll_no, 'half_yearly' AS exam_type, 'chemistry' AS subject_key, 14.00 AS marks, 8.00 AS practical_marks UNION ALL
  SELECT 11, 7, 'annual', 'chemistry', 15.00, 9.00 UNION ALL
  SELECT 11 AS class_no, 7 AS roll_no, 'half_yearly' AS exam_type, 'biology' AS subject_key, 16.00 AS marks, 9.00 AS practical_marks UNION ALL
  SELECT 11, 7, 'annual', 'biology', 18.00, 10.00 UNION ALL
  SELECT 11 AS class_no, 7 AS roll_no, 'half_yearly' AS exam_type, 'naitik_khel' AS subject_key, 35.00 AS marks, 18.00 AS practical_marks UNION ALL
  SELECT 11, 7, 'annual', 'naitik_khel', 38.00, 19.00 UNION ALL
  SELECT 11 AS class_no, 8 AS roll_no, 'half_yearly' AS exam_type, 'hindi' AS subject_key, 26.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 11, 8, 'annual', 'hindi', 28.00, NULL UNION ALL
  SELECT 11 AS class_no, 8 AS roll_no, 'half_yearly' AS exam_type, 'english' AS subject_key, 24.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 11, 8, 'annual', 'english', 26.00, NULL UNION ALL
  SELECT 11 AS class_no, 8 AS roll_no, 'half_yearly' AS exam_type, 'sociology' AS subject_key, 25.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 11, 8, 'annual', 'sociology', 27.00, NULL UNION ALL
  SELECT 11 AS class_no, 8 AS roll_no, 'half_yearly' AS exam_type, 'home_science' AS subject_key, 18.00 AS marks, 10.00 AS practical_marks UNION ALL
  SELECT 11, 8, 'annual', 'home_science', 20.00, 11.00 UNION ALL
  SELECT 11 AS class_no, 8 AS roll_no, 'half_yearly' AS exam_type, 'art' AS subject_key, 28.00 AS marks, NULL AS practical_marks UNION ALL
  SELECT 11, 8, 'annual', 'art', 30.00, NULL UNION ALL
  SELECT 11 AS class_no, 8 AS roll_no, 'half_yearly' AS exam_type, 'naitik_khel' AS subject_key, 42.00 AS marks, 20.00 AS practical_marks UNION ALL
  SELECT 11, 8, 'annual', 'naitik_khel', 44.00, 21.00
) m
JOIN result_students rs ON rs.session = '2025-26' AND rs.class_no = m.class_no AND rs.roll_no = m.roll_no;

-- ---------------------------------------------------------------------
-- 10.7 Initial Activity Log
-- ---------------------------------------------------------------------
INSERT INTO activity_logs (admin_id, action, entity, entity_id, message)
SELECT 1, 'SEED', 'system', NULL, 'Consolidated database schema and seed initialized'
WHERE NOT EXISTS (SELECT 1 FROM activity_logs)
  AND EXISTS (SELECT 1 FROM admins WHERE id = 1);
