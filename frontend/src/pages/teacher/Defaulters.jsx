import React, { useState, useEffect } from 'react';
import { teacherApi } from '../../api/teacherApi';
import DataTable from '../../components/DataTable';
import Toast from '../../components/Toast';
import Loader from '../../components/Loader';
import { AlertTriangle, Mail, Phone } from 'lucide-react';
import { formatPercent } from '../../utils/format';

export default function TeacherDefaulters() {
  const [defaulters, setDefaulters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    loadDefaulters();
  }, []);

  const loadDefaulters = async () => {
    try {
      const res = await teacherApi.getDefaulters();
      if (res.success) setDefaulters(res.data);
    } catch {
      setToast({ message: 'Failed to load defaulters', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { header: 'Roll No', accessor: 'roll_no', width: '130px', render: (row) => <strong>{row.roll_no}</strong> },
    { header: 'Student Name', accessor: 'name' },
    { header: 'Course & Section', render: (row) => `${row.course_name} - ${row.section_name} (Sem ${row.semester})` },
    { header: 'Attended Classes', render: (row) => `${row.attended} / ${row.total}` },
    {
      header: 'Attendance %',
      accessor: 'percentage',
      render: (row) => (
        <span style={{ fontWeight: 700, color: 'var(--danger)' }}>
          {formatPercent(row.percentage)}
        </span>
      )
    },
    {
      header: 'Shortfall',
      render: (row) => <span style={{ color: 'var(--danger)', fontWeight: 600 }}>-{row.shortfall}%</span>
    },
    {
      header: 'Classes Needed to Clear Defaulter',
      render: (row) => (
        <span className="badge badge-warning">
          +{row.classes_needed} consecutive classes
        </span>
      )
    },
    {
      header: 'Contact Info',
      render: (row) => (
        <div style={{ fontSize: '0.8rem' }}>
          {row.phone && <div>📞 {row.phone}</div>}
          {row.guardian_email && <div style={{ color: 'var(--text-muted)' }}>✉️ {row.guardian_email}</div>}
        </div>
      )
    }
  ];

  if (loading) return <Loader message="Analyzing defaulter records..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Low Attendance Defaulters List</h1>
          <p className="page-subtitle">Students in your assigned sections who fall below the mandatory 75% attendance threshold</p>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={defaulters}
        searchPlaceholder="Search defaulters by roll number, name..."
        emptyMessage="Excellent! No students in your sections are currently below 75% attendance."
      />

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}

