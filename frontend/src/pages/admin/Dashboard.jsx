import React, { useState, useEffect } from 'react';
import { adminApi } from '../../api/adminApi';
import StatCard from '../../components/StatCard';
import Loader from '../../components/Loader';
import { Users, GraduationCap, BookOpen, Layers, CheckCircle, AlertTriangle, ShieldCheck } from 'lucide-react';
import { formatDateTime } from '../../utils/format';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const res = await adminApi.getDashboard();
      if (res.success) setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Loader message="Loading admin dashboard analytics..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Institution Overview</h1>
          <p className="page-subtitle">Real-time attendance, enrollment, and administrative status</p>
        </div>
      </div>

      <div className="stat-grid">
        <StatCard
          label="Total Students"
          value={data?.total_students || 0}
          subtext="Enrolled across all programs"
          icon={GraduationCap}
          color="#4f46e5"
          bg="#eef2ff"
        />
        <StatCard
          label="Faculty Members"
          value={data?.total_teachers || 0}
          subtext="Active teaching staff"
          icon={Users}
          color="#0284c7"
          bg="#f0f9ff"
        />
        <StatCard
          label="Courses & Programs"
          value={data?.total_courses || 0}
          subtext="Active degree programs"
          icon={Layers}
          color="#8b5cf6"
          bg="#f5f3ff"
        />
        <StatCard
          label="Today's Sessions"
          value={data?.today_sessions_count || 0}
          subtext="Lectures marked today"
          icon={CheckCircle}
          color="#10b981"
          bg="#ecfdf5"
        />
        <StatCard
          label="Defaulters Alert"
          value={data?.defaulters_count || 0}
          subtext="Students below 75% attendance"
          icon={AlertTriangle}
          color="#ef4444"
          bg="#fef2f2"
        />
        <StatCard
          label="College Avg Attendance"
          value={`${data?.overall_attendance_percent || 0}%`}
          subtext="Cumulative attendance rate"
          icon={BookOpen}
          color="#059669"
          bg="#ecfdf5"
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem' }}>
        {/* Recent Audit Activity */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ShieldCheck size={20} color="#4f46e5" />
              <span>Recent Administrative Actions</span>
            </h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {data?.recent_logs && data.recent_logs.length > 0 ? (
              data.recent_logs.map((log) => (
                <div
                  key={log.id || log._id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.75rem 1rem',
                    background: '#f8fafc',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border)'
                  }}
                >
                  <div>
                    <span className="audit-badge">{log.action}</span>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginLeft: '0.5rem' }}>
                      by {log.username}
                    </span>
                  </div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {formatDateTime(log.timestamp)}
                  </span>
                </div>
              ))
            ) : (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center', padding: '1rem' }}>
                No recent activity logged yet.
              </p>
            )}
          </div>
        </div>

        {/* Quick System Links */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Quick Administration Actions</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <a href="/admin/students" className="btn btn-secondary" style={{ justifyContent: 'flex-start' }}>
              <GraduationCap size={18} /> Manage Students
            </a>
            <a href="/admin/teachers" className="btn btn-secondary" style={{ justifyContent: 'flex-start' }}>
              <Users size={18} /> Manage Faculty
            </a>
            <a href="/admin/students/import" className="btn btn-secondary" style={{ justifyContent: 'flex-start' }}>
              <Users size={18} /> Import Students CSV
            </a>
            <a href="/admin/attendance-correction" className="btn btn-secondary" style={{ justifyContent: 'flex-start' }}>
              <CheckCircle size={18} /> Correct Attendance
            </a>
            <a href="/admin/reports" className="btn btn-secondary" style={{ justifyContent: 'flex-start' }}>
              <Layers size={18} /> College Reports
            </a>
            <a href="/admin/settings" className="btn btn-secondary" style={{ justifyContent: 'flex-start' }}>
              <BookOpen size={18} /> Threshold Settings
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

