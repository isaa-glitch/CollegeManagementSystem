import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { studentApi } from '../../api/studentApi';
import FormField from '../../components/FormField';
import Toast from '../../components/Toast';
import { Send, FileText } from 'lucide-react';

export default function StudentLeaveApply() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    from_date: '',
    to_date: '',
    reason: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (new Date(formData.to_date) < new Date(formData.from_date)) {
      setToast({ message: 'End date cannot be earlier than start date', type: 'error' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await studentApi.applyLeave(formData);
      if (res.success) {
        setToast({ message: 'Leave application submitted successfully!', type: 'success' });
        setTimeout(() => {
          navigate('/student/leave-status');
        }, 1200);
      }
    } catch (err) {
      setToast({ message: err.response?.data?.error || 'Failed to submit leave', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Submit Leave Application</h1>
          <p className="page-subtitle">Formally request academic absence approval from your class instructors</p>
        </div>
      </div>

      <div style={{ maxWidth: '640px' }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <FileText size={20} color="#4f46e5" />
              <span>Leave Application Details</span>
            </h2>
          </div>

          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <FormField
                label="From Date"
                type="date"
                value={formData.from_date}
                onChange={(e) => setFormData({ ...formData, from_date: e.target.value })}
                required
              />
              <FormField
                label="To Date"
                type="date"
                value={formData.to_date}
                onChange={(e) => setFormData({ ...formData, to_date: e.target.value })}
                required
              />
            </div>

            <FormField
              label="Reason for Absence"
              type="textarea"
              rows={4}
              placeholder="Provide a clear, detailed reason for your leave (medical, personal, university event, etc.)..."
              value={formData.reason}
              onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
              required
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                <Send size={18} /> {submitting ? 'Submitting...' : 'Send Leave Request'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}

