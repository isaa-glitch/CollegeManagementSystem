import React, { useState, useEffect } from 'react';
import { adminApi } from '../../api/adminApi';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import FormField from '../../components/FormField';
import Toast from '../../components/Toast';
import Loader from '../../components/Loader';
import { Plus } from 'lucide-react';

export default function AdminSubjects() {
  const [subjects, setSubjects] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    course_id: '',
    semester: 1,
    code: '',
    name: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [subRes, cRes] = await Promise.all([
        adminApi.getSubjects(),
        adminApi.getCourses()
      ]);
      if (subRes.success) setSubjects(subRes.data);
      if (cRes.success) setCourses(cRes.data);
    } catch {
      setToast({ message: 'Failed to load subjects', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const res = await adminApi.createSubject(formData);
      if (res.success) {
        setToast({ message: 'Subject created successfully', type: 'success' });
        setIsModalOpen(false);
        setFormData({ course_id: '', semester: 1, code: '', name: '' });
        loadData();
      }
    } catch (err) {
      setToast({ message: err.response?.data?.error || 'Failed to create subject', type: 'error' });
    }
  };

  const columns = [
    { header: 'Subject Code', accessor: 'code', width: '140px', render: (row) => <strong>{row.code}</strong> },
    { header: 'Subject Name', accessor: 'name' },
    { header: 'Course / Program', accessor: 'course_name' },
    { header: 'Semester', accessor: 'semester', width: '120px', render: (row) => `Semester ${row.semester}` }
  ];

  if (loading) return <Loader message="Loading curriculum subjects..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Curriculum Subjects</h1>
          <p className="page-subtitle">Configure syllabus courses, semester subjects, and paper codes</p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsModalOpen(true)}>
          <Plus size={18} /> Add New Subject
        </button>
      </div>

      <DataTable
        columns={columns}
        data={subjects}
        searchPlaceholder="Search subjects by code or title..."
      />

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Create New Subject"
        footer={(
          <>
            <button className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleCreate}>Save Subject</button>
          </>
        )}
      >
        <form onSubmit={handleCreate}>
          <FormField
            label="Degree Course"
            type="select"
            value={formData.course_id}
            onChange={(e) => setFormData({ ...formData, course_id: e.target.value })}
            placeholder="Select Course"
            required
            options={courses.map((c) => ({ value: c.id || c._id, label: c.name }))}
          />
          <FormField
            label="Semester Number"
            type="number"
            min="1"
            max="12"
            value={formData.semester}
            onChange={(e) => setFormData({ ...formData, semester: e.target.value })}
            required
          />
          <FormField
            label="Subject Code"
            placeholder="e.g. BC501 or CS302"
            value={formData.code}
            onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
            required
          />
          <FormField
            label="Subject Title"
            placeholder="e.g. Distributed Operating Systems"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />
        </form>
      </Modal>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}

