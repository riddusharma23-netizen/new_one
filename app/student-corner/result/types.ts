export type ExamType = "MONTHLY" | "HALF_YEARLY" | "ANNUAL";

export interface SubjectMarks {
  max: number | null;
  obtain: number | null;
  isAbsent?: boolean;
}

export interface ResultSubject {
  subject: string;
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
