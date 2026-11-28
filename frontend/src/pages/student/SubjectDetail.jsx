import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { studentApi } from '../../api/studentApi';
import StatusBadge from '../../components/StatusBadge';
import Loader from '../../components/Loader';
import { ArrowLeft, CheckCircle2, AlertTriangle, Calendar, Clock } from 'lucide-react';
import { formatDate, formatPercent } from '../../utils/format';

export default function StudentSubjectDetail() {
  const { subjectId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSubjectDetail();
  }, [subjectId]);

  const loadSubjectDetail = async () => {
    try {
      const res = await studentApi.getSubjectDetail(subjectId);
      if (res.success) setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Loader message="Loading subject lecture history..." />;

  const sub = data?.subject || {};
  const isDefaulter = data?.is_defaulter;
  const pct = data?.percentage ?? 0;
  const records = data?.records || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <Link to="/student/subjects" className="btn btn-secondary btn-sm" style={{ marginBottom: '0.5rem' }}>
            <ArrowLeft size={14} /> Back to All Subjects
          </Link>
          <h1 className="page-title">{sub.name} ({sub.code})</h1>
          <p className="page-subtitle">Instructor: {sub.teacher_name} &bull; Official Lecture Attendance Log</p>
        </div>
      </div>

      {/* Metrics Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="stat-label">Current Attendance</div>
          <div className="stat-value" style={{ color: isDefaulter ? 'var(--danger)' : '#059669' }}>
            {formatPercent(pct)}
          </div>
        </div>
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="stat-label">Attended Lectures</div>
          <div className="stat-value">{data?.attended || 0}</div>
        </div>
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="stat-label">Missed Lectures</div>
          <div className="stat-value" style={{ color: '#ef4444' }}>{data?.absent || 0}</div>
        </div>
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="stat-label">Total Held</div>
          <div className="stat-value">{data?.total_classes || 0}</div>
        </div>
      </div>

      {/* Shortfall or Margin Advice Box */}
      {isDefaulter ? (
        <div className="alert-banner alert-banner-danger" style={{ marginBottom: '1.5rem' }}>
          <AlertTriangle size={22} style={{ flexShrink: 0 }} />
          <div>
            <strong>ATTENDANCE DEFICIT:</strong> You are currently at {formatPercent(pct)}.
            You need to attend <strong>+{data?.classes_needed} consecutive lectures</strong> to reach the mandatory 75% requirement.
          </div>
        </div>
      ) : (
        <div className="alert-banner alert-banner-info" style={{ marginBottom: '1.5rem' }}>
          <CheckCircle2 size={22} style={{ flexShrink: 0, color: '#059669' }} />
          <div>
            <strong>GOOD STANDING:</strong> You are safely above the minimum attendance threshold (75%).
            You can afford to miss up to <strong>{data?.safe_misses} more lectures</strong> and still remain in compliance.
          </div>
        </div>
      )}

      {/* Date-wise Lecture Log */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Date-Wise Lecture Attendance History</h2>
        </div>

        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '80px' }}>#</th>
                <th>Lecture Date</th>
                <th>Period / Slot</th>
                <th style={{ width: '160px' }}>Attendance Status</th>
              </tr>
            </thead>
            <tbody>
              {records.length > 0 ? (
                records.map((r, idx) => (
                  <tr key={r.session_id || idx}>
                    <td>{idx + 1}</td>
                    <td>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600 }}>
                        <Calendar size={15} color="#64748b" />
                        {formatDate(r.date)}
                      </span>
                    </td>
                    <td>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Clock size={15} color="#64748b" />
                        Period {r.period}
                      </span>
                    </td>
                    <td>
                      <StatusBadge status={r.status} />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4}>
                    <div className="empty-state">
                      <h3>No lectures marked yet</h3>
                      <p>Class records will be listed here as lectures take place.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

