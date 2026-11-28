import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { teacherApi } from '../../api/teacherApi';
import Toast from '../../components/Toast';
import Loader from '../../components/Loader';
import { Check, X, Save, ArrowLeft } from 'lucide-react';
import '../../styles/teacher.css';

export default function TeacherEditAttendance() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const sessionId = searchParams.get('session');

  const [session, setSession] = useState(null);
  const [records, setRecords] = useState([]);
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (sessionId) {
      loadSession();
    } else {
      setLoading(false);
    }
  }, [sessionId]);

  const loadSession = async () => {
    try {
      const res = await teacherApi.getSession(sessionId);
      if (res.success) {
        setSession(res.data);
        setRecords(res.data.records || []);
      }
    } catch (err) {
      setToast({ message: err.response?.data?.error || 'Failed to load session', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const toggleStudent = (studentId) => {
    setRecords((prev) =>
      prev.map((r) =>
        r.student_id === studentId
          ? { ...r, status: r.status === 'Present' ? 'Absent' : 'Present' }
          : r
      )
    );
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await teacherApi.editSession(sessionId, {
        records: records.map((r) => ({ student_id: r.student_id, status: r.status })),
        reason: reason.trim() || 'Teacher updated attendance'
      });
      if (res.success) {
        setToast({ message: 'Attendance updated successfully!', type: 'success' });
        setTimeout(() => {
          navigate('/teacher/history');
        }, 1200);
      }
    } catch (err) {
      setToast({ message: err.response?.data?.error || 'Failed to update attendance', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader message="Loading attendance session..." />;

  if (!sessionId || !session) {
    return (
      <div className="card empty-state">
        <h3>Session not found</h3>
        <p>Please return to the attendance history to select a lecture session.</p>
        <button className="btn btn-secondary" onClick={() => navigate('/teacher/history')}>
          <ArrowLeft size={16} /> Back to History
        </button>
      </div>
    );
  }

  const presentCount = records.filter((r) => r.status === 'Present').length;
  const absentCount = records.length - presentCount;

  return (
    <div>
      <div className="page-header">
        <div>
          <button
            onClick={() => navigate('/teacher/history')}
            className="btn btn-secondary btn-sm"
            style={{ marginBottom: '0.5rem' }}
          >
            <ArrowLeft size={14} /> Back to History
          </button>
          <h1 className="page-title">Edit Marked Attendance</h1>
          <p className="page-subtitle">
            {session.subject_name} ({session.subject_code}) &bull; {session.section_name} &bull; Date: {session.date} (Period {session.period})
          </p>
        </div>
      </div>

      <div className="attendance-marking-header">
        <div className="attendance-counters">
          <div className="counter-pill counter-total">Total: {records.length}</div>
          <div className="counter-pill counter-present">Present: {presentCount}</div>
          <div className="counter-pill counter-absent">Absent: {absentCount}</div>
        </div>
      </div>

      <form onSubmit={handleUpdate}>
        <div className="table-container" style={{ marginBottom: '1.5rem' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '80px' }}>#</th>
                <th>Roll Number</th>
                <th>Student Name</th>
                <th style={{ width: '180px', textAlign: 'center' }}>Status Toggle</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r, idx) => {
                const isPresent = r.status === 'Present';
                return (
                  <tr key={r.student_id} className={`attendance-row ${isPresent ? 'is-present' : 'is-absent'}`}>
                    <td>{idx + 1}</td>
                    <td><strong>{r.roll_no}</strong></td>
                    <td>{r.name}</td>
                    <td style={{ textAlign: 'center' }}>
                      <button
                        type="button"
                        className={`toggle-switch-btn ${isPresent ? 'toggle-present' : 'toggle-absent'}`}
                        onClick={() => toggleStudent(r.student_id)}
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

        <div className="card" style={{ maxWidth: '600px', marginBottom: '1.5rem' }}>
          <label className="form-label" htmlFor="editReason">Correction Note / Reason:</label>
          <input
            id="editReason"
            type="text"
            className="form-control"
            placeholder="e.g. Student arrived with permission slip"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/teacher/history')}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={saving}
          >
            <Save size={18} /> {saving ? 'Saving...' : 'Save Updated Attendance'}
          </button>
        </div>
      </form>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}

