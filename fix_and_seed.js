const mysql = require('mysql2/promise');

async function fixDB() {
  const con = await mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'cdic',
    port: 3306,
  });

  // Helper function to check if column exists
  async function columnExists(tableName, columnName) {
    const [rows] = await con.execute(
      "SELECT COUNT(*) AS cnt FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?",
      [tableName, columnName]
    );
    const cnt = rows[0]['cnt'];
    return cnt > 0;
  }

  // 1. Add half_yearly_practical_max to result_subject_config
  if (!await columnExists('result_subject_config', 'half_yearly_practical_max')) {
    await con.execute("ALTER TABLE result_subject_config ADD COLUMN half_yearly_practical_max DECIMAL(6,2) NOT NULL DEFAULT 0 AFTER annual_max");
    console.log('Added half_yearly_practical_max to result_subject_config');
  } else {
    console.log('half_yearly_practical_max already exists');
  }

  // 2. Add annual_practical_max to result_subject_config
  if (!await columnExists('result_subject_config', 'annual_practical_max')) {
    await con.execute("ALTER TABLE result_subject_config ADD COLUMN annual_practical_max DECIMAL(6,2) NOT NULL DEFAULT 0 AFTER half_yearly_practical_max");
    console.log('Added annual_practical_max to result_subject_config');
  } else {
    console.log('annual_practical_max already exists');
  }

  // 3. Add is_aggregate to result_subject_config
  if (!await columnExists('result_subject_config', 'is_aggregate')) {
    await con.execute("ALTER TABLE result_subject_config ADD COLUMN is_aggregate TINYINT(1) NOT NULL DEFAULT 1 AFTER annual_practical_max");
    console.log('Added is_aggregate to result_subject_config');
  } else {
    console.log('is_aggregate already exists');
  }

  // 4. Add stream to result_subject_config
  if (!await columnExists('result_subject_config', 'stream')) {
    await con.execute("ALTER TABLE result_subject_config ADD COLUMN stream VARCHAR(30) NULL AFTER is_aggregate");
    console.log('Added stream to result_subject_config');
  } else {
    console.log('stream already exists');
  }

  // 5. Add stream to result_students
  if (!await columnExists('result_students', 'stream')) {
    await con.execute("ALTER TABLE result_students ADD COLUMN stream VARCHAR(30) NULL AFTER class_no");
    console.log('Added stream to result_students');
  } else {
    console.log('stream already exists in result_students');
  }

  // 6. Add practical_marks to result_marks
  if (!await columnExists('result_marks', 'practical_marks')) {
    await con.execute("ALTER TABLE result_marks ADD COLUMN practical_marks DECIMAL(6,2) NULL AFTER is_absent");
    console.log('Added practical_marks to result_marks');
  } else {
    console.log('practical_marks already exists');
  }

  // 7. Add is_practical_absent to result_marks
  if (!await columnExists('result_marks', 'is_practical_absent')) {
    await con.execute("ALTER TABLE result_marks ADD COLUMN is_practical_absent TINYINT(1) NOT NULL DEFAULT 0 AFTER practical_marks");
    console.log('Added is_practical_absent to result_marks');
  } else {
    console.log('is_practical_absent already exists');
  }

  // Now seed the data

  // 8. Seed result_subject_config for Class 9
  await con.execute("DELETE FROM result_subject_config WHERE class_no = 9");
  await con.execute("INSERT INTO result_subject_config (class_no, subject_key, subject_name, display_order, monthly_max, half_yearly_max, annual_max, half_yearly_practical_max, annual_practical_max, is_aggregate, stream) VALUES (9, 'hindi', 'हिन्दी', 1, 30, 70, 70, 0, 0, 1, NULL),(9, 'english', 'अंग्रेजी', 2, 30, 70, 70, 0, 0, 1, NULL),(9, 'math_home_science', 'गणित/गृह विज्ञान', 3, 30, 70, 70, 0, 0, 1, NULL),(9, 'social_science', 'सामाजिक विज्ञान', 4, 30, 70, 70, 0, 0, 1, NULL),(9, 'science', 'विज्ञान', 5, 30, 70, 70, 0, 0, 1, NULL),(9, 'art', 'कला', 6, 30, 70, 70, 0, 0, 1, NULL)");
  console.log('Seeded Class 9 subject config');

  // 9. Seed result_subject_config for Class 11
  await con.execute("DELETE FROM result_subject_config WHERE class_no = 11");
  await con.execute("INSERT INTO result_subject_config (class_no, subject_key, subject_name, display_order, monthly_max, half_yearly_max, annual_max, half_yearly_practical_max, annual_practical_max, is_aggregate, stream) VALUES (11, 'hindi', 'हिन्दी', 1, 0, 100, 100, 0, 0, 1, 'common'),(11, 'english', 'अंग्रेजी', 2, 0, 100, 100, 0, 0, 1, 'common'),(11, 'physics', 'भौतिक विज्ञान', 3, 0, 100, 100, 30, 30, 1, 'science'),(11, 'chemistry', 'रसायन विज्ञान', 4, 0, 100, 100, 30, 30, 1, 'science'),(11, 'mathematics', 'गणित', 5, 0, 100, 100, 0, 0, 1, 'science_math'),(11, 'biology', 'जीव विज्ञान', 6, 0, 100, 100, 30, 30, 1, 'science_bio'),(11, 'sociology', 'समाज शास्त्र', 7, 0, 100, 100, 0, 0, 1, 'arts'),(11, 'home_science', 'गृह विज्ञान', 8, 0, 100, 100, 30, 30, 1, 'arts'),(11, 'art', 'कला', 9, 0, 100, 100, 0, 0, 1, 'arts'),(11, 'naitik_khel', 'नै. खेल एवं शारी. शिक्षा', 10, 0, 100, 100, 30, 30, 0, 'common')");
  console.log('Seeded Class 11 subject config');

  // 10. Ensure result_sessions exist
  await con.execute("INSERT IGNORE INTO result_sessions (name, active) VALUES ('2024-25', 1)");
  await con.execute("INSERT IGNORE INTO result_sessions (name, active) VALUES ('2025-26', 1)");
  console.log('Ensured result_sessions exist');

  // 11. Seed result_batches for Classes 9 and 11
  await con.execute("DELETE FROM result_batches WHERE session = '2025-26' AND class_no IN (9, 11)");
  await con.execute("INSERT INTO result_batches (session, class_no, is_published, original_filename, total_rows, imported_rows, skipped_rows, uploaded_by) VALUES ('2025-26', 9, 0, 'class9_dummy_import.xlsx', 0, 0, 0, 1), ('2025-26', 11, 0, 'class11_dummy_import.xlsx', 0, 0, 0, 1)");
  console.log('Seeded result_batches for Classes 9 and 11');

  // 12. Seed result_students for Class 9
  await con.execute("DELETE FROM result_students WHERE class_no = 9 AND session = '2025-26'");
  await con.execute("INSERT INTO result_students (batch_id, session, class_no, roll_no, register_no, name, name_normalized, father_name, mother_name, dob, monthly_total, half_yearly_total, annual_total, grand_total, percentage, result, stream) SELECT rb.id, '2025-26', 9, s.roll_no, s.register_no, s.name, s.name_normalized, s.father_name, s.mother_name, s.dob, s.monthly_total, s.half_yearly_total, s.annual_total, s.grand_total, s.percentage, s.result, NULL as stream FROM (VALUES (1, 'REG-901', 'Ankit Sharma', 'Rajesh Sharma', 'Sunita Sharma', '2013-04-15', 210, 480, 510, 1200, 83.33, 'PASS'), (2, 'REG-902', 'Priya Singh', 'Vijay Singh', 'Malti Singh', '2013-05-20', 195, 440, 475, 1110, 79.17, 'PASS'), (3, 'REG-903', 'Rohit Patel', 'Mahendra Patel', 'Kusum Patel', '2013-06-10', 165, 380, 410, 955, 71.67, 'PASS'), (4, 'REG-904', 'Sneha Roy', 'Amit Roy', 'Sumitra Roy', '2013-07-22', 140, 320, 350, 810, 67.50, 'PASS'), (5, 'REG-905', 'Aman Verma', 'Suresh Verma', 'Anju Verma', '2013-08-05', 100, 200, 240, 540, 45.00, 'FAIL'), (6, 'REG-906', 'Kavya Menon', 'Kailash Menon', 'Sreela Menon', '2013-09-12', 85, 150, 180, 415, 34.58, 'FAIL'), (7, 'REG-907', 'Divya Agarwal', 'Prakash Agarwal', 'Neelam Agarwal', '2013-10-18', 60, 100, 130, 290, 24.17, 'FAIL'), (8, 'REG-908', 'Arjun Singh', 'Raghubir Singh', 'Kamlesh Singh', '2013-11-30', 30, 50, 70, 150, 12.50, 'FAIL')) AS s(roll_no, register_no, name, father_name, mother_name, dob, monthly_total, half_yearly_total, annual_total, grand_total, percentage, result) JOIN result_batches rb ON rb.session = '2025-26' AND rb.class_no = 9");
  console.log('Seeded Class 9 students');

  // 13. Seed result_students for Class 11
  await con.execute("DELETE FROM result_students WHERE class_no = 11 AND session = '2025-26'");
  await con.execute("INSERT INTO result_students (batch_id, session, class_no, roll_no, register_no, name, name_normalized, father_name, mother_name, dob, monthly_total, half_yearly_total, annual_total, grand_total, percentage, result, stream) SELECT rb.id, '2025-26', 11, s.roll_no, s.register_no, s.name, s.name_normalized, s.father_name, s.mother_name, s.dob, s.monthly_total, s.half_yearly_total, s.annual_total, s.grand_total, s.percentage, s.result, s.stream FROM (VALUES (1, 'REG-1101', 'Rohit Science', 'Prakash Science', 'Reema Science', '2007-03-15', 350, 560, 620, 1530, 76.50, 'PASS', 'science_math'), (2, 'REG-1102', 'Pooja Math', 'Sunil Math', 'Anita Math', '2007-04-20', 330, 520, 580, 1430, 71.50, 'PASS', 'science_math'), (3, 'REG-1103', 'Amit Physics', 'Rajesh Physics', 'Sneh Physics', '2007-05-10', 280, 440, 490, 1210, 60.50, 'PASS', 'science_math'), (4, 'REG-1104', 'Kavya Bio', 'Vinay Bio', 'Sunita Bio', '2007-06-15', 300, 480, 540, 1320, 66.00, 'PASS', 'science_bio'), (5, 'REG-1105', 'Sameer L', 'Ravi L', 'Sunita L', '2007-07-22', 150, 200, 250, 600, 30.00, 'FAIL', 'science_math'), (6, 'REG-1106', 'Neha Arts', 'Gopal Arts', 'Kamla Arts', '2007-08-05', 180, 250, 300, 730, 36.50, 'FAIL', 'arts'), (7, 'REG-1107', 'Vikram Streams', 'Vijay Streams', 'Kavita Streams', '2007-09-12', 100, 120, 140, 360, 18.00, 'FAIL', 'common'), (8, 'REG-1108', 'Riya Math', 'Ramesh Math', 'Sunita Math', '2007-10-18', 200, 300, 350, 850, 42.50, 'FAIL', 'science_math')) AS s(roll_no, register_no, name, father_name, mother_name, dob, monthly_total, half_yearly_total, annual_total, grand_total, percentage, result, stream) JOIN result_batches rb ON rb.session = '2025-26' AND rb.class_no = 11");
  console.log('Seeded Class 11 students');

  await con.end();
  console.log('Database fix and seeding complete!');
}

fixDB().catch(e => console.error('Error:', e));