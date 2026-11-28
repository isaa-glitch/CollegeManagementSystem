import React, { useState, useEffect } from 'react';
import { teacherApi } from '../../api/teacherApi';
import Modal from '../../components/Modal';
import FormField from '../../components/FormField';
import Toast from '../../components/Toast';
import Loader from '../../components/Loader';
import { Plus, Bell } from 'lucide-react';
import { formatDateTime } from '../../utils/format';

export default function TeacherNotices() {
  const [notices, setNotices] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    body: '',
    section_id: '',
    audience: 'section'
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [nRes, aRes] = await Promise.all([
        teacherApi.getNotices(),
        teacherApi.getAssignments()
      ]);
      if (nRes.success) setNotices(nRes.data);
      if (aRes.success) {
        setAssignments(aRes.data);
        if (aRes.data.length > 0) {
          setFormData((prev) => ({ ...prev, section_id: aRes.data[0].section_id }));
        }
      }
    } catch {
      setToast({ message: 'Failed to load notices', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const res = await teacherApi.postNotice(formData);
      if (res.success) {
        setToast({ message: 'Notice posted to your class successfully!', type: 'success' });
        setIsModalOpen(false);
        setFormData({ title: '', body: '', section_id: assignments[0]?.section_id || '', audience: 'section' });
        loadData();
      }
    } catch (err) {
      setToast({ message: err.response?.data?.error || 'Failed to post notice', type: 'error' });
    }
  };

  if (loading) return <Loader message="Loading class announcements..." />;

  // Unique sections taught by this teacher
  const uniqueSections = [];
  const secSet = new Set();
  assignments.forEach((a) => {
    if (!secSet.has(a.section_id)) {
      secSet.add(a.section_id);
      uniqueSections.push({ id: a.section_id, name: `${a.section_name} (${a.course_name})` });
    }
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Class Announcements & Campus Bulletins</h1>
          <p className="page-subtitle">Publish homework, test dates, and reminders directly to your classroom sections</p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsModalOpen(true)}>
          <Plus size={18} /> Broadcast to My Class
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
                    {n.section_name && ` (${n.section_name})`} &bull; Posted by {n.author_name} &bull; {formatDateTime(n.created_at)}
                  </div>
                </div>
              </div>
              <p className="notice-body">{n.body}</p>
            </div>
          ))
        ) : (
          <div className="card empty-state">
            <Bell size={36} />
            <h3>No notices available right now</h3>
          </div>
        )}
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Post Notice to Your Section"
        footer={(
          <>
            <button className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleCreate}>Post Announcement</button>
          </>
        )}
      >
        <form onSubmit={handleCreate}>
          <FormField
            label="Notice Title"
            placeholder="e.g. Lab Project Milestone 1 Due Date"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            required
          />
          <FormField
            label="Target Class Section"
            type="select"
            value={formData.section_id}
            onChange={(e) => setFormData({ ...formData, section_id: e.target.value })}
            required
            options={uniqueSections.map((s) => ({ value: s.id, label: s.name }))}
          />
          <FormField
            label="Notice Message"
            type="textarea"
            rows={5}
            placeholder="Write announcement body..."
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

