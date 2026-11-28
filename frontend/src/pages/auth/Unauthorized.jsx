import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import '../../styles/auth.css';

export default function Unauthorized() {
  const { user } = useAuth();

  const getHomePath = () => {
    if (user?.role === 'admin') return '/admin';
    if (user?.role === 'teacher') return '/teacher';
    if (user?.role === 'student') return '/student';
    return '/login';
  };

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
        <div style={{
          width: '72px',
          height: '72px',
          borderRadius: '50%',
          background: '#fef2f2',
          color: '#ef4444',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 1.5rem'
        }}>
          <ShieldAlert size={38} />
        </div>

        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.5rem' }}>
          403 - Access Denied
        </h1>
        <p style={{ color: '#64748b', fontSize: '0.95rem', marginBottom: '1.75rem' }}>
          You do not have permission to access this page with your current role ({user?.role || 'Guest'}).
        </p>

        <Link to={getHomePath()} className="btn btn-primary" style={{ display: 'inline-flex', gap: '0.5rem' }}>
          <ArrowLeft size={18} />
          <span>Return to Your Dashboard</span>
        </Link>
      </div>
    </div>
  );
}

