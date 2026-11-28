import React, { useState, useEffect } from 'react';
import { teacherApi } from '../../api/teacherApi';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import FormField from '../../components/FormField';
import Toast from '../../components/Toast';
import Loader from '../../components/Loader';
import { Check, X, CheckCircle, FileText } from 'lucide-react';
import { formatDate } from '../../utils/format';

export default function TeacherLeaves() {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const [selectedLeave, setSelectedLeave] = useState(null);
  const [reviewStatus, setReviewStatus] = useState('approved');
  const [reviewNote, setReviewNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadLeaves();
  }, []);

  const loadLeaves = async () => {
    try {
      const res = await teacherApi.getLeaves();
      if (res.success) setLeaves(res.data);
    } catch {
      setToast({ message: 'Failed to load leave requests', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const openReview = (leave, status) => {
    setSelectedLeave(leave);
    setReviewStatus(status);
    setReviewNote('');
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!selectedLeave) return;
    setSubmitting(true);
    try {
      const res = await teacherApi.reviewLeave(selectedLeave.id || selectedLeave._id, {
        status: reviewStatus,
        review_note: reviewNote
      });
      if (res.success) {
        setToast({ message: `Leave request marked as ${reviewStatus}!`, type: 'success' });
        setSelectedLeave(null);
        loadLeaves();
      }
    } catch (err) {
      setToast({ message: err.response?.data?.error || 'Review submission failed', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    { header: 'Roll No', accessor: 'roll_no', width: '120px', render: (row) => <strong>{row.roll_no}</strong> },
    { header: 'Student Name', accessor: 'student_name' },
    { header: 'Section', accessor: 'section_name' },
    { header: 'From Date', render: (row) => formatDate(row.from_date) },
    { header: 'To Date', render: (row) => formatDate(row.to_date) },
    {
      header: 'Reason',
      render: (row) => (
        <span style={{ fontSize: '0.85rem', color: '#334155' }} title={row.reason}>
          {row.reason.length > 50 ? `${row.reason.slice(0, 50)}...` : row.reason}
        </span>
      )
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (row) => <StatusBadge status={row.status} />
    },
    {
      header: 'Actions',
      render: (row) => (
        row.status === 'pending' ? (
          <div style={{ display: 'flex', gap: '0.4rem' }}>
            <button
              className="btn btn-success btn-sm"
              onClick={() => openReview(row, 'approved')}
              title="Approve Leave"
            >
              <Check size={14} /> Approve
            </button>
            <button
              className="btn btn-danger btn-sm"
              onClick={() => openReview(row, 'rejected')}
              title="Reject Leave"
            >
              <X size={14} /> Reject
            </button>
          </div>
        ) : (
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            {row.review_note ? `Note: "${row.review_note}"` : 'Reviewed'}
          </span>
        )
      )
    }
  ];

  if (loading) return <Loader message="Loading leave applications..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Student Leave Applications</h1>
          <p className="page-subtitle">Review, approve, or reject absence requests submitted by students in your classes</p>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={leaves}
        searchPlaceholder="Search leave requests by student name, roll number..."
        emptyMessage="No leave requests pending for your sections"
      />

      {/* Review Modal */}
      <Modal
        isOpen={!!selectedLeave}
        onClose={() => setSelectedLeave(null)}
        title={`Review Leave: ${selectedLeave?.student_name} (${selectedLeave?.roll_no})`}
        footer={(
          <>
            <button className="btn btn-secondary" onClick={() => setSelectedLeave(null)}>Cancel</button>
            <button
              className={`btn ${reviewStatus === 'approved' ? 'btn-success' : 'btn-danger'}`}
              onClick={handleReviewSubmit}
              disabled={submitting}
            >
              Confirm {reviewStatus === 'approved' ? 'Approval' : 'Rejection'}
            </button>
          </>
        )}
      >
        {selectedLeave && (
          <form onSubmit={handleReviewSubmit}>
            <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: 'var(--radius-sm)', marginBottom: '1.25rem', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                Dates: <strong>{formatDate(selectedLeave.from_date)}</strong> to <strong>{formatDate(selectedLeave.to_date)}</strong>
              </div>
              <div style={{ fontSize: '0.9rem', color: '#0f172a' }}>
                <strong>Reason given:</strong> "{selectedLeave.reason}"
              </div>
            </div>

            <FormField
              label="Review Decision"
              type="select"
              value={reviewStatus}
              onChange={(e) => setReviewStatus(e.target.value)}
              required
              options={[
                { value: 'approved', label: 'Approve Leave Request' },
                { value: 'rejected', label: 'Reject Leave Request' }
              ]}
            />

            <FormField
              label="Instructor Note / Remarks for Student"
              type="textarea"
              rows={3}
              placeholder="e.g. Leave approved. Student must submit lab assignment upon return."
              value={reviewNote}
              onChange={(e) => setReviewNote(e.target.value)}
            />
          </form>
        )}
      </Modal>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}

