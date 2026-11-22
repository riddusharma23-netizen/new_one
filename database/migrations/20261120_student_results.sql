USE cdic;

ALTER TABLE students
  ADD COLUMN date_of_birth DATE NULL AFTER mother_name,
  ADD COLUMN registration_no VARCHAR(40) NULL AFTER roll_no,
  ADD KEY idx_students_registration_no (registration_no);

ALTER TABLE results
  ADD COLUMN max_marks INT UNSIGNED NULL AFTER overall_grade,
  ADD COLUMN obtain_marks INT UNSIGNED NULL AFTER max_marks,
  ADD COLUMN percentage DECIMAL(5,2) NULL AFTER obtain_marks;

ALTER TABLE result_subjects
  ADD COLUMN exam_type ENUM('MONTHLY','HALF_YEARLY','ANNUAL') NOT NULL DEFAULT 'ANNUAL' AFTER result_id,
  MODIFY COLUMN obtain_marks INT NULL DEFAULT NULL,
  ADD KEY idx_result_subjects_exam (result_id, exam_type);
