USE cdic;

-- Backward-compatible result lookup/import migration.
-- This migration only adds columns/indexes and backfills existing rows; it does
-- not drop, truncate, or delete any existing table data.

SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'students' AND column_name = 'normalized_name') = 0,
  'ALTER TABLE students ADD COLUMN normalized_name VARCHAR(160) NULL AFTER student_name', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'students' AND column_name = 'normalized_roll_no') = 0,
  'ALTER TABLE students ADD COLUMN normalized_roll_no VARCHAR(40) NULL AFTER roll_no', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'students' AND column_name = 'normalized_class_label') = 0,
  'ALTER TABLE students ADD COLUMN normalized_class_label VARCHAR(40) NULL AFTER class_label', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'students' AND column_name = 'normalized_session') = 0,
  'ALTER TABLE students ADD COLUMN normalized_session VARCHAR(20) NULL AFTER session', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'result_subjects' AND column_name = 'source_sheet') = 0,
  'ALTER TABLE result_subjects ADD COLUMN source_sheet VARCHAR(255) NULL AFTER grade', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'students' AND column_name = 'import_source') = 0,
  'ALTER TABLE students ADD COLUMN import_source VARCHAR(80) NOT NULL DEFAULT ''LEGACY'' AFTER session', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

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

-- Keep roll/class/session as the list identity. Register numbers repeat in the
-- supplied workbooks, so they must remain a displayed attribute, not a key.
SET @sql = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'students' AND index_name = 'uq_student_register_class_session') > 0,
  'ALTER TABLE students DROP INDEX uq_student_register_class_session', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'students' AND index_name = 'uq_student_roll_session') > 0,
  'ALTER TABLE students DROP INDEX uq_student_roll_session', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'students' AND index_name = 'uq_student_roll_class_session_source') = 0,
  'ALTER TABLE students ADD UNIQUE KEY uq_student_roll_class_session_source (roll_no, class_label, session, import_source)', 'SELECT 1'); PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
