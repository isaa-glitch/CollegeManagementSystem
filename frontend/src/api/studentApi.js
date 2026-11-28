import client from './client';

export const studentApi = {
  getSummary: async () => {
    const res = await client.get('/student/summary');
    return res.data;
  },
  getSubjects: async () => {
    const res = await client.get('/student/subjects');
    return res.data;
  },
  getSubjectDetail: async (subjectId) => {
    const res = await client.get(`/student/subjects/${subjectId}`);
    return res.data;
  },
  getCalendar: async (params) => {
    const res = await client.get('/student/calendar', { params });
    return res.data;
  },
  applyLeave: async (data) => {
    const res = await client.post('/student/leaves', data);
    return res.data;
  },
  getLeaves: async () => {
    const res = await client.get('/student/leaves');
    return res.data;
  },
  getNotices: async () => {
    const res = await client.get('/student/notices');
    return res.data;
  },
  getDownloadReportUrl: () => `${client.defaults.baseURL}/student/report/download`,
  getProfile: async () => {
    const res = await client.get('/student/profile');
    return res.data;
  },
  updateProfile: async (data) => {
    const res = await client.put('/student/profile', data);
    return res.data;
  }
};

