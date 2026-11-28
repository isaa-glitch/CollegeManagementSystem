import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { studentApi } from '../../api/studentApi';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import Loader from '../../components/Loader';
import { BookOpen, ArrowRight } from 'lucide-react';
import { formatPercent } from '../../utils/format';

export default function StudentSubjects() {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSubjects();
  }, []);

  const loadSubjects = async () => {
    try {
      const res = await studentApi.getSubjects();
      if (res.success) setSubjects(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { header: 'Code', accessor: 'subject_code', width: '120px', render: (row) => <strong>{row.subject_code}</strong> },
    { header: 'Subject Title', accessor: 'subject_name' },
    { header: 'Faculty Teacher', accessor: 'teacher_name' },
    { header: 'Attended', render: (row) => `${row.attended} / ${row.total_classes}` },
    { header: 'Absent', accessor: 'absent' },
    {
      header: 'Attendance %',
      accessor: 'percentage',
      render: (row) => (
        <span style={{ fontWeight: 800, color: row.is_defaulter ? 'var(--danger)' : '#059669' }}>
          {formatPercent(row.percentage)}
        </span>
      )
    },
    {
      header: 'Standing',
      render: (row) => (
        <StatusBadge
          status={row.is_defaulter ? 'defaulter' : 'good standing'}
          label={row.is_defaulter ? 'Defaulter' : 'Regular'}
        />
      )
    },
    {
      header: 'Details & History',
      render: (row) => (
        <Link
          to={`/student/subjects/${row.subject_id}`}
          className="btn btn-secondary btn-sm"
        >
          View Lectures <ArrowRight size={14} />
        </Link>
      )
    }
  ];

  if (loading) return <Loader message="Loading subject registers..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Subject-Wise Attendance Breakdown</h1>
          <p className="page-subtitle">Detailed attendance record, percentage standing, and lecture drilldown for each enrolled subject</p>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={subjects}
        searchPlaceholder="Filter subjects by code or name..."
      />
    </div>
  );
}

