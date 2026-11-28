import React, { useState, useEffect } from 'react';
import { adminApi } from '../../api/adminApi';
import Modal from '../../components/Modal';
import FormField from '../../components/FormField';
import Toast from '../../components/Toast';
import Loader from '../../components/Loader';
import { Plus, Layers, Grid } from 'lucide-react';

export default function AdminCourses() {
  const [courses, setCourses] = useState([]);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Modals
  const [isCourseModalOpen, setIsCourseModalOpen] = useState(false);
  const [isSectionModalOpen, setIsSectionModalOpen] = useState(false);

  const [courseForm, setCourseForm] = useState({ name: '', duration_years: 3 });
  const [sectionForm, setSectionForm] = useState({ course_id: '', semester: 1, name: '' });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [cRes, sRes] = await Promise.all([
        adminApi.getCourses(),
        adminApi.getSections()
      ]);
      if (cRes.success) setCourses(cRes.data);
      if (sRes.success) setSections(sRes.data);
    } catch {
      setToast({ message: 'Failed to load courses data', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    try {
      const res = await adminApi.createCourse(courseForm);
      if (res.success) {
        setToast({ message: 'Course created successfully', type: 'success' });
        setIsCourseModalOpen(false);
        setCourseForm({ name: '', duration_years: 3 });
        loadData();
      }
    } catch (err) {
      setToast({ message: err.response?.data?.error || 'Failed to create course', type: 'error' });
    }
  };

  const handleCreateSection = async (e) => {
    e.preventDefault();
    try {
      const res = await adminApi.createSection(sectionForm);
      if (res.success) {
        setToast({ message: 'Section created successfully', type: 'success' });
        setIsSectionModalOpen(false);
        setSectionForm({ course_id: '', semester: 1, name: '' });
        loadData();
      }
    } catch (err) {
      setToast({ message: err.response?.data?.error || 'Failed to create section', type: 'error' });
    }
  };

  if (loading) return <Loader message="Loading academic programs & sections..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Degree Programs & Sections</h1>
          <p className="page-subtitle">Configure academic courses, semester schedules, and classroom batches</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-secondary" onClick={() => setIsCourseModalOpen(true)}>
            <Plus size={18} /> New Course
          </button>
          <button className="btn btn-primary" onClick={() => setIsSectionModalOpen(true)}>
            <Plus size={18} /> New Section
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.5rem' }}>
        {/* Courses Table */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Layers size={20} color="#4f46e5" />
              <span>Degree Courses ({courses.length})</span>
            </h2>
          </div>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Course Name</th>
                  <th>Duration</th>
                </tr>
              </thead>
              <tbody>
                {courses.map((c) => (
                  <tr key={c.id || c._id}>
                    <td style={{ fontWeight: 600 }}>{c.name}</td>
                    <td>{c.duration_years} Years ({c.duration_years * 2} Semesters)</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Sections Table */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Grid size={20} color="#0284c7" />
              <span>Sections & Batches ({sections.length})</span>
            </h2>
          </div>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Section</th>
                  <th>Semester</th>
                  <th>Associated Course</th>
                </tr>
              </thead>
              <tbody>
                {sections.map((s) => (
                  <tr key={s.id || s._id}>
                    <td style={{ fontWeight: 600 }}>{s.name}</td>
                    <td>Semester {s.semester}</td>
                    <td>{s.course_name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add Course Modal */}
      <Modal
        isOpen={isCourseModalOpen}
        onClose={() => setIsCourseModalOpen(false)}
        title="Add Degree Program"
        footer={(
          <>
            <button className="btn btn-secondary" onClick={() => setIsCourseModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleCreateCourse}>Save Course</button>
          </>
        )}
      >
        <form onSubmit={handleCreateCourse}>
          <FormField
            label="Course / Degree Name"
            placeholder="e.g. Master of Business Administration (MBA)"
            value={courseForm.name}
            onChange={(e) => setCourseForm({ ...courseForm, name: e.target.value })}
            required
          />
          <FormField
            label="Duration (in Years)"
            type="number"
            min="1"
            max="6"
            value={courseForm.duration_years}
            onChange={(e) => setCourseForm({ ...courseForm, duration_years: e.target.value })}
            required
          />
        </form>
      </Modal>

      {/* Add Section Modal */}
      <Modal
        isOpen={isSectionModalOpen}
        onClose={() => setIsSectionModalOpen(false)}
        title="Add Class Section"
        footer={(
          <>
            <button className="btn btn-secondary" onClick={() => setIsSectionModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleCreateSection}>Save Section</button>
          </>
        )}
      >
        <form onSubmit={handleCreateSection}>
          <FormField
            label="Belongs to Course"
            type="select"
            value={sectionForm.course_id}
            onChange={(e) => setSectionForm({ ...sectionForm, course_id: e.target.value })}
            placeholder="Select Course"
            required
            options={courses.map((c) => ({ value: c.id || c._id, label: c.name }))}
          />
          <FormField
            label="Semester Number"
            type="number"
            min="1"
            max="12"
            value={sectionForm.semester}
            onChange={(e) => setSectionForm({ ...sectionForm, semester: e.target.value })}
            required
          />
          <FormField
            label="Section Name"
            placeholder="e.g. Section A"
            value={sectionForm.name}
            onChange={(e) => setSectionForm({ ...sectionForm, name: e.target.value })}
            required
          />
        </form>
      </Modal>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}

