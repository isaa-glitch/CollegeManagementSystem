import client from './client';

export const adminApi = {
  getDashboard: async () => {
    const res = await client.get('/admin/dashboard');
    return res.data;
  },
  // Teachers
  getTeachers: async () => {
    const res = await client.get('/admin/teachers');
    return res.data;
  },
  createTeacher: async (data) => {
    const res = await client.post('/admin/teachers', data);
    return res.data;
  },
  updateTeacher: async (id, data) => {
    const res = await client.put(`/admin/teachers/${id}`, data);
    return res.data;
  },
  resetTeacherPassword: async (id, new_password) => {
    const res = await client.post(`/admin/teachers/${id}/reset-password`, { new_password });
    return res.data;
  },
  toggleTeacherStatus: async (id, is_active) => {
    const res = await client.put(`/admin/teachers/${id}/status`, { is_active });
    return res.data;
  },
  // Students
  getStudents: async (params) => {
    const res = await client.get('/admin/students', { params });
    return res.data;
  },
  createStudent: async (data) => {
    const res = await client.post('/admin/students', data);
    return res.data;
  },
  updateStudent: async (id, data) => {
    const res = await client.put(`/admin/students/${id}`, data);
    return res.data;
  },
  importStudentsCsv: async (formData) => {
    const res = await client.post('/admin/students/import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return res.data;
  },
  // Courses & Sections
  getCourses: async () => {
    const res = await client.get('/admin/courses');
    return res.data;
  },
  createCourse: async (data) => {
    const res = await client.post('/admin/courses', data);
    return res.data;
  },
  getSections: async (params) => {
    const res = await client.get('/admin/sections', { params });
    return res.data;
  },
  createSection: async (data) => {
    const res = await client.post('/admin/sections', data);
    return res.data;
  },
  // Subjects
  getSubjects: async (params) => {
    const res = await client.get('/admin/subjects', { params });
    return res.data;
  },
  createSubject: async (data) => {
    const res = await client.post('/admin/subjects', data);
    return res.data;
  },
  // Assignments
  getAssignments: async (params) => {
    const res = await client.get('/admin/assignments', { params });
    return res.data;
  },
  createAssignment: async (data) => {
    const res = await client.post('/admin/assignments', data);
    return res.data;
  },
  deleteAssignment: async (id) => {
    const res = await client.delete(`/admin/assignments/${id}`);
    return res.data;
  },
  // Settings
  getSettings: async () => {
    const res = await client.get('/admin/settings');
    return res.data;
  },
  updateSettings: async (data) => {
    const res = await client.put('/admin/settings', data);
    return res.data;
  },
  // Attendance Correction
  correctAttendance: async (sessionId, data) => {
    const res = await client.put(`/admin/attendance/${sessionId}`, data);
    return res.data;
  },
  // Reports
  getReports: async () => {
    const res = await client.get('/admin/reports');
    return res.data;
  },
  exportReportsUrl: () => `${client.defaults.baseURL}/admin/reports/export`,
  // Notices
  getNotices: async () => {
    const res = await client.get('/admin/notices');
    return res.data;
  },
  createNotice: async (data) => {
    const res = await client.post('/admin/notices', data);
    return res.data;
  },
  // Audit Log
  getAuditLog: async (params) => {
    const res = await client.get('/admin/audit-log', { params });
    return res.data;
  }
};

