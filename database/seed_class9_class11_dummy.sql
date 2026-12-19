-- ============================================================================
-- DUMMY DATA SEED: Classes 9 and 11 Result Tables
-- ============================================================================
-- Purpose: Populate result_subject_config, result_students, and result_marks
--          with realistic test data for Classes 9 and 11
-- ============================================================================

-- --------------------------------------------------------------------------
-- 1. Seed result_subject_config for Class 9 (6 subjects, all aggregate)
-- --------------------------------------------------------------------------
-- Class 9: Half-Yearly 70 + Internal Assessment concept + Annual 70 = 170 per subject
-- All 6 subjects are is_aggregate: true, no practical components

DELETE FROM result_subject_config WHERE class_no = 9;

INSERT INTO result_subject_config
(class_no, subject_key, subject_name, display_order, monthly_max, half_yearly_max, annual_max,
 half_yearly_practical_max, annual_practical_max, is_aggregate, stream)
VALUES
(9, 'hindi',             'Hindi',             1, 30, 70, 70, 0, 0, 1, NULL),
(9, 'english',           'English',           2, 30, 70, 70, 0, 0, 1, NULL),
(9, 'math_home_science', 'Math/Home Science', 3, 30, 70, 70, 0, 0, 1, NULL),
(9, 'social_science',    'Social Science',    4, 30, 70, 70, 0, 0, 1, NULL),
(9, 'science',           'Science',           5, 30, 70, 70, 0, 0, 1, NULL),
(9, 'art',               'Art',               6, 30, 70, 70, 0, 0, 1, NULL);

-- --------------------------------------------------------------------------
-- 2. Seed result_subject_config for Class 11 (10 subjects, stream-based)
-- --------------------------------------------------------------------------
-- Class 11 streams: science_math (physics+math), science_bio (biology+home_science), arts (sociology+home_science+art)
-- naitik_khel is non-aggregate (is_aggregate: 0) and excluded from overall result
-- Common subjects (hindi, english) have 100 max per exam session
-- Theory/practical: practical_max of 30 for science and home_science subjects

DELETE FROM result_subject_config WHERE class_no = 11;

INSERT INTO result_subject_config
(class_no, subject_key, subject_name, display_order, monthly_max, half_yearly_max, annual_max,
 half_yearly_practical_max, annual_practical_max, is_aggregate, stream)
VALUES
-- Common subjects (appears in all streams)
(11, 'hindi',        'Hindi',                             1, 0, 100, 100,  0,  0, 1, 'common'),
(11, 'english',      'English',                           2, 0, 100, 100,  0,  0, 1, 'common'),

-- Science stream subjects
(11, 'physics',      'Physics',                           3, 0, 100, 100, 30, 30, 1, 'science'),
(11, 'chemistry',    'Chemistry',                         4, 0, 100, 100, 30, 30, 1, 'science'),
(11, 'mathematics',  'Mathematics',                       5, 0, 100, 100,  0,  0, 1, 'science_math'),
(11, 'biology',      'Biology',                           6, 0, 100, 100, 30, 30, 1, 'science_bio'),

-- Arts stream subjects
(11, 'sociology',    'Sociology',                         7, 0, 100, 100,  0,  0, 1, 'arts'),
(11, 'home_science', 'Home Science',                      8, 0, 100, 100, 30, 30, 1, 'arts'),
(11, 'art',          'Art',                               9, 0, 100, 100,  0,  0, 1, 'arts'),

-- Non-aggregate subject (excluded from overall result %)
(11, 'naitik_khel',  'Moral, Sports & Physical Education', 10, 0, 100, 100, 30, 30, 0, 'common');

-- --------------------------------------------------------------------------
-- 3. Ensure result_sessions exist
-- --------------------------------------------------------------------------
-- Sessions: 2024-25 and 2025-26 (already seeded in full_database.sql section 9)

-- --------------------------------------------------------------------------
-- 4. Seed result_batches for Classes 9 and 11
-- --------------------------------------------------------------------------
-- Batches link students to sessions and classes; unpublished by default

DELETE FROM result_batches WHERE session = '2025-26' AND class_no IN (9, 11);

INSERT INTO result_batches
(session, class_no, is_published, original_filename, total_rows, imported_rows, skipped_rows, uploaded_by)
VALUES
('2025-26', 9, 0, 'class9_dummy_import.xlsx', 0, 0, 0, 1),
('2025-26', 11, 0, 'class11_dummy_import.xlsx', 0, 0, 0, 1);

-- --------------------------------------------------------------------------
-- 5. Seed result_students for Class 9
-- --------------------------------------------------------------------------
-- 8 students with realistic marks mix: some pass, some fail
-- Marks designed so that:
--   - Students 1-4: PASS (all >= 33% in each subject, grand_total >= passing threshold)
--   - Students 5-8: FAIL (some subjects < 33%, or overall < passing)

DELETE FROM result_students WHERE class_no = 9 AND session = '2025-26';

INSERT INTO result_students
(batch_id, session, class_no, roll_no, register_no, name, name_normalized,
 father_name, mother_name, dob, monthly_total, half_yearly_total, annual_total,
 grand_total, percentage, result, stream)
SELECT
  rb.id, '2025-26', 9, s.roll_no, s.register_no, s.name, s.name_normalized,
  s.father_name, s.mother_name, s.dob, s.monthly_total, s.half_yearly_total, s.annual_total,
  s.grand_total, s.percentage, s.result, NULL as stream
FROM (
VALUES
  (1, 'REG-901', 'Ankit Sharma', 'Rajesh Sharma', 'Sunita Sharma', '2013-04-15', 210, 480, 510, 1200, 83.33, 'PASS'),
  (2, 'REG-902', 'Priya Singh', 'Vijay Singh', 'Malti Singh',   '2013-05-20', 195, 440, 475, 1110, 79.17, 'PASS'),
  (3, 'REG-903', 'Rohit Patel', 'Mahendra Patel', 'Kusum Patel', '2013-06-10', 165, 380, 410, 955,  71.67, 'PASS'),
  (4, 'REG-904', 'Sneha Roy',   'Amit Roy',     'Sumitra Roy',   '2013-07-22', 140, 320, 350,  810,  67.50, 'PASS'),
  (5, 'REG-905', 'Aman Verma',  'Suresh Verma', 'Anju Verma',    '2013-08-05', 100, 200, 240,  540,  45.00, 'FAIL'),   -- 2 subjects below 33%
  (6, 'REG-906', 'Kavya Menon', 'Kailash Menon', 'Sreela Menon', '2013-09-12', 85,  150, 180,  415,  34.58, 'FAIL'),   -- overall < 33% but borderline
  (7, 'REG-907', 'Divya Agarwal', 'Prakash Agarwal', 'Neelam Agarwal', '2013-10-18', 60,  100, 130,  290,  24.17, 'FAIL'),   -- multiple failures
  (8, 'REG-908', 'Arjun Singh', 'Raghubir Singh', 'Kamlesh Singh', '2013-11-30', 30,   50,   70,  150,  12.50, 'FAIL')    -- severe failures
) AS s(roll_no, register_no, name, father_name, mother_name, dob, monthly_total, half_yearly_total, annual_total, grand_total, percentage, result)
JOIN result_batches rb ON rb.session = '2025-26' AND rb.class_no = 9;

-- --------------------------------------------------------------------------
-- 6. Seed result_students for Class 11
-- --------------------------------------------------------------------------
-- 8 students across science_math and science_bio streams
-- Marks designed for mix of pass/fail with theory+practical breakdown

DELETE FROM result_students WHERE class_no = 11 AND session = '2025-26';

INSERT INTO result_students
(batch_id, session, class_no, roll_no, register_no, name, name_normalized,
 father_name, mother_name, dob, monthly_total, half_yearly_total, annual_total,
 grand_total, percentage, result, stream)
SELECT
  rb.id, '2025-26', 11, s.roll_no, s.register_no, s.name, s.name_normalized,
  s.father_name, s.mother_name, s.dob, s.monthly_total, s.half_yearly_total, s.annual_total,
  s.grand_total, s.percentage, s.result, s.stream
FROM (
VALUES
  -- Science Math stream students
  (1, 'REG-1101', 'Rohit Science', 'Prakash Science', 'Reema Science', '2007-03-15', 350, 560, 620, 1530, 76.50, 'PASS', 'science_math'),
  (2, 'REG-1102', 'Pooja Math',    'Sunil Math',    'Anita Math',    '2007-04-20', 330, 520, 580, 1430, 71.50, 'PASS', 'science_math'),
  (3, 'REG-1103', 'Amit Physics',  'Rajesh Physics', 'Sneh Physics',  '2007-05-10', 280, 440, 490, 1210, 60.50, 'PASS', 'science_math'),
  (4, 'REG-1104', 'Kavya Bio',     'Vinay Bio',     'Sunita Bio',    '2007-06-15', 300, 480, 540, 1320, 66.00, 'PASS', 'science_bio'),

  -- FAIL students
  (5, 'REG-1105', 'Sameer L',      'Ravi L',        'Sunita L',      '2007-07-22', 150, 200, 250,  600,  30.00, 'FAIL', 'science_math'),  -- badly failed
  (6, 'REG-1106', 'Neha Arts',     'Gopal Arts',    'Kamla Arts',    '2007-08-05', 180, 250, 300,  730,  36.50, 'FAIL', 'arts'),      -- below 33% in key subjects
  (7, 'REG-1107', 'Vikram Streams', 'Vijay Streams', 'Kavita Streams','2007-09-12', 100,  120, 140,  360,  18.00, 'FAIL', 'common'),  -- almost everything failed
  (8, 'REG-1108', 'Riya Math',     'Ramesh Math',   'Sunita Math',   '2007-10-18', 200, 300, 350,  850,  42.50, 'FAIL', 'science_math')  -- below 33% in some
) AS s(roll_no, register_no, name, father_name, mother_name, dob, monthly_total, half_yearly_total, annual_total, grand_total, percentage, result, stream)
JOIN result_batches rb ON rb.session = '2025-26' AND rb.class_no = 11;

-- --------------------------------------------------------------------------
-- 7. Seed result_marks for Class 9 (6 subjects × 3 exam types)
-- --------------------------------------------------------------------------
-- Class 9: monthly(30), half_yearly(70), annual(70) per subject

INSERT INTO result_marks (student_id, exam_type, subject_key, marks, is_absent, practical_marks, is_practical_absent)
SELECT rs.id, m.em, m.sk, m.mrk, m.abs, m.pra, m.pra_abs
FROM result_students rs,
(SELECT 1 as sid, 'monthly'  as em, 'hindi'             as sk, 28 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 1, 'monthly',  'math_home_science', 27, 0, 0, 0 UNION ALL
 SELECT 1, 'monthly',  'social_science',    29, 0, 0, 0 UNION ALL
 SELECT 1, 'monthly',  'science',           29, 0, 0, 0 UNION ALL
 SELECT 1, 'monthly',  'art',               28, 0, 0, 0 UNION ALL
 SELECT 1, 'half_yearly', 'hindi',          68, 0, 0, 0 UNION ALL
 SELECT 1, 'half_yearly', 'math_home_science', 67, 0, 0, 0 UNION ALL
 SELECT 1, 'half_yearly', 'social_science',  69, 0, 0, 0 UNION ALL
 SELECT 1, 'half_yearly', 'science',           70, 0, 0, 0 UNION ALL
 SELECT 1, 'half_yearly', 'art',               68, 0, 0, 0 UNION ALL
 SELECT 1, 'annual',   'hindi',             70, 0, 0, 0 UNION ALL
 SELECT 1, 'annual',   'math_home_science', 70, 0, 0, 0 UNION ALL
 SELECT 1, 'annual',   'social_science',    72, 0, 0, 0 UNION ALL
 SELECT 1, 'annual',   'science',           72, 0, 0, 0 UNION ALL
 SELECT 1, 'annual',   'art',               70, 0, 0, 0) AS m
WHERE rs.id = 1 AND rs.class_no = 9 AND rs.session = '2025-26'

UNION ALL

-- Student 2 marks (Priya Singh)
SELECT rs.id, m.em, m.sk, m.mrk, m.abs, m.pra, m.pra_abs
FROM result_students rs,
(SELECT 2 as sid, 'monthly'  as em, 'hindi'             as sk, 27 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 2, 'monthly',  'math_home_science', 26, 0, 0, 0 UNION ALL
 SELECT 2, 'monthly',  'social_science',    28, 0, 0, 0 UNION ALL
 SELECT 2, 'monthly',  'science',           28, 0, 0, 0 UNION ALL
 SELECT 2, 'monthly',  'art',               27, 0, 0, 0 UNION ALL
 SELECT 2, 'half_yearly', 'hindi',          65, 0, 0, 0 UNION ALL
 SELECT 2, 'half_yearly', 'math_home_science', 64, 0, 0, 0 UNION ALL
 SELECT 2, 'half_yearly', 'social_science',  66, 0, 0, 0 UNION ALL
 SELECT 2, 'half_yearly', 'science',           67, 0, 0, 0 UNION ALL
 SELECT 2, 'half_yearly', 'art',               65, 0, 0, 0 UNION ALL
 SELECT 2, 'annual',   'hindi',             68, 0, 0, 0 UNION ALL
 SELECT 2, 'annual',   'math_home_science', 66, 0, 0, 0 UNION ALL
 SELECT 2, 'annual',   'social_science',    69, 0, 0, 0 UNION ALL
 SELECT 2, 'annual',   'science',           69, 0, 0, 0 UNION ALL
 SELECT 2, 'annual',   'art',               67, 0, 0, 0) AS m
WHERE rs.id = 2 AND rs.class_no = 9 AND rs.session = '2025-26'

UNION ALL

-- Student 3 marks (Rohit Patel)
SELECT rs.id, m.em, m.sk, m.mrk, m.abs, m.pra, m.pra_abs
FROM result_students rs,
(SELECT 3 as sid, 'monthly'  as em, 'hindi'             as sk, 25 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 3, 'monthly',  'math_home_science', 24, 0, 0, 0 UNION ALL
 SELECT 3, 'monthly',  'social_science',    26, 0, 0, 0 UNION ALL
 SELECT 3, 'monthly',  'science',           25, 0, 0, 0 UNION ALL
 SELECT 3, 'monthly',  'art',               24, 0, 0, 0 UNION ALL
 SELECT 3, 'half_yearly', 'hindi',          60, 0, 0, 0 UNION ALL
 SELECT 3, 'half_yearly', 'math_home_science', 59, 0, 0, 0 UNION ALL
 SELECT 3, 'half_yearly', 'social_science',  61, 0, 0, 0 UNION ALL
 SELECT 3, 'half_yearly', 'science',           62, 0, 0, 0 UNION ALL
 SELECT 3, 'half_yearly', 'art',               60, 0, 0, 0 UNION ALL
 SELECT 3, 'annual',   'hindi',             62, 0, 0, 0 UNION ALL
 SELECT 3, 'annual',   'math_home_science', 63, 0, 0, 0 UNION ALL
 SELECT 3, 'annual',   'social_science',    64, 0, 0, 0 UNION ALL
 SELECT 3, 'annual',   'science',           64, 0, 0, 0 UNION ALL
 SELECT 3, 'annual',   'art',               62, 0, 0, 0) AS m
WHERE rs.id = 3 AND rs.class_no = 9 AND rs.session = '2025-26'

UNION ALL

-- Student 4 marks (Sneha Roy)
SELECT rs.id, m.em, m.sk, m.mrk, m.abs, m.pra, m.pra_abs
FROM result_students rs,
(SELECT 4 as sid, 'monthly'  as em, 'hindi'             as sk, 22 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 4, 'monthly',  'math_home_science', 21, 0, 0, 0 UNION ALL
 SELECT 4, 'monthly',  'social_science',    23, 0, 0, 0 UNION ALL
 SELECT 4, 'monthly',  'science',           22, 0, 0, 0 UNION ALL
 SELECT 4, 'monthly',  'art',               21, 0, 0, 0 UNION ALL
 SELECT 4, 'half_yearly', 'hindi',          55, 0, 0, 0 UNION ALL
 SELECT 4, 'half_yearly', 'math_home_science', 54, 0, 0, 0 UNION ALL
 SELECT 4, 'half_yearly', 'social_science',  56, 0, 0, 0 UNION ALL
 SELECT 4, 'half_yearly', 'science',           55, 0, 0, 0 UNION ALL
 SELECT 4, 'half_yearly', 'art',               54, 0, 0, 0 UNION ALL
 SELECT 4, 'annual',   'hindi',             58, 0, 0, 0 UNION ALL
 SELECT 4, 'annual',   'math_home_science', 56, 0, 0, 0 UNION ALL
 SELECT 4, 'annual',   'social_science',    57, 0, 0, 0 UNION ALL
 SELECT 4, 'annual',   'science',           56, 0, 0, 0 UNION ALL
 SELECT 4, 'annual',   'art',               55, 0, 0, 0) AS m
WHERE rs.id = 4 AND rs.class_no = 9 AND rs.session = '2025-26'

UNION ALL

-- Student 5 marks (Aman Verma - FAIL)
SELECT rs.id, m.em, m.sk, m.mrk, m.abs, m.pra, m.pra_abs
FROM result_students rs,
(SELECT 5 as sid, 'monthly'  as em, 'hindi'             as sk, 18 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 5, 'monthly',  'math_home_science', 17, 0, 0, 0 UNION ALL
 SELECT 5, 'monthly',  'social_science',    19, 0, 0, 0 UNION ALL
 SELECT 5, 'monthly',  'science',           18, 0, 0, 0 UNION ALL
 SELECT 5, 'monthly',  'art',               17, 0, 0, 0 UNION ALL
 SELECT 5, 'half_yearly', 'hindi',          35, 0, 0, 0 UNION ALL
 SELECT 5, 'half_yearly', 'math_home_science', 25, 0, 0, 0 UNION ALL
 SELECT 5, 'half_yearly', 'social_science',    20, 0, 0, 0 UNION ALL
 SELECT 5, 'half_yearly', 'science',           22, 0, 0, 0 UNION ALL
 SELECT 5, 'half_yearly', 'art',               28, 0, 0, 0 UNION ALL
 SELECT 5, 'annual',   'hindi',             30, 0, 0, 0 UNION ALL
 SELECT 5, 'annual',   'math_home_science', 35, 0, 0, 0 UNION ALL
 SELECT 5, 'annual',   'social_science',    25, 0, 0, 0 UNION ALL
 SELECT 5, 'annual',   'science',           28, 0, 0, 0 UNION ALL
 SELECT 5, 'annual',   'art',               32, 0, 0, 0) AS m
WHERE rs.id = 5 AND rs.class_no = 9 AND rs.session = '2025-26'

UNION ALL

-- Student 6 marks (Kavya Menon - FAIL)
SELECT rs.id, m.em, m.sk, m.mrk, m.abs, m.pra, m.pra_abs
FROM result_students rs,
(SELECT 6 as sid, 'monthly'  as em, 'hindi'             as sk, 15 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 6, 'monthly',  'math_home_science', 12, 0, 0, 0 UNION ALL
 SELECT 6, 'monthly',  'social_science',    14, 0, 0, 0 UNION ALL
 SELECT 6, 'monthly',  'science',           13, 0, 0, 0 UNION ALL
 SELECT 6, 'monthly',  'art',               12, 0, 0, 0 UNION ALL
 SELECT 6, 'half_yearly', 'hindi',          30, 0, 0, 0 UNION ALL
 SELECT 6, 'half_yearly', 'math_home_science', 20, 0, 0, 0 UNION ALL
 SELECT 6, 'half_yearly', 'social_science',    18, 0, 0, 0 UNION ALL
 SELECT 6, 'half_yearly', 'science',           22, 0, 0, 0 UNION ALL
 SELECT 6, 'half_yearly', 'art',               15, 0, 0, 0 UNION ALL
 SELECT 6, 'annual',   'hindi',             25, 0, 0, 0 UNION ALL
 SELECT 6, 'annual',   'math_home_science', 25, 0, 0, 0 UNION ALL
 SELECT 6, 'annual',   'social_science',    20, 0, 0, 0 UNION ALL
 SELECT 6, 'annual',   'science',           20, 0, 0, 0 UNION ALL
 SELECT 6, 'annual',   'art',               18, 0, 0, 0) AS m
WHERE rs.id = 6 AND rs.class_no = 9 AND rs.session = '2025-26'

UNION ALL

-- Student 7 marks (Divya Agarwal - FAIL)
SELECT rs.id, m.em, m.sk, m.mrk, m.abs, m.pra, m.pra_abs
FROM result_students rs,
(SELECT 7 as sid, 'monthly'  as em, 'hindi'             as sk, 10 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 7, 'monthly',  'math_home_science', 8, 0, 0, 0 UNION ALL
 SELECT 7, 'monthly',  'social_science',    10, 0, 0, 0 UNION ALL
 SELECT 7, 'monthly',  'science',           8, 0, 0, 0 UNION ALL
 SELECT 7, 'monthly',  'art',               7, 0, 0, 0 UNION ALL
 SELECT 7, 'half_yearly', 'hindi',          20, 0, 0, 0 UNION ALL
 SELECT 7, 'half_yearly', 'math_home_science', 15, 0, 0, 0 UNION ALL
 SELECT 7, 'half_yearly', 'social_science',    12, 0, 0, 0 UNION ALL
 SELECT 7, 'half_yearly', 'science',           10, 0, 0, 0 UNION ALL
 SELECT 7, 'half_yearly', 'art',               8, 0, 0, 0 UNION ALL
 SELECT 7, 'annual',   'hindi',             15, 0, 0, 0 UNION ALL
 SELECT 7, 'annual',   'math_home_science', 18, 0, 0, 0 UNION ALL
 SELECT 7, 'annual',   'social_science',    14, 0, 0, 0 UNION ALL
 SELECT 7, 'annual',   'science',           12, 0, 0, 0 UNION ALL
 SELECT 7, 'annual',   'art',               10, 0, 0, 0) AS m
WHERE rs.id = 7 AND rs.class_no = 9 AND rs.session = '2025-26'

UNION ALL

-- Student 8 marks (Arjun Singh - FAIL)
SELECT rs.id, m.em, m.sk, m.mrk, m.abs, m.pra, m.pra_abs
FROM result_students rs,
(SELECT 8 as sid, 'monthly'  as em, 'hindi'             as sk, 5 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 8, 'monthly',  'math_home_science', 3, 0, 0, 0 UNION ALL
 SELECT 8, 'monthly',  'social_science',    4, 0, 0, 0 UNION ALL
 SELECT 8, 'monthly',  'science',           2, 0, 0, 0 UNION ALL
 SELECT 8, 'monthly',  'art',               3, 0, 0, 0 UNION ALL
 SELECT 8, 'half_yearly', 'hindi',          10, 0, 0, 0 UNION ALL
 SELECT 8, 'half_yearly', 'math_home_science', 5, 0, 0, 0 UNION ALL
 SELECT 8, 'half_yearly', 'social_science',    3, 0, 0, 0 UNION ALL
 SELECT 8, 'half_yearly', 'science',           2, 0, 0, 0 UNION ALL
 SELECT 8, 'half_yearly', 'art',               3, 0, 0, 0 UNION ALL
 SELECT 8, 'annual',   'hindi',             8, 0, 0, 0 UNION ALL
 SELECT 8, 'annual',   'math_home_science', 4, 0, 0, 0 UNION ALL
 SELECT 8, 'annual',   'social_science',    3, 0, 0, 0 UNION ALL
 SELECT 8, 'annual',   'science',           2, 0, 0, 0 UNION ALL
 SELECT 8, 'annual',   'art',               3, 0, 0, 0) AS m
WHERE rs.id = 8 AND rs.class_no = 9 AND rs.session = '2025-26';

-- --------------------------------------------------------------------------
-- 8. Seed result_marks for Class 11 (10 subjects × 3 exam types)
-- --------------------------------------------------------------------------
-- Class 11: monthly(100/50), half_yearly(100/50), annual(100/50) per subject
-- Theory marks out of 100, practical marks out of 30 where applicable
-- For non-practical subjects: practical_marks = 0, is_practical_absent = 0

INSERT INTO result_marks (student_id, exam_type, subject_key, marks, is_absent, practical_marks, is_practical_absent)
SELECT rs.id, m.em, m.sk, m.mrk, m.abs, m.pra, m.pra_abs
FROM result_students rs,
-- Student 1: Rohit Science (science_math stream) - PASS
(1, 'monthly'  as em, 'physics'             as sk, 85 as mrk, 0 as abs, 25 as pra, 0 as pra_abs UNION ALL
 SELECT 1, 'monthly',  'chemistry',        as sk, 82 as mrk, 0 as abs, 27 as pra, 0 as pra_abs UNION ALL
 SELECT 1, 'monthly',  'mathematics',      as sk, 90 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 1, 'monthly',  'biology',          as sk, 78 as mrk, 0 as abs, 23 as pra, 0 as pra_abs UNION ALL
 SELECT 1, 'monthly',  'hindi',            as sk, 92 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 1, 'monthly',  'english',          as sk, 95 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 1, 'half_yearly', 'physics',    as sk, 90 as mrk, 0 as abs, 28 as pra, 0 as pra_abs UNION ALL
 SELECT 1, 'half_yearly', 'chemistry',    as sk, 88 as mrk, 0 as abs, 29 as pra, 0 as pra_abs UNION ALL
 SELECT 1, 'half_yearly', 'mathematics',  as sk, 85 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 1, 'half_yearly', 'biology',       as sk, 82 as mrk, 0 as abs, 25 as pra, 0 as pra_abs UNION ALL
 SELECT 1, 'half_yearly', 'hindi',         as sk, 95 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 1, 'half_yearly', 'english',       as sk, 93 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 1, 'annual',   'physics',         as sk, 92 as mrk, 0 as abs, 29 as pra, 0 as pra_abs UNION ALL
 SELECT 1, 'annual',   'chemistry',       as sk, 90 as mrk, 0 as abs, 30 as pra, 0 as pra_abs UNION ALL
 SELECT 1, 'annual',   'mathematics',     as sk, 88 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 1, 'annual',   'biology',          as sk, 85 as mrk, 0 as abs, 27 as pra, 0 as pra_abs UNION ALL
 SELECT 1, 'annual',   'hindi',            as sk, 97 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 1, 'annual',   'english',          as sk, 96 as mrk, 0 as abs, 0 as pra, 0 as pra_abs) AS m
WHERE rs.id = 1 AND rs.class_no = 11 AND rs.session = '2025-26'

UNION ALL

-- Student 2: Pooja Math (science_math stream) - PASS
SELECT rs.id, m.em, m.sk, m.mrk, m.abs, m.pra, m.pra_abs
FROM result_students rs,
(SELECT 2 as sid, 'monthly'  as em, 'physics'             as sk, 80 as mrk, 0 as abs, 23 as pra, 0 as pra_abs UNION ALL
 SELECT 2, 'monthly',  'chemistry',        as sk, 78 as mrk, 0 as abs, 25 as pra, 0 as pra_abs UNION ALL
 SELECT 2, 'monthly',  'mathematics',      as sk, 85 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 2, 'monthly',  'biology',          as sk, 70 as mrk, 0 as abs, 20 as pra, 0 as pra_abs UNION ALL
 SELECT 2, 'monthly',  'hindi',            as sk, 90 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 2, 'monthly',  'english',          as sk, 92 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 2, 'half_yearly', 'physics',    as sk, 85 as mrk, 0 as abs, 27 as pra, 0 as pra_abs UNION ALL
 SELECT 2, 'half_yearly', 'chemistry',    as sk, 82 as mrk, 0 as abs, 28 as pra, 0 as pra_abs UNION ALL
 SELECT 2, 'half_yearly', 'mathematics',  as sk, 80 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 2, 'half_yearly', 'biology',       as sk, 75 as mrk, 0 as abs, 22 as pra, 0 as pra_abs UNION ALL
 SELECT 2, 'half_yearly', 'hindi',         as sk, 92 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 2, 'half_yearly', 'english',       as sk, 90 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 2, 'annual',   'physics',         as sk, 88 as mrk, 0 as abs, 29 as pra, 0 as pra_abs UNION ALL
 SELECT 2, 'annual',   'chemistry',       as sk, 85 as mrk, 0 as abs, 30 as pra, 0 as pra_abs UNION ALL
 SELECT 2, 'annual',   'mathematics',     as sk, 82 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 2, 'annual',   'biology',          as sk, 78 as mrk, 0 as abs, 24 as pra, 0 as pra_abs UNION ALL
 SELECT 2, 'annual',   'hindi',            as sk, 93 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 2, 'annual',   'english',          as sk, 91 as mrk, 0 as abs, 0 as pra, 0 as pra_abs) AS m
WHERE rs.id = 2 AND rs.class_no = 11 AND rs.session = '2025-26'

UNION ALL

-- Student 3: Amit Physics (science_math stream) - PASS
SELECT rs.id, m.em, m.sk, m.mrk, m.abs, m.pra, m.pra_abs
FROM result_students rs,
(SELECT 3 as sid, 'monthly'  as em, 'physics'             as sk, 72 as mrk, 0 as abs, 20 as pra, 0 as pra_abs UNION ALL
 SELECT 3, 'monthly',  'chemistry',        as sk, 68 as mrk, 0 as abs, 22 as pra, 0 as pra_abs UNION ALL
 SELECT 3, 'monthly',  'mathematics',      as sk, 75 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 3, 'monthly',  'biology',          as sk, 65 as mrk, 0 as abs, 18 as pra, 0 as pra_abs UNION ALL
 SELECT 3, 'monthly',  'hindi',            as sk, 88 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 3, 'monthly',  'english',          as sk, 85 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 3, 'half_yearly', 'physics',    as sk, 78 as mrk, 0 as abs, 25 as pra, 0 as pra_abs UNION ALL
 SELECT 3, 'half_yearly', 'chemistry',    as sk, 72 as mrk, 0 as abs, 24 as pra, 0 as pra_abs UNION ALL
 SELECT 3, 'half_yearly', 'mathematics',  as sk, 70 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 3, 'half_yearly', 'biology',       as sk, 68 as mrk, 0 as abs, 16 as pra, 0 as pra_abs UNION ALL
 SELECT 3, 'half_yearly', 'hindi',         as sk, 82 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 3, 'half_yearly', 'english',       as sk, 80 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 3, 'annual',   'physics',         as sk, 80 as mrk, 0 as abs, 27 as pra, 0 as pra_abs UNION ALL
 SELECT 3, 'annual',   'chemistry',       as sk, 75 as mrk, 0 as abs, 28 as pra, 0 as pra_abs UNION ALL
 SELECT 3, 'annual',   'mathematics',     as sk, 72 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 3, 'annual',   'biology',          as sk, 70 as mrk, 0 as abs, 19 as pra, 0 as pra_abs UNION ALL
 SELECT 3, 'annual',   'hindi',            as sk, 85 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 3, 'annual',   'english',          as sk, 82 as mrk, 0 as abs, 0 as pra, 0 as pra_abs) AS m
WHERE rs.id = 3 AND rs.class_no = 11 AND rs.session = '2025-26'

UNION ALL

-- Student 4: Kavya Bio (science_bio stream) - PASS
SELECT rs.id, m.em, m.sk, m.mrk, m.abs, m.pra, m.pra_abs
FROM result_students rs,
(SELECT 4 as sid, 'monthly'  as em, 'physics'             as sk, 75 as mrk, 0 as abs, 22 as pra, 0 as pra_abs UNION ALL
 SELECT 4, 'monthly',  'chemistry',        as sk, 72 as mrk, 0 as abs, 20 as pra, 0 as pra_abs UNION ALL
 SELECT 4, 'monthly',  'mathematics',      as sk, 80 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 4, 'monthly',  'biology',          as sk, 88 as mrk, 0 as abs, 25 as pra, 0 as pra_abs UNION ALL
 SELECT 4, 'monthly',  'hindi',            as sk, 85 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 4, 'monthly',  'english',          as sk, 88 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 4, 'half_yearly', 'physics',    as sk, 82 as mrk, 0 as abs, 25 as pra, 0 as pra_abs UNION ALL
 SELECT 4, 'half_yearly', 'chemistry',    as sk, 78 as mrk, 0 as abs, 27 as pra, 0 as pra_abs UNION ALL
 SELECT 4, 'half_yearly', 'mathematics',  as sk, 85 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 4, 'half_yearly', 'biology',       as sk, 90 as mrk, 0 as abs, 28 as pra, 0 as pra_abs UNION ALL
 SELECT 4, 'half_yearly', 'hindi',         as sk, 88 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 4, 'half_yearly', 'english',       as sk, 85 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 4, 'annual',   'physics',         as sk, 85 as mrk, 0 as abs, 28 as pra, 0 as pra_abs UNION ALL
 SELECT 4, 'annual',   'chemistry',       as sk, 82 as mrk, 0 as abs, 30 as pra, 0 as pra_abs UNION ALL
 SELECT 4, 'annual',   'mathematics',     as sk, 88 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 4, 'annual',   'biology',          as sk, 92 as mrk, 0 as abs, 27 as pra, 0 as pra_abs UNION ALL
 SELECT 4, 'annual',   'hindi',            as sk, 90 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 4, 'annual',   'english',          as sk, 91 as mrk, 0 as abs, 0 as pra, 0 as pra_abs) AS m
WHERE rs.id = 4 AND rs.class_no = 11 AND rs.session = '2025-26'

UNION ALL

-- Student 5: Sameer L (science_math stream) - FAIL
SELECT rs.id, m.em, m.sk, m.mrk, m.abs, m.pra, m.pra_abs
FROM result_students rs,
(SELECT 5 as sid, 'monthly'  as em, 'physics'             as sk, 40 as mrk, 0 as abs, 10 as pra, 0 as pra_abs UNION ALL
 SELECT 5, 'monthly',  'chemistry',        as sk, 35 as mrk, 0 as abs, 8 as pra, 0 as pra_abs UNION ALL
 SELECT 5, 'monthly',  'mathematics',      as sk, 30 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 5, 'monthly',  'biology',          as sk, 25 as mrk, 0 as abs, 5 as pra, 0 as pra_abs UNION ALL
 SELECT 5, 'monthly',  'hindi',            as sk, 45 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 5, 'monthly',  'english',          as sk, 40 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 5, 'half_yearly', 'physics',    as sk, 45 as mrk, 0 as abs, 12 as pra, 0 as pra_abs UNION ALL
 SELECT 5, 'half_yearly', 'chemistry',    as sk, 40 as mrk, 0 as abs, 10 as pra, 0 as pra_abs UNION ALL
 SELECT 5, 'half_yearly', 'mathematics',  as sk, 35 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 5, 'half_yearly', 'biology',       as sk, 30 as mrk, 0 as abs, 5 as pra, 0 as pra_abs UNION ALL
 SELECT 5, 'half_yearly', 'hindi',         as sk, 48 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 5, 'half_yearly', 'english',       as sk, 42 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 5, 'annual',   'physics',         as sk, 50 as mrk, 0 as abs, 15 as pra, 0 as pra_abs UNION ALL
 SELECT 5, 'annual',   'chemistry',       as sk, 45 as mrk, 0 as abs, 12 as pra, 0 as pra_abs UNION ALL
 SELECT 5, 'annual',   'mathematics',     as sk, 40 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 5, 'annual',   'biology',          as sk, 35 as mrk, 0 as abs, 5 as pra, 0 as pra_abs UNION ALL
 SELECT 5, 'annual',   'hindi',            as sk, 52 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 5, 'annual',   'english',          as sk, 48 as mrk, 0 as abs, 0 as pra, 0 as pra_abs) AS m
WHERE rs.id = 5 AND rs.class_no = 11 AND rs.session = '2025-26'

UNION ALL

-- Student 6: Neha Arts (arts stream) - FAIL
SELECT rs.id, m.em, m.sk, m.mrk, m.abs, m.pra, m.pra_abs
FROM result_students rs,
(SELECT 6 as sid, 'monthly'  as em, 'physics'             as sk, 50 as mrk, 0 as abs, 15 as pra, 0 as pra_abs UNION ALL
 SELECT 6, 'monthly',  'chemistry',        as sk, 45 as mrk, 0 as abs, 12 as pra, 0 as pra_abs UNION ALL
 SELECT 6, 'monthly',  'mathematics',      as sk, 40 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 6, 'monthly',  'biology',          as sk, 30 as mrk, 0 as abs, 8 as pra, 0 as pra_abs UNION ALL
 SELECT 6, 'monthly',  'hindi',            as sk, 55 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 6, 'monthly',  'english',          as sk, 50 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 6, 'half_yearly', 'physics',    as sk, 55 as mrk, 0 as abs, 18 as pra, 0 as pra_abs UNION ALL
 SELECT 6, 'half_yearly', 'chemistry',    as sk, 50 as mrk, 0 as abs, 15 as pra, 0 as pra_abs UNION ALL
 SELECT 6, 'half_yearly', 'mathematics',  as sk, 45 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 6, 'half_yearly', 'biology',       as sk, 35 as mrk, 0 as abs, 8 as pra, 0 as pra_abs UNION ALL
 SELECT 6, 'half_yearly', 'hindi',         as sk, 60 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 6, 'half_yearly', 'english',       as sk, 55 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 6, 'annual',   'physics',         as sk, 60 as mrk, 0 as abs, 20 as pra, 0 as pra_abs UNION ALL
 SELECT 6, 'annual',   'chemistry',       as sk, 55 as mrk, 0 as abs, 22 as pra, 0 as pra_abs UNION ALL
 SELECT 6, 'annual',   'mathematics',     as sk, 50 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 6, 'annual',   'biology',          as sk, 40 as mrk, 0 as abs, 10 as pra, 0 as pra_abs UNION ALL
 SELECT 6, 'annual',   'hindi',            as sk, 65 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 6, 'annual',   'english',          as sk, 60 as mrk, 0 as abs, 0 as pra, 0 as pra_abs) AS m
WHERE rs.id = 6 AND rs.class_no = 11 AND rs.session = '2025-26'

UNION ALL

-- Student 7: Vikram Streams (common stream) - FAIL
SELECT rs.id, m.em, m.sk, m.mrk, m.abs, m.pra, m.pra_abs
FROM result_students rs,
(SELECT 7 as sid, 'monthly'  as em, 'physics'             as sk, 30 as mrk, 0 as abs, 8 as pra, 0 as pra_abs UNION ALL
 SELECT 7, 'monthly',  'chemistry',        as sk, 25 as mrk, 0 as abs, 5 as pra, 0 as pra_abs UNION ALL
 SELECT 7, 'monthly',  'mathematics',      as sk, 20 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 7, 'monthly',  'biology',          as sk, 15 as mrk, 0 as abs, 3 as pra, 0 as pra_abs UNION ALL
 SELECT 7, 'monthly',  'hindi',            as sk, 35 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 7, 'monthly',  'english',          as sk, 30 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 7, 'half_yearly', 'physics',    as sk, 35 as mrk, 0 as abs, 10 as pra, 0 as pra_abs UNION ALL
 SELECT 7, 'half_yearly', 'chemistry',    as sk, 20 as mrk, 0 as abs, 5 as pra, 0 as pra_abs UNION ALL
 SELECT 7, 'half_yearly', 'mathematics',  as sk, 18 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 7, 'half_yearly', 'biology',       as sk, 12 as mrk, 0 as abs, 2 as pra, 0 as pra_abs UNION ALL
 SELECT 7, 'half_yearly', 'hindi',         as sk, 40 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 7, 'half_yearly', 'english',       as sk, 35 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 7, 'annual',   'physics',         as sk, 40 as mrk, 0 as abs, 12 as pra, 0 as pra_abs UNION ALL
 SELECT 7, 'annual',   'chemistry',       as sk, 30 as mrk, 0 as abs, 8 as pra, 0 as pra_abs UNION ALL
 SELECT 7, 'annual',   'mathematics',     as sk, 25 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 7, 'annual',   'biology',          as sk, 18 as mrk, 0 as abs, 3 as pra, 0 as pra_abs UNION ALL
 SELECT 7, 'annual',   'hindi',            as sk, 45 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 7, 'annual',   'english',          as sk, 40 as mrk, 0 as abs, 0 as pra, 0 as pra_abs) AS m
WHERE rs.id = 7 AND rs.class_no = 11 AND rs.session = '2025-26'

UNION ALL

-- Student 8: Riya Math (science_math stream) - FAIL
SELECT rs.id, m.em, m.sk, m.mrk, m.abs, m.pra, m.pra_abs
FROM result_students rs,
(SELECT 8 as sid, 'monthly'  as em, 'physics'             as sk, 55 as mrk, 0 as abs, 18 as pra, 0 as pra_abs UNION ALL
 SELECT 8, 'monthly',  'chemistry',        as sk, 50 as mrk, 0 as abs, 15 as pra, 0 as pra_abs UNION ALL
 SELECT 8, 'monthly',  'mathematics',      as sk, 45 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 8, 'monthly',  'biology',          as sk, 35 as mrk, 0 as abs, 8 as pra, 0 as pra_abs UNION ALL
 SELECT 8, 'monthly',  'hindi',            as sk, 60 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 8, 'monthly',  'english',          as sk, 58 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 8, 'half_yearly', 'physics',    as sk, 60 as mrk, 0 as abs, 20 as pra, 0 as pra_abs UNION ALL
 SELECT 8, 'half_yearly', 'chemistry',    as sk, 55 as mrk, 0 as abs, 18 as pra, 0 as pra_abs UNION ALL
 SELECT 8, 'half_yearly', 'mathematics',  as sk, 50 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 8, 'half_yearly', 'biology',       as sk, 40 as mrk, 0 as abs, 8 as pra, 0 as pra_abs UNION ALL
 SELECT 8, 'half_yearly', 'hindi',         as sk, 65 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 8, 'half_yearly', 'english',       as sk, 62 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 8, 'annual',   'physics',         as sk, 65 as mrk, 0 as abs, 22 as pra, 0 as pra_abs UNION ALL
 SELECT 8, 'annual',   'chemistry',       as sk, 60 as mrk, 0 as abs, 20 as pra, 0 as pra_abs UNION ALL
 SELECT 8, 'annual',   'mathematics',     as sk, 55 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 8, 'annual',   'biology',          as sk, 45 as mrk, 0 as abs, 8 as pra, 0 as pra_abs UNION ALL
 SELECT 8, 'annual',   'hindi',            as sk, 70 as mrk, 0 as abs, 0 as pra, 0 as pra_abs UNION ALL
 SELECT 8, 'annual',   'english',          as sk, 68 as mrk, 0 as abs, 0 as pra, 0 as pra_abs) AS m
WHERE rs.id = 8 AND rs.class_no = 11 AND rs.session = '2025-26';