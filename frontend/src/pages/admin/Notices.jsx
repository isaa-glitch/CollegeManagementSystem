import React, { useState, useEffect } from 'react';
import { adminApi } from '../../api/adminApi';
import Modal from '../../components/Modal';
import FormField from '../../components/FormField';
import Toast from '../../components/Toast';
import Loader from '../../components/Loader';
import { Plus, Bell } from 'lucide-react';
import { formatDateTime } from '../../utils/format';
import { NOTICE_AUDIENCE } from '../../utils/constants';

export default function AdminNotices() {
  const [notices, setNotices] = useState([]);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    body: '',
    audience: 'all',
    section_id: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [nRes, sRes] = await Promise.all([
        adminApi.getNotices(),
        adminApi.getSections()
      ]);
      if (nRes.success) setNotices(nRes.data);
      if (sRes.success) setSections(sRes.data);
    } catch {
      setToast({ message: 'Failed to load notices', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const res = await adminApi.createNotice(formData);
      if (res.success) {
        setToast({ message: 'Notice published successfully', type: 'success' });
        setIsModalOpen(false);
        setFormData({ title: '', body: '', audience: 'all', section_id: '' });
        loadData();
      }
    } catch (err) {
      setToast({ message: err.response?.data?.error || 'Failed to publish notice', type: 'error' });
    }
  };

  if (loading) return <Loader message="Loading notice board..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Campus Announcements & Notices</h1>
          <p className="page-subtitle">Publish broadcasts and targeted communications to faculty and students</p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsModalOpen(true)}>
          <Plus size={18} /> Post New Notice
        </button>
      </div>

      <div style={{ maxWidth: '900px' }}>
        {notices.length > 0 ? (
          notices.map((n) => (
            <div key={n.id || n._id} className="notice-card">
              <div className="notice-header">
                <div>
                  <h3 className="notice-title">{n.title}</h3>
                  <div className="notice-meta">
                    Target: <strong style={{ textTransform: 'capitalize' }}>{n.audience}</strong>
                    {n.section_name && ` (${n.section_name})`} &bull; Posted by {n.author_name} ({n.author_role}) &bull; {formatDateTime(n.created_at)}
                  </div>
                </div>
              </div>
              <p className="notice-body">{n.body}</p>
            </div>
          ))
        ) : (
          <div className="card empty-state">
            <Bell size={36} />
            <h3>No notices posted yet</h3>
            <p>Broadcasts will appear here once published</p>
          </div>
        )}
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Publish Campus Notice"
        footer={(
          <>
            <button className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleCreate}>Publish Notice</button>
          </>
        )}
      >
        <form onSubmit={handleCreate}>
          <FormField
            label="Notice Title / Headline"
            placeholder="e.g. Schedule for Mid-Term Practical Exams"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            required
          />
          <FormField
            label="Target Audience"
            type="select"
            value={formData.audience}
            onChange={(e) => setFormData({ ...formData, audience: e.target.value })}
            required
            options={NOTICE_AUDIENCE}
          />
          {formData.audience === 'section' && (
            <FormField
              label="Specific Section"
              type="select"
              value={formData.section_id}
              onChange={(e) => setFormData({ ...formData, section_id: e.target.value })}
              placeholder="Select Target Section"
              required
              options={sections.map((s) => ({ value: s.id || s._id, label: `${s.name} (Sem ${s.semester}) - ${s.course_name}` }))}
            />
          )}
          <FormField
            label="Notice Content & Body"
            type="textarea"
            rows={5}
            placeholder="Write full notice details here..."
            value={formData.body}
            onChange={(e) => setFormData({ ...formData, body: e.target.value })}
            required
          />
        </form>
      </Modal>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}

