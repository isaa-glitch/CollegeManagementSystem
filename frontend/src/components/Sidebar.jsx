import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  Upload,
  BookOpen,
  Layers,
  UserCheck,
  Settings,
  ClipboardCheck,
  FileBarChart,
  Bell,
  ShieldCheck,
  Calendar,
  History,
  AlertTriangle,
  FileCheck,
  UserCircle
} from 'lucide-react';

export default function Sidebar() {
  const { role } = useAuth();

  const adminMenu = [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/teachers', label: 'Faculty / Teachers', icon: Users },
    { to: '/admin/students', label: 'Students Roster', icon: GraduationCap },
    { to: '/admin/students/import', label: 'Bulk CSV Import', icon: Upload },
    { to: '/admin/courses', label: 'Courses & Sections', icon: Layers },
    { to: '/admin/subjects', label: 'Subjects Catalog', icon: BookOpen },
    { to: '/admin/assignments', label: 'Teacher Assignments', icon: UserCheck },
    { to: '/admin/attendance-correction', label: 'Attendance Correction', icon: ClipboardCheck },
    { to: '/admin/reports', label: 'College Reports', icon: FileBarChart },
    { to: '/admin/notices', label: 'Notice Board', icon: Bell },
    { to: '/admin/settings', label: 'System Settings', icon: Settings },
    { to: '/admin/audit-log', label: 'Audit Log', icon: ShieldCheck }
  ];

  const teacherMenu = [
    { to: '/teacher', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/teacher/mark-attendance', label: 'Mark Attendance', icon: ClipboardCheck },
    { to: '/teacher/history', label: 'Lectures History', icon: History },
    { to: '/teacher/class-report', label: 'Class Report', icon: FileBarChart },
    { to: '/teacher/defaulters', label: 'Defaulters List', icon: AlertTriangle },
    { to: '/teacher/leaves', label: 'Leave Requests', icon: FileCheck },
    { to: '/teacher/notices', label: 'Class Notices', icon: Bell },
    { to: '/teacher/profile', label: 'My Profile', icon: UserCircle }
  ];

  const studentMenu = [
    { to: '/student', label: 'My Dashboard', icon: LayoutDashboard, end: true },
    { to: '/student/subjects', label: 'Subject Attendance', icon: BookOpen },
    { to: '/student/calendar', label: 'Monthly Calendar', icon: Calendar },
    { to: '/student/leave-apply', label: 'Apply For Leave', icon: FileCheck },
    { to: '/student/leave-status', label: 'Leave Status', icon: History },
    { to: '/student/notices', label: 'College Notices', icon: Bell },
    { to: '/student/profile', label: 'My Profile', icon: UserCircle }
  ];

  const menu = role === 'admin' ? adminMenu : role === 'teacher' ? teacherMenu : studentMenu;

  return (
    <aside style={{
      width: '260px',
      background: '#ffffff',
      borderRight: '1px solid var(--border)',
      display: 'flex',
      flexDirection: 'column',
      flexShrink: 0
    }}>
      <div style={{ padding: '1.25rem 1rem', flex: 1, overflowY: 'auto' }}>
        <div style={{
          fontSize: '0.725rem',
          textTransform: 'uppercase',
          fontWeight: 700,
          color: 'var(--text-muted)',
          letterSpacing: '0.08em',
          padding: '0 0.75rem 0.65rem'
        }}>
          {role?.toUpperCase()} PORTAL
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          {menu.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                style={({ isActive }) => ({
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.625rem 0.85rem',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.885rem',
                  fontWeight: isActive ? 600 : 500,
                  color: isActive ? 'var(--primary)' : '#475569',
                  background: isActive ? 'var(--primary-light)' : 'transparent',
                  textDecoration: 'none',
                  transition: 'background 0.15s, color 0.15s'
                })}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}

