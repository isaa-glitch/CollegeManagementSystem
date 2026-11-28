import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { teacherApi } from '../../api/teacherApi';
import Toast from '../../components/Toast';
import Loader from '../../components/Loader';
import { Check, X, CheckCheck, XCircle, Save, Calendar, Clock, BookOpen } from 'lucide-react';
import '../../styles/teacher.css';

export default function TeacherMarkAttendance() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [assignments, setAssignments] = useState([]);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [period, setPeriod] = useState(1);

  const [students, setStudents] = useState([]);
  const [attendanceMap, setAttendanceMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    loadAssignments();
  }, []);

  const loadAssignments = async () => {
    try {
      const res = await teacherApi.getAssignments();
      if (res.success && res.data.length > 0) {
        setAssignments(res.data);
        const queryAssign = searchParams.get('assignment');
        const defaultId = queryAssign || res.data[0].id || res.data[0]._id;
        setSelectedAssignmentId(defaultId);
        loadStudents(defaultId);
      }
    } catch {
      setToast({ message: 'Failed to load assigned subjects', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const loadStudents = async (assignmentId) => {
    if (!assignmentId) return;
    setLoadingStudents(true);
    try {
      const res = await teacherApi.getAssignmentStudents(assignmentId);
      if (res.success) {
        setStudents(res.data);
        // Default everyone to 'Present'
        const initialMap = {};
        res.data.forEach((st) => {
          initialMap[st.id || st._id] = 'Present';
        });
        setAttendanceMap(initialMap);
      }
    } catch (err) {
      setToast({ message: err.response?.data?.error || 'Failed to load student roster', type: 'error' });
    } finally {
      setLoadingStudents(false);
    }
  };

  const handleAssignmentChange = (e) => {
    const aid = e.target.value;
    setSelectedAssignmentId(aid);
    loadStudents(aid);
  };

  const toggleStudent = (studentId) => {
    setAttendanceMap((prev) => ({
      ...prev,
      [studentId]: prev[studentId] === 'Present' ? 'Absent' : 'Present'
    }));
  };

  const markAll = (status) => {
    const nextMap = {};
    students.forEach((st) => {
      nextMap[st.id || st._id] = status;
    });
    setAttendanceMap(nextMap);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedAssignmentId || students.length === 0) {
      setToast({ message: 'Please select a valid class with enrolled students', type: 'error' });
      return;
    }

    const records = students.map((st) => {
      const sid = st.id || st._id;
      return {
        student_id: sid,
        status: attendanceMap[sid] || 'Present'
      };
    });

    setSubmitting(true);
    try {
      const res = await teacherApi.saveAttendance({
        assignment_id: selectedAssignmentId,
        date,
        period: Number(period),
        records
      });

      if (res.success) {
        setToast({ message: `Attendance marked successfully for Period ${period}!`, type: 'success' });
        setTimeout(() => {
          navigate('/teacher/history');
        }, 1200);
      }
    } catch (err) {
      setToast({ message: err.response?.data?.error || 'Failed to submit attendance', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loader message="Preparing attendance register..." />;

  const totalCount = students.length;
  const presentCount = Object.values(attendanceMap).filter((s) => s === 'Present').length;
  const absentCount = totalCount - presentCount;

  const currentAssignment = assignments.find((a) => (a.id || a._id) === selectedAssignmentId);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Lecture Roll Call & Attendance</h1>
          <p className="page-subtitle">Mark daily classroom attendance for your allocated lectures</p>
        </div>
      </div>

      {/* Class & Date Controls */}
      <div className="card" style={{ padding: '1.25rem 1.5rem', marginBottom: '1.25rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', alignItems: 'end' }}>
          <div>
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <BookOpen size={16} color="#4f46e5" />
              <span>Assigned Subject & Section</span>
            </label>
            <select
              className="form-control"
              value={selectedAssignmentId}
              onChange={handleAssignmentChange}
            >
              {assignments.map((a) => (
                <option key={a.id || a._id} value={a.id || a._id}>
                  {a.subject_name} ({a.subject_code}) &bull; {a.section_name} (Sem {a.semester})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Calendar size={16} color="#0284c7" />
              <span>Lecture Date</span>
            </label>
            <input
              type="date"
              className="form-control"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Clock size={16} color="#8b5cf6" />
              <span>Period / Slot</span>
            </label>
            <select
              className="form-control"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((p) => (
                <option key={p} value={p}>
                  Period {p}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Live Counters & Bulk Actions */}
      <div className="attendance-marking-header">
        <div className="attendance-counters">
          <div className="counter-pill counter-total">
            Total Enrolled: {totalCount}
          </div>
          <div className="counter-pill counter-present">
            Present: {presentCount}
          </div>
          <div className="counter-pill counter-absent">
            Absent: {absentCount}
          </div>
        </div>

        <div className="attendance-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => markAll('Present')}
          >
            <CheckCheck size={16} /> Mark All Present
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => markAll('Absent')}
          >
            <XCircle size={16} /> Mark All Absent
          </button>
        </div>
      </div>

      {/* Student List Register */}
      {loadingStudents ? (
        <Loader message="Loading student roster for this class..." />
      ) : students.length > 0 ? (
        <form onSubmit={handleSubmit}>
          <div className="table-container" style={{ marginBottom: '1.5rem' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: '80px' }}>#</th>
                  <th style={{ width: '150px' }}>Roll Number</th>
                  <th>Student Name</th>
                  <th style={{ width: '180px', textAlign: 'center' }}>Mark Attendance</th>
                </tr>
              </thead>
              <tbody>
                {students.map((st, index) => {
                  const sid = st.id || st._id;
                  const isPresent = attendanceMap[sid] === 'Present';
                  return (
                    <tr key={sid} className={`attendance-row ${isPresent ? 'is-present' : 'is-absent'}`}>
                      <td>{index + 1}</td>
                      <td><strong>{st.roll_no}</strong></td>
                      <td style={{ fontWeight: 600 }}>{st.name}</td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          type="button"
                          className={`toggle-switch-btn ${isPresent ? 'toggle-present' : 'toggle-absent'}`}
                          onClick={() => toggleStudent(sid)}
                        >
                          {isPresent ? <Check size={16} /> : <X size={16} />}
                          <span>{isPresent ? 'PRESENT' : 'ABSENT'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
            <button
              type="submit"
              className="btn btn-primary"
              style={{ padding: '0.75rem 2rem', fontSize: '1rem' }}
              disabled={submitting}
            >
              <Save size={18} /> {submitting ? 'Saving Session...' : 'Submit & Save Attendance'}
            </button>
          </div>
        </form>
      ) : (
        <div className="card empty-state">
          <h3>No students enrolled in this section</h3>
          <p>Please check the section roster or contact the administrator.</p>
        </div>
      )}

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}

