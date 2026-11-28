import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { studentApi } from '../../api/studentApi';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import Loader from '../../components/Loader';
import { Plus } from 'lucide-react';
import { formatDate, formatDateTime } from '../../utils/format';

export default function StudentLeaveStatus() {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLeaves();
  }, []);

  const loadLeaves = async () => {
    try {
      const res = await studentApi.getLeaves();
      if (res.success) setLeaves(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      header: 'Submitted On',
      accessor: 'created_at',
      width: '150px',
      render: (row) => formatDateTime(row.created_at)
    },
    {
      header: 'Leave Period',
      render: (row) => `${formatDate(row.from_date)} - ${formatDate(row.to_date)}`
    },
    {
      header: 'Reason Given',
      accessor: 'reason',
      render: (row) => <span style={{ color: '#334155' }}>{row.reason}</span>
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (row) => <StatusBadge status={row.status} />
    },
    {
      header: 'Instructor Remarks',
      render: (row) => (
        <span style={{ fontSize: '0.85rem', color: row.review_note ? '#0f172a' : 'var(--text-muted)' }}>
          {row.review_note || 'Pending instructor review'}
        </span>
      )
    }
  ];

  if (loading) return <Loader message="Loading your submitted leave requests..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Leave Request Status</h1>
          <p className="page-subtitle">Track the approval workflow and teacher responses for your absence requests</p>
        </div>
        <Link to="/student/leave-apply" className="btn btn-primary">
          <Plus size={18} /> Apply for New Leave
        </Link>
      </div>

      <DataTable
        columns={columns}
        data={leaves}
        searchPlaceholder="Search your leave requests..."
        emptyMessage="You have not submitted any leave requests yet"
      />
    </div>
  );
}

