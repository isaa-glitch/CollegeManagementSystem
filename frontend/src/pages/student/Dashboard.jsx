import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { studentApi } from '../../api/studentApi';
import StatCard from '../../components/StatCard';
import Loader from '../../components/Loader';
import {
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  Calendar,
  Download,
  Bell,
  ArrowRight
} from 'lucide-react';
import { formatPercent, formatDateTime } from '../../utils/format';
import '../../styles/student.css';

export default function StudentDashboard() {
  const [summary, setSummary] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [sumRes, subRes, notRes] = await Promise.all([
        studentApi.getSummary(),
        studentApi.getSubjects(),
        studentApi.getNotices()
      ]);
      if (sumRes.success) setSummary(sumRes.data);
      if (subRes.success) setSubjects(subRes.data);
      if (notRes.success) setNotices(notRes.data.slice(0, 3));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadReport = () => {
    window.open(studentApi.getDownloadReportUrl(), '_blank');
  };

  if (loading) return <Loader message="Loading your attendance dashboard..." />;

  const isDefaulter = summary?.is_defaulter;
  const pct = summary?.percentage ?? 100;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Academic Attendance</h1>
          <p className="page-subtitle">
            {summary?.student?.name} &bull; Roll No: <strong>{summary?.student?.roll_no}</strong> &bull; {summary?.student?.course_name} ({summary?.student?.section_name})
          </p>
        </div>
        <button className="btn btn-primary" onClick={handleDownloadReport}>
          <Download size={18} /> Download Attendance PDF
        </button>
      </div>

      {/* Defaulter Warning Banner */}
      {isDefaulter && (
        <div className="alert-banner alert-banner-danger" style={{ marginBottom: '1.5rem' }}>
          <AlertTriangle size={24} style={{ flexShrink: 0 }} />
          <div>
            <strong>ATTENDANCE WARNING:</strong> Your overall attendance is currently{' '}
            <strong>{formatPercent(pct)}</strong>, which is below the required 75.0% threshold.
            {summary?.classes_needed > 0 && (
              <span> You must attend <strong>+{summary.classes_needed} consecutive lectures</strong> to clear defaulter status.</span>
            )}
          </div>
        </div>
      )}

      {/* Main Overall Percentage Banner */}
      <div className="overall-gauge-card">
        <div className="gauge-left">
          <h2>Cumulative Attendance Overview</h2>
          <p>Official university session record across all subjects</p>
          <div style={{ display: 'flex', gap: '1.5rem', marginTop: '1.25rem' }}>
            <div>
              <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#94a3b8' }}>Total Held</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 700 }}>{summary?.total_lectures || 0} Lectures</div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#94a3b8' }}>Attended</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 700, color: '#34d399' }}>{summary?.attended || 0} Attended</div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#94a3b8' }}>Missed</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 700, color: '#f87171' }}>{summary?.absent || 0} Absent</div>
            </div>
          </div>
        </div>

        <div className="gauge-metric">
          <div className={`gauge-percent ${isDefaulter ? 'warning' : 'good'}`}>
            {formatPercent(pct)}
          </div>
          <div style={{ fontSize: '0.85rem', color: isDefaulter ? '#fca5a5' : '#6ee7b7', fontWeight: 600, marginTop: '4px' }}>
            {isDefaulter ? 'DEFICIT (BELOW 75%)' : 'REGULAR STANDING'}
          </div>
        </div>
      </div>

      {/* Subject-Wise Summary */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Subject Attendance Breakdown</h2>
          <Link to="/student/subjects" className="btn btn-secondary btn-sm">
            View All Subjects <ArrowRight size={14} />
          </Link>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
          {subjects.map((s) => (
            <div
              key={s.assignment_id}
              style={{
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                padding: '1.25rem',
                background: '#ffffff'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#4f46e5' }}>{s.subject_code}</div>
                  <h4 style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>{s.subject_name}</h4>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Instructor: {s.teacher_name}</div>
                </div>
                <span
                  style={{
                    fontSize: '1.2rem',
                    fontWeight: 800,
                    color: s.is_defaulter ? 'var(--danger)' : '#059669'
                  }}
                >
                  {formatPercent(s.percentage)}
                </span>
              </div>

              <div className="progress-container">
                <div
                  className={`progress-bar ${s.is_defaulter ? 'progress-danger' : s.percentage < 80 ? 'progress-warning' : 'progress-success'}`}
                  style={{ width: `${Math.min(s.percentage, 100)}%` }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.65rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                <span>{s.attended} of {s.total_classes} classes attended</span>
                {s.is_defaulter ? (
                  <span style={{ color: 'var(--danger)', fontWeight: 600 }}>+{s.classes_needed} needed</span>
                ) : (
                  <span style={{ color: '#059669' }}>{s.safe_misses} safe misses</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Notices */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Bell size={20} color="#4f46e5" />
            <span>Latest Campus Notices & Bulletins</span>
          </h2>
          <Link to="/student/notices" className="btn btn-secondary btn-sm">
            View All
          </Link>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {notices.map((n) => (
            <div
              key={n.id || n._id}
              style={{
                padding: '0.85rem 1rem',
                borderLeft: '3px solid var(--primary)',
                background: '#f8fafc',
                borderRadius: 'var(--radius-sm)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                <span style={{ fontWeight: 700, fontSize: '0.925rem', color: '#0f172a' }}>{n.title}</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{formatDateTime(n.created_at)}</span>
              </div>
              <p style={{ fontSize: '0.85rem', color: '#334155' }}>{n.body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

