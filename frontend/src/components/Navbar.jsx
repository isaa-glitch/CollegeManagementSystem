import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogOut, KeyRound, User as UserIcon } from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useAuth();

  const getRoleBadgeStyle = (role) => {
    switch (role) {
      case 'admin':
        return { background: '#f5f3ff', color: '#6d28d9', border: '1px solid #ddd6fe' };
      case 'teacher':
        return { background: '#f0fdf4', color: '#15803d', border: '1px solid #bbf7d0' };
      case 'student':
        return { background: '#f0f9ff', color: '#0369a1', border: '1px solid #bae6fd' };
      default:
        return { background: '#f1f5f9', color: '#475569' };
    }
  };

  return (
    <header style={{
      height: '64px',
      background: '#ffffff',
      borderBottom: '1px solid var(--border)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 2rem',
      position: 'sticky',
      top: 0,
      zIndex: 100
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <img src="/logo.svg" alt="College Logo" style={{ width: '36px', height: '36px' }} />
        <div>
          <span style={{ fontWeight: 800, fontSize: '1.1rem', color: '#0f172a', letterSpacing: '-0.02em' }}>
            IIIM CAMPUS
          </span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', lineHeight: 1 }}>
            Attendance & Academic Portal
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
        {user && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              background: '#eef2ff',
              color: '#4f46e5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: '0.9rem'
            }}>
              {user.name ? user.name[0].toUpperCase() : 'U'}
            </div>

            <div style={{ display: 'none', md: 'block' }}>
              <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#0f172a', lineHeight: 1.2 }}>
                {user.name || user.username}
              </div>
              <span
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  padding: '1px 6px',
                  borderRadius: '999px',
                  display: 'inline-block',
                  marginTop: '2px',
                  ...getRoleBadgeStyle(user.role)
                }}
              >
                {user.role}
              </span>
            </div>
          </div>
        )}

        <div style={{ height: '24px', width: '1px', background: 'var(--border)' }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Link
            to="/change-password"
            className="btn btn-secondary btn-sm"
            title="Change Password"
            style={{ padding: '0.4rem 0.65rem' }}
          >
            <KeyRound size={15} />
            <span style={{ display: 'inline' }}>Password</span>
          </Link>

          <button
            onClick={logout}
            className="btn btn-secondary btn-sm"
            title="Logout"
            style={{ padding: '0.4rem 0.65rem', color: 'var(--danger)' }}
          >
            <LogOut size={15} />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}

