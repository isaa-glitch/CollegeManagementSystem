import React, { useState, useEffect } from 'react';
import { teacherApi } from '../../api/teacherApi';
import StatCard from '../../components/StatCard';
import Loader from '../../components/Loader';
import { ClipboardCheck, CheckCircle2, Clock, AlertTriangle, BookOpen, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function TeacherDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const res = await teacherApi.getDashboard();
      if (res.success) setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Loader message="Loading faculty dashboard..." />;

  const assignments = data?.assignments || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Faculty Workspace</h1>
          <p className="page-subtitle">Welcome, {data?.teacher?.name} ({data?.teacher?.employee_code}) &bull; {data?.teacher?.department}</p>
        </div>
        <Link to="/teacher/mark-attendance" className="btn btn-primary">
          <ClipboardCheck size={18} /> Mark Attendance Now
        </Link>
      </div>

      <div className="stat-grid">
        <StatCard
          label="Assigned Classes"
          value={data?.assigned_classes_count || 0}
          subtext="Active subjects taught"
          icon={BookOpen}
          color="#0284c7"
          bg="#f0f9ff"
        />
        <StatCard
          label="Lectures Marked Today"
          value={data?.today_lectures_marked || 0}
          subtext="Submitted sessions today"
          icon={CheckCircle2}
          color="#10b981"
          bg="#ecfdf5"
        />
        <StatCard
          label="Pending Leaves"
          value={data?.pending_leaves_count || 0}
          subtext="Awaiting your approval"
          icon={Clock}
          color="#f59e0b"
          bg="#fffbeb"
        />
        <StatCard
          label="Class Defaulters"
          value={data?.defaulters_count || 0}
          subtext="Students below 75%"
          icon={AlertTriangle}
          color="#ef4444"
          bg="#fef2f2"
        />
      </div>

      {/* Assigned Classes Cards */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">My Assigned Classes & Sections</h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
          {assignments.map((a) => (
            <div
              key={a.id || a._id}
              style={{
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                padding: '1.25rem',
                background: '#ffffff',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              }}
            >
              <div>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#4f46e5', textTransform: 'uppercase', marginBottom: '0.25rem' }}>
                  {a.subject_code} &bull; Sem {a.semester}
                </div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.25rem' }}>
                  {a.subject_name}
                </h3>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                  {a.section_name} ({a.course_name})
                </p>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <Link
                  to={`/teacher/mark-attendance?assignment=${a.id || a._id}`}
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1 }}
                >
                  Mark <ArrowRight size={14} />
                </Link>
                <Link
                  to={`/teacher/class-report?assignment=${a.id || a._id}`}
                  className="btn btn-secondary btn-sm"
                >
                  Report
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

