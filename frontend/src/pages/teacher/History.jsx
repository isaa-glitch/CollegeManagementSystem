import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { teacherApi } from '../../api/teacherApi';
import DataTable from '../../components/DataTable';
import Toast from '../../components/Toast';
import Loader from '../../components/Loader';
import { Edit2, Lock, Filter } from 'lucide-react';
import { formatPercent } from '../../utils/format';

export default function TeacherHistory() {
  const [sessions, setSessions] = useState([]);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const params = {};
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;
      const res = await teacherApi.getHistory(params);
      if (res.success) setSessions(res.data);
    } catch {
      setToast({ message: 'Failed to load lecture history', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleFilter = (e) => {
    e.preventDefault();
    loadHistory();
  };

  const columns = [
    { header: 'Date', accessor: 'date', width: '120px', render: (row) => <strong>{row.date}</strong> },
    { header: 'Period', accessor: 'period', width: '90px', render: (row) => `Period ${row.period}` },
    { header: 'Subject', render: (row) => `${row.subject_name} (${row.subject_code})` },
    { header: 'Section', render: (row) => `${row.section_name} (Sem ${row.semester})` },
    {
      header: 'Attendance Ratio',
      render: (row) => (
        <span>
          <strong style={{ color: '#059669' }}>{row.present_count}</strong> / {row.total_students} Present
        </span>
      )
    },
    {
      header: 'Attendance %',
      accessor: 'percentage',
      render: (row) => (
        <span style={{ fontWeight: 700, color: row.percentage < 75 ? 'var(--danger)' : '#059669' }}>
          {formatPercent(row.percentage)}
        </span>
      )
    },
    {
      header: 'Actions',
      render: (row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {row.can_edit ? (
            <Link
              to={`/teacher/edit-attendance?session=${row.id || row._id}`}
              className="btn btn-secondary btn-sm"
              title="Edit Attendance within window"
            >
              <Edit2 size={14} /> Edit
            </Link>
          ) : (
            <span
              className="badge"
              style={{ background: '#f1f5f9', color: '#64748b' }}
              title="Edit window closed (24 hours elapsed)"
            >
              <Lock size={12} /> Window Closed
            </span>
          )}
        </div>
      )
    }
  ];

  if (loading) return <Loader message="Loading marked lectures history..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Lecture Attendance Register & History</h1>
          <p className="page-subtitle">Chronological record of all past attendance sessions taken by you</p>
        </div>
      </div>

      {/* Date Filter */}
      <div className="card" style={{ padding: '1rem 1.25rem', marginBottom: '1.25rem' }}>
        <form onSubmit={handleFilter} style={{ display: 'flex', gap: '1rem', alignItems: 'end', flexWrap: 'wrap' }}>
          <div>
            <label className="form-label">From Date</label>
            <input
              type="date"
              className="form-control"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </div>
          <div>
            <label className="form-label">To Date</label>
            <input
              type="date"
              className="form-control"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-secondary">
            <Filter size={16} /> Filter Date Range
          </button>
          {(dateFrom || dateTo) && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => { setDateFrom(''); setDateTo(''); setTimeout(loadHistory, 0); }}
            >
              Clear Filter
            </button>
          )}
        </form>
      </div>

      <DataTable
        columns={columns}
        data={sessions}
        searchPlaceholder="Search history by subject or section..."
        emptyMessage="No lectures marked for the selected criteria"
      />

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}

