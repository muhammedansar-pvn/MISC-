import { AcademicYear, ClassModel, Subject } from './academic';
import { StudentProfile } from './student';

export interface Exam {
  _id: string;
  name?: string;
  title?: string;
  code?: string;
  examName?: string;
  examCode?: string;
  description?: string;
  term?: string;
  examType?: string;
  academicYearId?: string | AcademicYear;
  startDate?: string;
  endDate?: string;
  registrationStartDate?: string;
  registrationEndDate?: string;
  eligibleClassIds?: any[];
  subjectIds?: any[];
  fee?: number;
  status: string;
  publishedAt?: string;
  resultPublicationDate?: string | null;
  registeredStudentsCount?: number;
  registrationState?: string;
  isRegistrationOpen?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ExamPayload {
  name?: string;
  title?: string;
  code?: string;
  examName?: string;
  examCode?: string;
  description?: string;
  term?: string;
  examType?: string;
  academicYearId?: string;
  startDate?: string;
  endDate?: string;
  examStartDate?: string;
  examEndDate?: string;
  registrationStartDate?: string;
  registrationEndDate?: string;
  resultPublicationDate?: string | null;
  eligibleClassIds?: string[];
  subjectIds?: string[];
  fee?: number;
  status?: string;
  publishedAt?: string;
  [key: string]: any;
}


export interface ExamSchedule {
  _id: string;
  examId?: string | Exam;
  classId?: string | ClassModel;
  subjectId?: string | Subject;
  examDate: string;
  startTime: string;
  endTime: string;
  maxMarks: number;
  passingMarks?: number;
  passMarks?: number;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ExamSchedulePayload {
  examId: string;
  classId?: string;
  subjectId: string;
  examDate: string;
  startTime: string;
  endTime: string;
  maxMarks: number;
  passingMarks?: number;
  passMarks?: number;
  status?: string;
  [key: string]: any;
}

export interface ExamRegistration {
  _id: string;
  studentId?: string | StudentProfile | any;
  examId?: string | Exam | any;
  institutionId?: any;
  rollNumber?: string;
  registrationNumber?: string;
  registrationStatus?: string;
  feePayment?: ExamFeePayment | null;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
}

/** Exam fee is paid in person at the office and confirmed by an administrator. */
export interface ExamFeePayment {
  isPaid: boolean;
  amount?: number;
  receiptNumber?: string;
  remarks?: string;
  confirmedAt?: string;
  confirmedBy?: string;
}

export type ExamFeeStatus = 'PAID' | 'PAY_AT_OFFICE' | 'UNPAID';


export interface ExamRegistrationPayload {
  studentId?: string;
  examId: string;
  registrationStatus?: string;
  status?: string;
  [key: string]: any;
}

export interface AvailableExamForRegistration {
  _id: string;
  title: string;
  name?: string;
  code: string;
  term?: string;
  examType?: string;
  startDate: string;
  endDate: string;
  registrationStartDate?: string | null;
  registrationEndDate?: string | null;
  fee: number;
  status: string;
  academicYear?: any;
  eligibleClasses?: any[];
  schedulesCount: number;
  schedules?: ExamSchedule[];
  isRegistered: boolean;
  isPaid?: boolean;
  feeStatus?: ExamFeeStatus;
  registration?: {
    _id: string;
    rollNumber: string;
    registrationStatus: string;
    feeStatus: ExamFeeStatus;
    isPaid: boolean;
    feePayment?: ExamFeePayment | null;
    createdAt?: string;
  } | null;
  isRegistrationOpen: boolean;
  registrationCloseReason?: string | null;
}

export interface MarkEntry {
  _id: string;
  examId?: string | Exam | any;
  examScheduleId?: string | ExamSchedule | any;
  studentId?: string | StudentProfile | any;
  subjectId?: string | any;
  evaluatorId?: string | any;
  marksObtained: number;
  isAbsent?: boolean;
  isVerified?: boolean;
  status?: string;
  verifiedBy?: any;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: any;
}


export interface MarkEntryPayload {
  examScheduleId: string;
  studentId: string;
  marksObtained: number;
  [key: string]: any;
}

export interface SubjectResultItem {
  subjectId: string | Subject | any;
  subjectName: string;
  subjectCode?: string;
  marksObtained: number;
  maxMarks: number;
  passMarks: number;
  grade: string;
  isAbsent?: boolean;
  resultStatus: 'PASSED' | 'FAILED' | string;
}

export interface ExamResult {
  _id: string;
  studentId?: string | StudentProfile | any;
  examId?: string | Exam | any;
  classId?: string | ClassModel | any;
  academicYearId?: string | AcademicYear | any;
  totalMarks?: number;
  totalMarksObtained?: number;
  totalMaxMarks?: number;
  percentage: number;
  grade: string;
  sgpa?: number | string;
  resultStatus?: 'PASSED' | 'FAILED' | 'WITHHELD' | 'PASS' | 'FAIL' | string;
  subjectResults?: SubjectResultItem[];
  status?: string;
  publishedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface GenerateExamResultsPayload {
  examId: string;
  classId?: string;
  [key: string]: any;
}
