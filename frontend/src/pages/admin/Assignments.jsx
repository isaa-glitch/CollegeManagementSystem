import React, { useState, useEffect } from 'react';
import { adminApi } from '../../api/adminApi';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import FormField from '../../components/FormField';
import Toast from '../../components/Toast';
import Loader from '../../components/Loader';
import { Plus, Trash2 } from 'lucide-react';

export default function AdminAssignments() {
  const [assignments, setAssignments] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    teacher_id: '',
    subject_id: '',
    section_id: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [aRes, tRes, subRes, secRes] = await Promise.all([
        adminApi.getAssignments(),
        adminApi.getTeachers(),
        adminApi.getSubjects(),
        adminApi.getSections()
      ]);
      if (aRes.success) setAssignments(aRes.data);
      if (tRes.success) setTeachers(tRes.data);
      if (subRes.success) setSubjects(subRes.data);
      if (secRes.success) setSections(secRes.data);
    } catch {
      setToast({ message: 'Failed to load faculty assignments', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const res = await adminApi.createAssignment(formData);
      if (res.success) {
        setToast({ message: 'Class assignment created successfully', type: 'success' });
        setIsModalOpen(false);
        setFormData({ teacher_id: '', subject_id: '', section_id: '' });
        loadData();
      }
    } catch (err) {
      setToast({ message: err.response?.data?.error || 'Failed to assign class', type: 'error' });
    }
  };

  const handleDelete = async (assignmentId) => {
    if (!window.confirm('Are you sure you want to revoke this teacher class assignment?')) return;
    try {
      const res = await adminApi.deleteAssignment(assignmentId);
      if (res.success) {
        setToast({ message: 'Assignment removed', type: 'success' });
        loadData();
      }
    } catch (err) {
      setToast({ message: err.response?.data?.error || 'Failed to remove assignment', type: 'error' });
    }
  };

  const columns = [
    { header: 'Faculty Teacher', accessor: 'teacher_name', render: (row) => <strong>{row.teacher_name}</strong> },
    { header: 'Teacher Code', accessor: 'teacher_employee_code' },
    { header: 'Assigned Subject', render: (row) => `${row.subject_name} (${row.subject_code})` },
    { header: 'Section', render: (row) => `${row.section_name} (Sem ${row.semester})` },
    { header: 'Course', accessor: 'course_name' },
    {
      header: 'Revoke',
      render: (row) => (
        <button
          className="btn btn-danger btn-sm"
          onClick={() => handleDelete(row.id || row._id)}
          title="Revoke Assignment"
        >
          <Trash2 size={14} /> Revoke
        </button>
      )
    }
  ];

  if (loading) return <Loader message="Loading teacher-subject allocations..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Faculty Class Allocations</h1>
          <p className="page-subtitle">Authorize teachers to manage and mark attendance for specific sections and subjects</p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsModalOpen(true)}>
          <Plus size={18} /> Assign Teacher to Class
        </button>
      </div>

      <DataTable
        columns={columns}
        data={assignments}
        searchPlaceholder="Search allocations by teacher, subject, section..."
      />

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Assign Faculty to Class"
        footer={(
          <>
            <button className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleCreate}>Save Allocation</button>
          </>
        )}
      >
        <form onSubmit={handleCreate}>
          <FormField
            label="Faculty Teacher"
            type="select"
            value={formData.teacher_id}
            onChange={(e) => setFormData({ ...formData, teacher_id: e.target.value })}
            placeholder="Select Faculty Member"
            required
            options={teachers.map((t) => ({ value: t.id || t._id, label: `${t.name} (${t.employee_code})` }))}
          />
          <FormField
            label="Subject"
            type="select"
            value={formData.subject_id}
            onChange={(e) => setFormData({ ...formData, subject_id: e.target.value })}
            placeholder="Select Subject"
            required
            options={subjects.map((s) => ({ value: s.id || s._id, label: `${s.name} (${s.code}) - Sem ${s.semester}` }))}
          />
          <FormField
            label="Class Section"
            type="select"
            value={formData.section_id}
            onChange={(e) => setFormData({ ...formData, section_id: e.target.value })}
            placeholder="Select Section"
            required
            options={sections.map((sec) => ({ value: sec.id || sec._id, label: `${sec.name} (Sem ${sec.semester}) - ${sec.course_name}` }))}
          />
        </form>
      </Modal>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}

