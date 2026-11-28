import React, { useState, useEffect } from 'react';
import { adminApi } from '../../api/adminApi';
import FormField from '../../components/FormField';
import Toast from '../../components/Toast';
import Loader from '../../components/Loader';
import { Settings, Save, ShieldAlert, Clock } from 'lucide-react';

export default function AdminSettings() {
  const [settings, setSettings] = useState({
    min_attendance_percent: 75,
    teacher_edit_window_hours: 24,
    academic_year: '2026-2027'
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const res = await adminApi.getSettings();
      if (res.success) setSettings(res.data);
    } catch {
      setToast({ message: 'Failed to load settings', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await adminApi.updateSettings(settings);
      if (res.success) {
        setToast({ message: 'Settings saved successfully', type: 'success' });
      }
    } catch (err) {
      setToast({ message: err.response?.data?.error || 'Failed to save settings', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader message="Loading portal configuration..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Institution Attendance Rules & Policies</h1>
          <p className="page-subtitle">Configure compliance thresholds, faculty grace windows, and academic session years</p>
        </div>
      </div>

      <div style={{ maxWidth: '720px' }}>
        <form onSubmit={handleSave}>
          <div className="card">
            <div className="card-header">
              <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ShieldAlert size={20} color="#ef4444" />
                <span>Attendance Threshold Policy</span>
              </h2>
            </div>

            <FormField
              label="Minimum Attendance Percentage Threshold (%)"
              type="number"
              min="1"
              max="100"
              step="0.5"
              value={settings.min_attendance_percent}
              onChange={(e) => setSettings({ ...settings, min_attendance_percent: e.target.value })}
              required
            />
            <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginTop: '-0.75rem', marginBottom: '1.25rem' }}>
              Students below this percentage will be flagged as defaulters and receive automated shortfall alerts on their dashboard.
            </p>

            <FormField
              label="Faculty Edit Window (Hours)"
              type="number"
              min="1"
              max="168"
              value={settings.teacher_edit_window_hours}
              onChange={(e) => setSettings({ ...settings, teacher_edit_window_hours: e.target.value })}
              required
            />
            <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginTop: '-0.75rem', marginBottom: '1.25rem' }}>
              Number of hours teachers have to modify an attendance record after creating it. Once this window expires, only administrators can apply corrections.
            </p>

            <FormField
              label="Active Academic Session Year"
              placeholder="e.g. 2026-2027"
              value={settings.academic_year}
              onChange={(e) => setSettings({ ...settings, academic_year: e.target.value })}
              required
            />

            <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Save size={18} /> {saving ? 'Saving...' : 'Save Configuration'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}

