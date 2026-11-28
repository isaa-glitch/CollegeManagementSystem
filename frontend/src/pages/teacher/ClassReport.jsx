import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { teacherApi } from '../../api/teacherApi';
import DataTable from '../../components/DataTable';
import Toast from '../../components/Toast';
import Loader from '../../components/Loader';
import { Download, FileText, FileSpreadsheet, BookOpen } from 'lucide-react';
import { formatPercent } from '../../utils/format';

export default function TeacherClassReport() {
  const [searchParams] = useSearchParams();
  const [assignments, setAssignments] = useState([]);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    loadAssignments();
  }, []);

  const loadAssignments = async () => {
    try {
      const res = await teacherApi.getAssignments();
      if (res.success && res.data.length > 0) {
        setAssignments(res.data);
        const qId = searchParams.get('assignment');
        const defaultId = qId || res.data[0].id || res.data[0]._id;
        setSelectedAssignmentId(defaultId);
        loadReport(defaultId);
      }
    } catch {
      setToast({ message: 'Failed to load assigned subjects', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const loadReport = async (assignmentId) => {
    if (!assignmentId) return;
    try {
      const res = await teacherApi.getClassReport(assignmentId);
      if (res.success) setReport(res.data);
    } catch (err) {
      setToast({ message: err.response?.data?.error || 'Failed to load class report', type: 'error' });
    }
  };

  const handleAssignmentChange = (e) => {
    const aid = e.target.value;
    setSelectedAssignmentId(aid);
    loadReport(aid);
  };

  const exportReport = (format) => {
    if (!selectedAssignmentId) return;
    const url = teacherApi.getExportUrl(selectedAssignmentId, format);
    window.open(url, '_blank');
  };

  const columns = [
    { header: 'Roll Number', accessor: 'roll_no', width: '130px', render: (row) => <strong>{row.roll_no}</strong> },
    { header: 'Student Name', accessor: 'name' },
    { header: 'Attended', render: (row) => `${row.attended} / ${row.total_classes}` },
    { header: 'Absent', accessor: 'absent' },
    {
      header: 'Attendance %',
      accessor: 'percentage',
      render: (row) => (
        <span style={{ fontWeight: 700, color: row.is_defaulter ? 'var(--danger)' : '#059669' }}>
          {formatPercent(row.percentage)}
        </span>
      )
    },
    {
      header: 'Status',
      render: (row) => (
        <span className={`badge ${row.is_defaulter ? 'badge-defaulter' : 'badge-present'}`}>
          {row.is_defaulter ? 'Defaulter' : 'Regular'}
        </span>
      )
    },
    {
      header: 'Classes Needed to Reach 75%',
      render: (row) => (
        row.is_defaulter ? (
          <span style={{ color: 'var(--danger)', fontWeight: 600 }}>
            +{row.classes_needed} classes
          </span>
        ) : (
          <span style={{ color: 'var(--text-muted)' }}>
            Safe to miss: {row.safe_misses}
          </span>
        )
      )
    }
  ];

  if (loading) return <Loader message="Generating class attendance register..." />;

  const students = report?.students || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Subject Class Attendance Register</h1>
          <p className="page-subtitle">Cumulative student-by-student attendance register and exportable statements</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-secondary" onClick={() => exportReport('csv')}>
            <FileSpreadsheet size={18} /> Export CSV
          </button>
          <button className="btn btn-primary" onClick={() => exportReport('pdf')}>
            <FileText size={18} /> Export Official PDF
          </button>
        </div>
      </div>

      {/* Select Assignment */}
      <div className="card" style={{ padding: '1.25rem', marginBottom: '1.25rem' }}>
        <div style={{ maxWidth: '480px' }}>
          <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <BookOpen size={16} color="#4f46e5" />
            <span>Select Class / Subject</span>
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
      </div>

      {report && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="stat-label">Total Lectures Held</div>
            <div className="stat-value">{report.total_lectures}</div>
          </div>
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="stat-label">Class Average Attendance</div>
            <div className="stat-value" style={{ color: '#059669' }}>{formatPercent(report.class_average)}</div>
          </div>
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="stat-label">Enrolled Students</div>
            <div className="stat-value">{students.length}</div>
          </div>
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="stat-label">Defaulters in Class</div>
            <div className="stat-value" style={{ color: '#ef4444' }}>
              {students.filter((s) => s.is_defaulter).length}
            </div>
          </div>
        </div>
      )}

      <DataTable
        columns={columns}
        data={students}
        searchPlaceholder="Search students in this class..."
      />

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}

