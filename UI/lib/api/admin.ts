import { fetchApi, fetchApiWithAuth, API_BASE_URL } from './client';
import { Category, InstructorBrief, CourseListItem, CourseListResponse, LessonBrief, LessonFull, ModuleOut, CourseDetail, MaterialOut, QuizQuestionOut, QuizOut, FlashcardOut, FlashcardDeckOut, DeviceInfo, VideoProgress, QuizResult, FlashcardSession, ActivityDetails, TrackActivityRequest, StartSessionRequest, SessionResponse, HeartbeatRequest, StudentActivitySummary, CourseEngagementSummary, EnrollmentOut, ProgressUpdate, LessonProgressOut, ResumeAnalysis, StudentProfile, CompanyProfile, JobSkillInput, JobCreatePayload, JobSkillOut, JobOut, SkillBrief, MatchBreakdown, MatchedSkill, MissingSkill, SkillSummary, GapCourse, CompanyBrief, JobListItem, CompanyDetail, JobDetailFull, ApplicationOut, ApplyPayload, DashboardStats, EnrolledCourseSummary, RecentActivityItem, StudentDashboardData, AdminDashboardData, DashboardChartData, AdminUser, AdminCourse, AdminJob, JobApplicant, CompanyCandidate, Notification, CourseReview, ReviewStats, Certificate, PaymentOrderResponse, VerifyPaymentResponse, PaymentRecord, PaymentHistoryResponse, ActivityType } from './types';
import * as T from './types';

export async function getAdminDashboard(): Promise<AdminDashboardData> {
  return fetchApiWithAuth<AdminDashboardData>("/admin/dashboard");
}

export async function getAdminDashboardCharts(): Promise<DashboardChartData> {
  return fetchApiWithAuth<DashboardChartData>("/admin/dashboard/charts");
}

// ── Student progress reporting ──

export interface CourseProgressRow {
  course_id: number;
  title: string;
  is_published: boolean;
  enrolled: number;
  avg_progress: number;
  completed: number;
  in_progress: number;
  not_started: number;
}

export interface EnrollmentProgressRow {
  enrollment_id: number;
  student_id: number;
  email: string;
  name: string;
  course_id: number;
  course_title: string;
  status: string;
  progress_percentage: number;
  enrolled_at: string;
  completed_at: string | null;
  total_modules: number;
  completed_modules: number;
  total_lessons: number;
  completed_lessons: number;
  last_active: string | null;
}

export async function getProgressByCourse(): Promise<{ courses: CourseProgressRow[] }> {
  return fetchApiWithAuth("/admin/progress/courses");
}

export async function getProgressEnrollments(params: {
  course_id?: number;
  search?: string;
  limit?: number;
  offset?: number;
}): Promise<{ rows: EnrollmentProgressRow[]; total: number }> {
  const q = new URLSearchParams();
  if (params.course_id) q.set("course_id", String(params.course_id));
  if (params.search) q.set("search", params.search);
  if (params.limit) q.set("limit", String(params.limit));
  if (params.offset) q.set("offset", String(params.offset));
  return fetchApiWithAuth(`/admin/progress/enrollments?${q.toString()}`);
}
