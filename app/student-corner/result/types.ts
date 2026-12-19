export type ExamType = "MONTHLY" | "HALF_YEARLY" | "ANNUAL";

export interface SubjectMarks {
  max: number | null;
  obtain: number | null;
  isAbsent?: boolean;
  theory?: number | null;
  practical?: number | null;
  isPracticalAbsent?: boolean;
}

export interface ResultSubject {
  subject: string;
  subjectKey?: string;
  isAggregate?: boolean;
  hasPractical?: boolean;
  monthly: SubjectMarks;
  halfYearly: SubjectMarks;
  annual: SubjectMarks;
  total: SubjectMarks;
}

export interface ExamSummary {
  max: number | null;
  obtain: number | null;
}

export interface ResultData {
  schoolName?: string;
  studentName: string;
  fatherName: string;
  motherName: string;
  registrationNo: string;
  dateOfBirth: string | null;
  class: string;
  stream?: string | null;
  rollNo: string;
  session: string;
  subjects: ResultSubject[];
  exams: Record<ExamType, ExamSummary>;
  total: {
    max: number | null;
    obtain: number | null;
    percentage: number | null;
    status: "PASS" | "FAIL";
    division?: string | null;
    rank?: number | null;
  };
}
