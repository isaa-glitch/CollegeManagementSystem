export const ROLES = {
  ADMIN: 'admin',
  TEACHER: 'teacher',
  STUDENT: 'student'
};

export const ATTENDANCE_STATUS = {
  PRESENT: 'Present',
  ABSENT: 'Absent'
};

export const LEAVE_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected'
};

export const NOTICE_AUDIENCE = [
  { value: 'all', label: 'College Wide (All)' },
  { value: 'teachers', label: 'Faculty Only' },
  { value: 'students', label: 'Students Only' },
  { value: 'section', label: 'Specific Section' }
];

