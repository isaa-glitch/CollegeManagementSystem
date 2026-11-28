import React, { useState, useEffect } from 'react';
import { adminApi } from '../../api/adminApi';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import FormField from '../../components/FormField';
import StatusBadge from '../../components/StatusBadge';
import Toast from '../../components/Toast';
import Loader from '../../components/Loader';
import { Plus, Edit2, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AdminStudents() {
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [currentStudent, setCurrentStudent] = useState(null);

  const [formData, setFormData] = useState({
    roll_no: '',
    name: '',
    email: '',
    course_id: '',
    section_id: '',
    semester: 1,
    phone: '',
    guardian_email: '',
    password: ''
  });

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      const [stRes, cRes, secRes] = await Promise.all([
        adminApi.getStudents(),
        adminApi.getCourses(),
        adminApi.getSections()
      ]);
      if (stRes.success) setStudents(stRes.data);
      if (cRes.success) setCourses(cRes.data);
      if (secRes.success) setSections(secRes.data);
    } catch {
      setToast({ message: 'Failed to load student data', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const loadStudents = async () => {
    try {
      const res = await adminApi.getStudents();
      if (res.success) setStudents(res.data);
    } catch {
      setToast({ message: 'Error reloading students', type: 'error' });
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const res = await adminApi.createStudent(formData);
      if (res.success) {
        setToast({ message: 'Student created successfully', type: 'success' });
        setIsAddOpen(false);
        resetForm();
        loadStudents();
      }
    } catch (err) {
      setToast({ message: err.response?.data?.error || 'Failed to add student', type: 'error' });
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!currentStudent) return;
    try {
      const res = await adminApi.updateStudent(currentStudent.id || currentStudent._id, formData);
      if (res.success) {
        setToast({ message: 'Student updated successfully', type: 'success' });
        setIsEditOpen(false);
        setCurrentStudent(null);
        resetForm();
        loadStudents();
      }
    } catch (err) {
      setToast({ message: err.response?.data?.error || 'Failed to update student', type: 'error' });
    }
  };

  const openEdit = (st) => {
    setCurrentStudent(st);
    setFormData({
      roll_no: st.roll_no || '',
      name: st.name || '',
      email: st.email || '',
      course_id: st.course_id || '',
      section_id: st.section_id || '',
      semester: st.semester || 1,
      phone: st.phone || '',
      guardian_email: st.guardian_email || '',
      password: ''
    });
    setIsEditOpen(true);
  };

  const resetForm = () => {
    setFormData({
      roll_no: '',
      name: '',
      email: '',
      course_id: '',
      section_id: '',
      semester: 1,
      phone: '',
      guardian_email: '',
      password: ''
    });
  };

  const columns = [
    { header: 'Roll Number', accessor: 'roll_no', width: '130px' },
    { header: 'Student Name', accessor: 'name' },
    { header: 'Course', accessor: 'course_name' },
    { header: 'Section / Sem', render: (row) => `${row.section_name} (Sem ${row.semester})` },
    { header: 'Email', accessor: 'email' },
    { header: 'Contact', accessor: 'phone' },
    {
      header: 'Status',
      accessor: 'is_active',
      render: (row) => <StatusBadge status={row.is_active ? 'active' : 'inactive'} />
    },
    {
      header: 'Actions',
      render: (row) => (
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => openEdit(row)}
          title="Edit Student"
        >
          <Edit2 size={14} /> Edit
        </button>
      )
    }
  ];

  if (loading) return <Loader message="Loading student records..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Students Directory</h1>
          <p className="page-subtitle">Roster of all enrolled students, class sections, and guardians</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <Link to="/admin/students/import" className="btn btn-secondary">
            <Upload size={18} /> Bulk Import CSV
          </Link>
          <button className="btn btn-primary" onClick={() => { resetForm(); setIsAddOpen(true); }}>
            <Plus size={18} /> Add Single Student
          </button>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={students}
        searchPlaceholder="Search students by name, roll number, course..."
      />

      {/* Add Modal */}
      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Enroll New Student"
        size="lg"
        footer={(
          <>
            <button className="btn btn-secondary" onClick={() => setIsAddOpen(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleCreate}>Save Student</button>
          </>
        )}
      >
        <form onSubmit={handleCreate}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <FormField
              label="Roll Number"
              placeholder="e.g. BCA-2024-015"
              value={formData.roll_no}
              onChange={(e) => setFormData({ ...formData, roll_no: e.target.value })}
              required
            />
            <FormField
              label="Full Name"
              placeholder="e.g. Aman Gupta"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
            <FormField
              label="Email Address"
              type="email"
              placeholder="e.g. aman@college.edu"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
            />
            <FormField
              label="Course"
              type="select"
              value={formData.course_id}
              onChange={(e) => setFormData({ ...formData, course_id: e.target.value })}
              placeholder="Select Course"
              required
              options={courses.map((c) => ({ value: c.id || c._id, label: c.name }))}
            />
            <FormField
              label="Section"
              type="select"
              value={formData.section_id}
              onChange={(e) => setFormData({ ...formData, section_id: e.target.value })}
              placeholder="Select Section"
              required
              options={sections.map((s) => ({ value: s.id || s._id, label: `${s.name} (Sem ${s.semester})` }))}
            />
            <FormField
              label="Semester"
              type="number"
              value={formData.semester}
              onChange={(e) => setFormData({ ...formData, semester: e.target.value })}
              required
            />
            <FormField
              label="Student Phone"
              placeholder="+91 ..."
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            />
            <FormField
              label="Guardian Email"
              type="email"
              placeholder="parent@gmail.com"
              value={formData.guardian_email}
              onChange={(e) => setFormData({ ...formData, guardian_email: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Edit Student Information"
        size="lg"
        footer={(
          <>
            <button className="btn btn-secondary" onClick={() => setIsEditOpen(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleUpdate}>Update Details</button>
          </>
        )}
      >
        <form onSubmit={handleUpdate}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <FormField
              label="Full Name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
            <FormField
              label="Email Address"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
            />
            <FormField
              label="Course"
              type="select"
              value={formData.course_id}
              onChange={(e) => setFormData({ ...formData, course_id: e.target.value })}
              required
              options={courses.map((c) => ({ value: c.id || c._id, label: c.name }))}
            />
            <FormField
              label="Section"
              type="select"
              value={formData.section_id}
              onChange={(e) => setFormData({ ...formData, section_id: e.target.value })}
              required
              options={sections.map((s) => ({ value: s.id || s._id, label: `${s.name} (Sem ${s.semester})` }))}
            />
            <FormField
              label="Semester"
              type="number"
              value={formData.semester}
              onChange={(e) => setFormData({ ...formData, semester: e.target.value })}
              required
            />
            <FormField
              label="Student Phone"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            />
            <FormField
              label="Guardian Email"
              type="email"
              value={formData.guardian_email}
              onChange={(e) => setFormData({ ...formData, guardian_email: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}

