import client from './client';

export const teacherApi = {
  getDashboard: async () => {
    const res = await client.get('/teacher/dashboard');
    return res.data;
  },
  getAssignments: async () => {
    const res = await client.get('/teacher/assignments');
    return res.data;
  },
  getAssignmentStudents: async (assignmentId) => {
    const res = await client.get(`/teacher/assignments/${assignmentId}/students`);
    return res.data;
  },
  saveAttendance: async (data) => {
    const res = await client.post('/teacher/attendance', data);
    return res.data;
  },
  getSession: async (sessionId) => {
    const res = await client.get(`/teacher/attendance/${sessionId}`);
    return res.data;
  },
  editSession: async (sessionId, data) => {
    const res = await client.put(`/teacher/attendance/${sessionId}`, data);
    return res.data;
  },
  getHistory: async (params) => {
    const res = await client.get('/teacher/history', { params });
    return res.data;
  },
  getClassReport: async (assignmentId) => {
    const res = await client.get(`/teacher/assignments/${assignmentId}/report`);
    return res.data;
  },
  getExportUrl: (assignmentId, format = 'csv') => {
    return `${client.defaults.baseURL}/teacher/assignments/${assignmentId}/report/export?format=${format}`;
  },
  getDefaulters: async () => {
    const res = await client.get('/teacher/defaulters');
    return res.data;
  },
  getLeaves: async () => {
    const res = await client.get('/teacher/leaves');
    return res.data;
  },
  reviewLeave: async (leaveId, data) => {
    const res = await client.put(`/teacher/leaves/${leaveId}`, data);
    return res.data;
  },
  getNotices: async () => {
    const res = await client.get('/teacher/notices');
    return res.data;
  },
  postNotice: async (data) => {
    const res = await client.post('/teacher/notices', data);
    return res.data;
  },
  getProfile: async () => {
    const res = await client.get('/teacher/profile');
    return res.data;
  },
  updateProfile: async (data) => {
    const res = await client.put('/teacher/profile', data);
    return res.data;
  }
};

