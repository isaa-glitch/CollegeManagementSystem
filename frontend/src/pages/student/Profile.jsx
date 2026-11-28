import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { studentApi } from '../../api/studentApi';
import FormField from '../../components/FormField';
import Toast from '../../components/Toast';
import Loader from '../../components/Loader';
import { User, KeyRound, Save, Download } from 'lucide-react';

export default function StudentProfile() {
  const [profile, setProfile] = useState(null);
  const [phone, setPhone] = useState('');
  const [guardianEmail, setGuardianEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const res = await studentApi.getProfile();
      if (res.success) {
        setProfile(res.data);
        setPhone(res.data.phone || '');
        setGuardianEmail(res.data.guardian_email || '');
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
      const res = await studentApi.updateProfile({ phone, guardian_email: guardianEmail });
      if (res.success) {
        setToast({ message: 'Contact info updated successfully!', type: 'success' });
        loadProfile();
      }
    } catch (err) {
      setToast({ message: err.response?.data?.error || 'Update failed', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadTranscript = () => {
    window.open(studentApi.getDownloadReportUrl(), '_blank');
  };

  if (loading) return <Loader message="Loading student identity profile..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Student Profile</h1>
          <p className="page-subtitle">Official enrollment records, academic section, and guardian contact details</p>
        </div>
        <button className="btn btn-secondary" onClick={handleDownloadTranscript}>
          <Download size={18} /> Download Attendance Transcript
        </button>
      </div>

      <div style={{ maxWidth: '640px' }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <User size={20} color="#10b981" />
              <span>Academic Enrollment Identity</span>
            </h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem', marginBottom: '1.5rem' }}>
            <div>
              <div className="stat-label">Roll Number</div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>{profile?.roll_no}</div>
            </div>
            <div>
              <div className="stat-label">Full Name</div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>{profile?.name}</div>
            </div>
            <div>
              <div className="stat-label">Degree Program</div>
              <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#334155' }}>{profile?.course_name}</div>
            </div>
            <div>
              <div className="stat-label">Section & Semester</div>
              <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#334155' }}>
                {profile?.section_name} (Semester {profile?.semester})
              </div>
            </div>
            <div>
              <div className="stat-label">Official Email</div>
              <div style={{ fontSize: '0.9rem', color: '#334155' }}>{profile?.email}</div>
            </div>
            <div>
              <div className="stat-label">Account Username</div>
              <div style={{ fontSize: '0.9rem', color: '#334155' }}>{profile?.username}</div>
            </div>
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '1.5rem 0' }} />

          <form onSubmit={handleUpdate}>
            <FormField
              label="Student Contact Phone"
              placeholder="+91 ..."
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />

            <FormField
              label="Guardian / Parent Email Address"
              type="email"
              placeholder="parent@example.com"
              value={guardianEmail}
              onChange={(e) => setGuardianEmail(e.target.value)}
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem' }}>
              <Link to="/change-password" className="btn btn-secondary">
                <KeyRound size={16} /> Change Password
              </Link>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Save size={16} /> {saving ? 'Saving...' : 'Update Contact Info'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}

