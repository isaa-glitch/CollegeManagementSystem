import React from 'react';
import { Link } from 'react-router-dom';

const features = [
  {
    icon: '📋',
    title: 'Smart Attendance',
    desc: 'Teachers mark attendance in seconds. Students and parents get instant email alerts for absences.',
  },
  {
    icon: '📊',
    title: 'Live Analytics',
    desc: 'Defaulter reports, section-wise charts, and downloadable transcripts — all in one dashboard.',
  },
  {
    icon: '🔔',
    title: 'Notice Board',
    desc: 'Broadcast notices to all, specific sections, or only faculty — with role-based visibility.',
  },
  {
    icon: '📝',
    title: 'Leave Management',
    desc: 'Students apply online. Admins approve or reject with a single click.',
  },
];

export default function LandingPage() {
  return (
    <div className="landing-root">
      {/* NAV */}
      <nav className="landing-nav">
        <span className="landing-logo">
          <span className="logo-dot" />
          EduTrack
        </span>
        <Link to="/login" className="btn-pill">Sign In →</Link>
      </nav>

      {/* HERO */}
      <section className="hero">
        <div className="hero-badge">🎓 Built for Modern Colleges</div>
        <h1 className="hero-title">
          Manage Attendance,<br />
          <span className="hero-accent">Effortlessly.</span>
        </h1>
        <p className="hero-sub">
          A clean, fast portal for admins, teachers, and students. No spreadsheets. No confusion.
        </p>
        <div className="hero-cta">
          <Link to="/login" className="cta-primary">Get Started</Link>
          <a href="#features" className="cta-ghost">See Features ↓</a>
        </div>

        {/* decorative blobs */}
        <div className="blob blob-1" />
        <div className="blob blob-2" />
      </section>

      {/* FEATURES */}
      <section className="features" id="features">
        <h2 className="section-title">Everything your college needs</h2>
        <div className="feature-grid">
          {features.map((f) => (
            <div className="feature-card" key={f.title}>
              <span className="feature-icon">{f.icon}</span>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ACCOUNTS PREVIEW */}
      <section className="roles-section">
        <h2 className="section-title">Three portals, one platform</h2>
        <div className="roles-grid">
          {[
            { role: 'Admin', color: '#7c3aed', emoji: '🛠️', desc: 'Manage users, courses, sections, reports & system settings.' },
            { role: 'Teacher', color: '#0d9488', emoji: '🧑‍🏫', desc: 'Mark & edit attendance, approve leaves, post notices.' },
            { role: 'Student', color: '#d97706', emoji: '🎒', desc: 'View attendance, apply for leave, read notices, download transcripts.' },
          ].map((r) => (
            <div className="role-card" key={r.role} style={{ borderTopColor: r.color }}>
              <span className="role-emoji">{r.emoji}</span>
              <h3 style={{ color: r.color }}>{r.role}</h3>
              <p>{r.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="landing-footer">
        <p>© {new Date().getFullYear()} EduTrack · College Management System</p>
        <Link to="/login">Login →</Link>
      </footer>
    </div>
  );
}
