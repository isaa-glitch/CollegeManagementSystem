import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { teacherApi } from '../../api/teacherApi';
import FormField from '../../components/FormField';
import Toast from '../../components/Toast';
import Loader from '../../components/Loader';
import { User, KeyRound, Save } from 'lucide-react';

export default function TeacherProfile() {
  const [profile, setProfile] = useState(null);
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const res = await teacherApi.getProfile();
      if (res.success) {
        setProfile(res.data);
        setPhone(res.data.phone || '');
      }
    } catch {
      setToast({ message: 'Failed to load profile', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await teacherApi.updateProfile({ phone });
      if (res.success) {
        setToast({ message: 'Contact details updated successfully!', type: 'success' });
        loadProfile();
      }
    } catch (err) {
      setToast({ message: err.response?.data?.error || 'Update failed', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader message="Loading faculty profile..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Faculty Profile & Settings</h1>
          <p className="page-subtitle">View official appointment details and update your contact phone</p>
        </div>
      </div>

      <div style={{ maxWidth: '640px' }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <User size={20} color="#0284c7" />
              <span>Official Instructor Information</span>
            </h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem', marginBottom: '1.5rem' }}>
            <div>
              <div className="stat-label">Employee Code</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>{profile?.employee_code}</div>
            </div>
            <div>
              <div className="stat-label">Full Name</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>{profile?.name}</div>
            </div>
            <div>
              <div className="stat-label">Department</div>
              <div style={{ fontSize: '1rem', fontWeight: 600, color: '#334155' }}>{profile?.department}</div>
            </div>
            <div>
              <div className="stat-label">Official Email</div>
              <div style={{ fontSize: '1rem', fontWeight: 600, color: '#334155' }}>{profile?.email}</div>
            </div>
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '1.5rem 0' }} />

          <form onSubmit={handleUpdate}>
            <FormField
              label="Contact Phone Number"
              placeholder="+91 ..."
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem' }}>
              <Link to="/change-password" className="btn btn-secondary">
                <KeyRound size={16} /> Change Portal Password
              </Link>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Save size={16} /> {saving ? 'Saving...' : 'Update Phone'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}

