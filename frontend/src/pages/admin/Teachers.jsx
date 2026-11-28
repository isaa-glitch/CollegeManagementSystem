import React, { useState, useEffect } from 'react';
import { adminApi } from '../../api/adminApi';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import FormField from '../../components/FormField';
import StatusBadge from '../../components/StatusBadge';
import Toast from '../../components/Toast';
import Loader from '../../components/Loader';
import { Plus, Edit2, Key, Power } from 'lucide-react';

export default function AdminTeachers() {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Modal states
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [currentTeacher, setCurrentTeacher] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    employee_code: '',
    department: 'Computer Applications',
    phone: '',
    password: ''
  });

  useEffect(() => {
    loadTeachers();
  }, []);

  const loadTeachers = async () => {
    try {
      const res = await adminApi.getTeachers();
      if (res.success) setTeachers(res.data);
    } catch {
      setToast({ message: 'Failed to load teachers', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const res = await adminApi.createTeacher(formData);
      if (res.success) {
        setToast({ message: 'Teacher added successfully', type: 'success' });
        setIsAddOpen(false);
        resetForm();
        loadTeachers();
      }
    } catch (err) {
      setToast({ message: err.response?.data?.error || 'Failed to add teacher', type: 'error' });
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!currentTeacher) return;
    try {
      const res = await adminApi.updateTeacher(currentTeacher.id || currentTeacher._id, formData);
      if (res.success) {
        setToast({ message: 'Teacher updated successfully', type: 'success' });
        setIsEditOpen(false);
        setCurrentTeacher(null);
        resetForm();
        loadTeachers();
      }
    } catch (err) {
      setToast({ message: err.response?.data?.error || 'Failed to update teacher', type: 'error' });
    }
  };

  const handleResetPassword = async (teacher) => {
    if (!window.confirm(`Reset password for ${teacher.name}? A temporary password will be generated.`)) return;
    try {
      const res = await adminApi.resetTeacherPassword(teacher.id || teacher._id);
      if (res.success) {
        setToast({ message: res.message, type: 'success' });
      }
    } catch (err) {
      setToast({ message: err.response?.data?.error || 'Failed to reset password', type: 'error' });
    }
  };

  const handleToggleStatus = async (teacher) => {
    const nextStatus = !teacher.is_active;
    try {
      const res = await adminApi.toggleTeacherStatus(teacher.id || teacher._id, nextStatus);
      if (res.success) {
        setToast({ message: res.message, type: 'success' });
        loadTeachers();
      }
    } catch (err) {
      setToast({ message: err.response?.data?.error || 'Failed to change status', type: 'error' });
    }
  };

  const openEdit = (teacher) => {
    setCurrentTeacher(teacher);
    setFormData({
      name: teacher.name || '',
      email: teacher.email || '',
      employee_code: teacher.employee_code || '',
      department: teacher.department || 'Computer Applications',
      phone: teacher.phone || '',
      password: ''
    });
    setIsEditOpen(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      employee_code: '',
      department: 'Computer Applications',
      phone: '',
      password: ''
    });
  };

  const columns = [
    { header: 'Emp Code', accessor: 'employee_code', width: '120px' },
    { header: 'Full Name', accessor: 'name' },
    { header: 'Email Address', accessor: 'email' },
    { header: 'Department', accessor: 'department' },
    { header: 'Phone', accessor: 'phone' },
    {
      header: 'Status',
      accessor: 'is_active',
      render: (row) => <StatusBadge status={row.is_active ? 'active' : 'inactive'} />
    },
    {
      header: 'Actions',
      render: (row) => (
        <div style={{ display: 'flex', gap: '0.4rem' }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => openEdit(row)}
            title="Edit Teacher"
          >
            <Edit2 size={14} /> Edit
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => handleResetPassword(row)}
            title="Reset Password"
          >
            <Key size={14} />
          </button>
          <button
            className={`btn btn-sm ${row.is_active ? 'btn-danger' : 'btn-success'}`}
            onClick={() => handleToggleStatus(row)}
            title={row.is_active ? 'Deactivate' : 'Activate'}
          >
            <Power size={14} />
          </button>
        </div>
      )
    }
  ];

  if (loading) return <Loader message="Loading faculty roster..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Faculty & Teachers</h1>
          <p className="page-subtitle">Manage instructor credentials, departments, and class privileges</p>
        </div>
        <button className="btn btn-primary" onClick={() => { resetForm(); setIsAddOpen(true); }}>
          <Plus size={18} /> Add New Teacher
        </button>
      </div>

      <DataTable
        columns={columns}
        data={teachers}
        searchPlaceholder="Search faculty by name, code, email..."
      />

      {/* Add Modal */}
      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Register Faculty Member"
        footer={(
          <>
            <button className="btn btn-secondary" onClick={() => setIsAddOpen(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleCreate}>Save Teacher</button>
          </>
        )}
      >
        <form onSubmit={handleCreate}>
          <FormField
            label="Employee Code"
            placeholder="e.g. EMP-105"
            value={formData.employee_code}
            onChange={(e) => setFormData({ ...formData, employee_code: e.target.value })}
            required
          />
          <FormField
            label="Full Name"
            placeholder="e.g. Dr. Ramesh Gupta"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />
          <FormField
            label="Email Address"
            type="email"
            placeholder="e.g. ramesh@college.edu"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            required
          />
          <FormField
            label="Department"
            placeholder="e.g. Computer Science"
            value={formData.department}
            onChange={(e) => setFormData({ ...formData, department: e.target.value })}
            required
          />
          <FormField
            label="Phone Number"
            placeholder="e.g. +91 9876543210"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
          />
          <FormField
            label="Initial Password"
            type="password"
            placeholder="Leave blank for Teacher@123"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
          />
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Edit Faculty Details"
        footer={(
          <>
            <button className="btn btn-secondary" onClick={() => setIsEditOpen(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleUpdate}>Update Details</button>
          </>
        )}
      >
        <form onSubmit={handleUpdate}>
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
            label="Department"
            value={formData.department}
            onChange={(e) => setFormData({ ...formData, department: e.target.value })}
            required
          />
          <FormField
            label="Phone Number"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
          />
        </form>
      </Modal>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}

