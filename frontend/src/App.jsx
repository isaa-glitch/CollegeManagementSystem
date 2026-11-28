import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

// Layouts
import AdminLayout from "./layouts/AdminLayout";
import TeacherLayout from "./layouts/TeacherLayout";
import StudentLayout from "./layouts/StudentLayout";

// Auth Pages
import Login from "./pages/auth/Login";
import ChangePassword from "./pages/auth/ChangePassword";
import Unauthorized from "./pages/auth/Unauthorized";

// Admin Pages
import AdminDashboard from "./pages/admin/Dashboard";
import AdminTeachers from "./pages/admin/Teachers";
import AdminStudents from "./pages/admin/Students";
import AdminStudentImport from "./pages/admin/StudentImport";
import AdminCourses from "./pages/admin/Courses";
import AdminSubjects from "./pages/admin/Subjects";
import AdminAssignments from "./pages/admin/Assignments";
import AdminSettings from "./pages/admin/Settings";
import AdminAttendanceCorrection from "./pages/admin/AttendanceCorrection";
import AdminReports from "./pages/admin/Reports";
import AdminNotices from "./pages/admin/Notices";
import AdminAuditLog from "./pages/admin/AuditLog";

// Teacher Pages
import TeacherDashboard from "./pages/teacher/Dashboard";
import TeacherMarkAttendance from "./pages/teacher/MarkAttendance";
import TeacherEditAttendance from "./pages/teacher/EditAttendance";
import TeacherHistory from "./pages/teacher/History";
import TeacherClassReport from "./pages/teacher/ClassReport";
import TeacherDefaulters from "./pages/teacher/Defaulters";
import TeacherLeaves from "./pages/teacher/Leaves";
import TeacherNotices from "./pages/teacher/Notices";
import TeacherProfile from "./pages/teacher/Profile";

// Student Pages
import StudentDashboard from "./pages/student/Dashboard";
import StudentSubjects from "./pages/student/Subjects";
import StudentSubjectDetail from "./pages/student/SubjectDetail";
import StudentCalendar from "./pages/student/Calendar";
import StudentLeaveApply from "./pages/student/LeaveApply";
import StudentLeaveStatus from "./pages/student/LeaveStatus";
import StudentNotices from "./pages/student/Notices";
import StudentProfile from "./pages/student/Profile";
import LandingPage from "./pages/LandingPage";

function HomeRedirect() {
  const { loading } = useAuth();
  if (loading) return null;
  return <LandingPage />;
}

function DashboardRedirect() {
  const { user, isAuthenticated, loading } = useAuth();
  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.role === "admin") return <Navigate to="/admin" replace />;
  if (user?.role === "teacher") return <Navigate to="/teacher" replace />;
  if (user?.role === "student") return <Navigate to="/student" replace />;
  return <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      {/* Root & Public Auth */}
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/dashboard" element={<DashboardRedirect />} />
      <Route path="/login" element={<Login />} />
      <Route path="/unauthorized" element={<Unauthorized />} />
      <Route
        path="/change-password"
        element={
          <ProtectedRoute>
            <ChangePassword />
          </ProtectedRoute>
        }
      />

      {/* Admin Portal */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="teachers" element={<AdminTeachers />} />
        <Route path="students" element={<AdminStudents />} />
        <Route path="students/import" element={<AdminStudentImport />} />
        <Route path="courses" element={<AdminCourses />} />
        <Route path="subjects" element={<AdminSubjects />} />
        <Route path="assignments" element={<AdminAssignments />} />
        <Route
          path="attendance-correction"
          element={<AdminAttendanceCorrection />}
        />
        <Route path="reports" element={<AdminReports />} />
        <Route path="notices" element={<AdminNotices />} />
        <Route path="settings" element={<AdminSettings />} />
        <Route path="audit-log" element={<AdminAuditLog />} />
      </Route>

      {/* Teacher Portal */}
      <Route
        path="/teacher"
        element={
          <ProtectedRoute allowedRoles={["teacher"]}>
            <TeacherLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<TeacherDashboard />} />
        <Route path="mark-attendance" element={<TeacherMarkAttendance />} />
        <Route path="edit-attendance" element={<TeacherEditAttendance />} />
        <Route path="history" element={<TeacherHistory />} />
        <Route path="class-report" element={<TeacherClassReport />} />
        <Route path="defaulters" element={<TeacherDefaulters />} />
        <Route path="leaves" element={<TeacherLeaves />} />
        <Route path="notices" element={<TeacherNotices />} />
        <Route path="profile" element={<TeacherProfile />} />
      </Route>

      {/* Student Portal */}
      <Route
        path="/student"
        element={
          <ProtectedRoute allowedRoles={["student"]}>
            <StudentLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<StudentDashboard />} />
        <Route path="subjects" element={<StudentSubjects />} />
        <Route path="subjects/:subjectId" element={<StudentSubjectDetail />} />
        <Route path="calendar" element={<StudentCalendar />} />
        <Route path="leave-apply" element={<StudentLeaveApply />} />
        <Route path="leave-status" element={<StudentLeaveStatus />} />
        <Route path="notices" element={<StudentNotices />} />
        <Route path="profile" element={<StudentProfile />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
