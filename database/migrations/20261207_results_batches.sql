-- Results v2: batch publishing and Excel imports. Apply after schema.sql.
CREATE TABLE IF NOT EXISTS result_sessions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, name VARCHAR(9) NOT NULL UNIQUE,
  active TINYINT(1) NOT NULL DEFAULT 1, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT IGNORE INTO result_sessions (name) VALUES ('2024-25'), ('2025-26');

CREATE TABLE IF NOT EXISTS result_batches (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, session VARCHAR(9) NOT NULL, class_no TINYINT UNSIGNED NOT NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 0, original_filename VARCHAR(255) NULL,
  total_rows INT NOT NULL DEFAULT 0, imported_rows INT NOT NULL DEFAULT 0, skipped_rows INT NOT NULL DEFAULT 0,
  uploaded_by INT UNSIGNED NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_result_batch (session, class_no),
  CONSTRAINT fk_result_batch_admin FOREIGN KEY (uploaded_by) REFERENCES admins(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS result_subject_config (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, class_no TINYINT UNSIGNED NOT NULL, subject_key VARCHAR(40) NOT NULL,
  subject_name VARCHAR(120) NOT NULL, display_order TINYINT UNSIGNED NOT NULL,
  monthly_max DECIMAL(6,2) NOT NULL, half_yearly_max DECIMAL(6,2) NOT NULL, annual_max DECIMAL(6,2) NOT NULL,
  UNIQUE KEY uq_result_subject (class_no, subject_key), KEY idx_result_subject_class (class_no, display_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS result_students (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, batch_id INT UNSIGNED NOT NULL, session VARCHAR(9) NOT NULL, class_no TINYINT UNSIGNED NOT NULL,
  roll_no INT NOT NULL, register_no VARCHAR(30) NULL, name VARCHAR(150) NOT NULL, name_normalized VARCHAR(150) NOT NULL,
  father_name VARCHAR(150) NULL, mother_name VARCHAR(150) NULL, dob DATE NULL,
  monthly_total DECIMAL(7,2) NOT NULL, half_yearly_total DECIMAL(7,2) NOT NULL, annual_total DECIMAL(7,2) NOT NULL,
  grand_total DECIMAL(7,2) NOT NULL, percentage DECIMAL(5,2) NOT NULL, result ENUM('PASS','FAIL') NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_result_student_roll (session,class_no,roll_no), KEY idx_result_student_search (session,class_no,name_normalized),
  CONSTRAINT fk_result_student_batch FOREIGN KEY (batch_id) REFERENCES result_batches(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS result_marks (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, student_id INT UNSIGNED NOT NULL,
  exam_type ENUM('monthly','half_yearly','annual') NOT NULL, subject_key VARCHAR(40) NOT NULL,
  marks DECIMAL(6,2) NULL, is_absent TINYINT(1) NOT NULL DEFAULT 0,
  UNIQUE KEY uq_result_mark (student_id,exam_type,subject_key),
  CONSTRAINT fk_result_mark_student FOREIGN KEY (student_id) REFERENCES result_students(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS result_settings (setting_key VARCHAR(80) PRIMARY KEY, setting_value VARCHAR(255) NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT IGNORE INTO result_settings VALUES ('pass_percentage','33'),('min_subject_percentage',NULL),('school_name','Smt. Champi Devi Inter College');

INSERT IGNORE INTO result_subject_config (class_no,subject_key,subject_name,display_order,monthly_max,half_yearly_max,annual_max)
SELECT c.class_no, s.subject_key, s.subject_name, s.display_order,20,s.half_max,s.half_max
FROM (SELECT 6 class_no UNION SELECT 7 UNION SELECT 8) c CROSS JOIN (
 SELECT 'hindi' subject_key,'Hindi' subject_name,1 display_order,100 half_max UNION ALL SELECT 'mathematics','Mathematics',2,100 UNION ALL SELECT 'sanskrit','Sanskrit',3,50 UNION ALL SELECT 'english','English',4,50 UNION ALL SELECT 'science','Science',5,50 UNION ALL SELECT 'social_science','Social Science',6,100 UNION ALL SELECT 'computer','Computer',7,50 UNION ALL SELECT 'general_knowledge','General Knowledge',8,50 UNION ALL SELECT 'sports','Sports and Physical Education',9,50 UNION ALL SELECT 'art','Art',10,50
) s;
