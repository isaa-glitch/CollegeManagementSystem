import React, { useState, useEffect } from 'react';
import { adminApi } from '../../api/adminApi';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import Toast from '../../components/Toast';
import Loader from '../../components/Loader';
import { Download, AlertTriangle, FileSpreadsheet } from 'lucide-react';
import { formatPercent } from '../../utils/format';

export default function AdminReports() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    try {
      const res = await adminApi.getReports();
      if (res.success) setData(res.data);
    } catch {
      setToast({ message: 'Failed to load college attendance report', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const downloadCollegeCsv = () => {
    window.open(adminApi.exportReportsUrl(), '_blank');
  };

  const columns = [
    { header: 'Roll No', accessor: 'roll_no', width: '130px', render: (row) => <strong>{row.roll_no}</strong> },
    { header: 'Student Name', accessor: 'name' },
    { header: 'Course', accessor: 'course_name' },
    { header: 'Section', render: (row) => `${row.section_name} (Sem ${row.semester})` },
    { header: 'Attended', render: (row) => `${row.attended} / ${row.total}` },
    {
      header: 'Attendance %',
      accessor: 'percentage',
      render: (row) => (
        <span style={{ fontWeight: 700, color: row.percentage < 75 ? 'var(--danger)' : 'var(--success)' }}>
          {formatPercent(row.percentage)}
        </span>
      )
    },
    {
      header: 'Shortfall',
      render: (row) => <span style={{ color: 'var(--danger)', fontWeight: 600 }}>-{row.shortfall}%</span>
    },
    {
      header: 'Classes Needed to Reach 75%',
      render: (row) => (
        <span className="badge badge-warning">
          +{row.classes_needed} consecutive lectures
        </span>
      )
    }
  ];

  if (loading) return <Loader message="Generating college attendance analytics..." />;

  const defaulters = data?.defaulters || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">College Attendance & Compliance Reports</h1>
          <p className="page-subtitle">Institution-wide attendance metrics, defaulter tracking, and official exports</p>
        </div>
        <button className="btn btn-primary" onClick={downloadCollegeCsv}>
          <FileSpreadsheet size={18} /> Export College CSV Report
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="stat-label">Total Active Students</div>
          <div className="stat-value">{data?.total_students || 0}</div>
        </div>
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="stat-label">Total Marked Lectures</div>
          <div className="stat-value">{data?.total_sessions || 0}</div>
        </div>
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="stat-label">College-Wide Average</div>
          <div className="stat-value" style={{ color: '#059669' }}>{formatPercent(data?.overall_attendance_percent)}</div>
        </div>
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="stat-label">Defaulter Students</div>
          <div className="stat-value" style={{ color: '#dc2626' }}>{defaulters.length}</div>
        </div>
      </div>

      {/* Defaulters Section */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#b91c1c' }}>
            <AlertTriangle size={20} />
            <span>Attendance Defaulters List (&lt; 75% Requirement)</span>
          </h2>
        </div>

        <DataTable
          columns={columns}
          data={defaulters}
          searchPlaceholder="Search defaulters by roll number, student name, or course..."
          emptyMessage="No students currently below the minimum attendance threshold"
        />
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}

