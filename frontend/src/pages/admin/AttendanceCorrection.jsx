import React, { useState, useEffect } from 'react';
import { adminApi } from '../../api/adminApi';
import { teacherApi } from '../../api/teacherApi';
import Toast from '../../components/Toast';
import Loader from '../../components/Loader';
import StatusBadge from '../../components/StatusBadge';
import { ShieldCheck, Search, Check, X, Save } from 'lucide-react';

export default function AdminAttendanceCorrection() {
  const [sessions, setSessions] = useState([]);
  const [selectedSessionId, setSelectedSessionId] = useState('');
  const [sessionData, setSessionData] = useState(null);
  const [records, setRecords] = useState([]);
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    loadRecentSessions();
  }, []);

  const loadRecentSessions = async () => {
    try {
      // Use teacherApi getHistory to fetch all marked sessions for review
      const res = await teacherApi.getHistory({});
      if (res.success) {
        setSessions(res.data);
        if (res.data.length > 0) {
          loadSession(res.data[0].id || res.data[0]._id);
        }
      }
    } catch {
      setToast({ message: 'Error loading past attendance sessions', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const loadSession = async (sessId) => {
    if (!sessId) return;
    setSelectedSessionId(sessId);
    try {
      const res = await teacherApi.getSession(sessId);
      if (res.success) {
        setSessionData(res.data);
        setRecords(res.data.records || []);
      }
    } catch {
      setToast({ message: 'Error loading session records', type: 'error' });
    }
  };

  const toggleStatus = (studentId) => {
    setRecords((prev) =>
      prev.map((r) =>
        r.student_id === studentId
          ? { ...r, status: r.status === 'Present' ? 'Absent' : 'Present' }
          : r
      )
    );
  };

  const handleCorrect = async (e) => {
    e.preventDefault();
    if (!selectedSessionId) return;
    if (!reason.trim()) {
      setToast({ message: 'Audit reason is mandatory for administrative attendance correction', type: 'error' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await adminApi.correctAttendance(selectedSessionId, {
        records: records.map((r) => ({ student_id: r.student_id, status: r.status })),
        reason: reason.trim()
      });
      if (res.success) {
        setToast({ message: 'Attendance corrected and audit log updated successfully!', type: 'success' });
        setReason('');
        loadSession(selectedSessionId);
      }
    } catch (err) {
      setToast({ message: err.response?.data?.error || 'Correction failed', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loader message="Loading attendance correction workspace..." />;

  const presentCount = records.filter((r) => r.status === 'Present').length;
  const absentCount = records.length - presentCount;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Administrative Attendance Correction</h1>
          <p className="page-subtitle">Override and correct historical attendance sessions with audit verification</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '1.5rem' }}>
        {/* Session Selector */}
        <div className="card" style={{ height: 'fit-content' }}>
          <div className="card-header">
            <h2 className="card-title">Select Past Session</h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '550px', overflowY: 'auto' }}>
            {sessions.map((sess) => {
              const sid = sess.id || sess._id;
              const isSelected = sid === selectedSessionId;
              return (
                <div
                  key={sid}
                  onClick={() => loadSession(sid)}
                  style={{
                    padding: '0.75rem',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid',
                    borderColor: isSelected ? 'var(--primary)' : 'var(--border)',
                    background: isSelected ? 'var(--primary-light)' : '#ffffff',
                    cursor: 'pointer',
                    transition: 'all 0.15s'
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: '0.88rem', color: isSelected ? 'var(--primary)' : '#0f172a' }}>
                    {sess.subject_name}
                  </div>
                  <div style={{ fontSize: '0.775rem', color: 'var(--text-muted)' }}>
                    {sess.date} &bull; Period {sess.period} &bull; {sess.section_name}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Correction Workspace */}
        <div>
          {sessionData ? (
            <div className="card">
              <div className="card-header" style={{ flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <h2 className="card-title">{sessionData.subject_name} ({sessionData.subject_code})</h2>
                  <p className="page-subtitle">
                    Date: <strong>{sessionData.date}</strong> &bull; Period: <strong>{sessionData.period}</strong> &bull; Section: <strong>{sessionData.section_name}</strong>
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <span className="badge badge-present">{presentCount} Present</span>
                  <span className="badge badge-absent">{absentCount} Absent</span>
                </div>
              </div>

              <form onSubmit={handleCorrect}>
                <div className="table-container" style={{ marginBottom: '1.5rem', maxHeight: '420px', overflowY: 'auto' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Roll No</th>
                        <th>Student Name</th>
                        <th>Current Status</th>
                        <th>Toggle Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {records.map((r) => (
                        <tr key={r.student_id}>
                          <td><strong>{r.roll_no}</strong></td>
                          <td>{r.name}</td>
                          <td>
                            <StatusBadge status={r.status} />
                          </td>
                          <td>
                            <button
                              type="button"
                              className={`btn btn-sm ${r.status === 'Present' ? 'btn-danger' : 'btn-success'}`}
                              onClick={() => toggleStatus(r.student_id)}
                            >
                              {r.status === 'Present' ? <X size={14} /> : <Check size={14} />}
                              <span>Set {r.status === 'Present' ? 'Absent' : 'Present'}</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="auditReason">
                    Mandatory Audit Justification / Reason: <span style={{ color: 'var(--danger)' }}>*</span>
                  </label>
                  <input
                    id="auditReason"
                    type="text"
                    className="form-control"
                    placeholder="e.g. Approved medical certificate submitted, corrected from Absent to Present per Dean approval"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    required
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    <Save size={18} /> {submitting ? 'Updating...' : 'Commit Attendance Correction'}
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="card empty-state">
              <Search size={36} />
              <h3>Select a past attendance session to review and correct</h3>
            </div>
          )}
        </div>
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}

