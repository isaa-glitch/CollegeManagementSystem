import React, { useState, useEffect } from 'react';
import { studentApi } from '../../api/studentApi';
import Loader from '../../components/Loader';
import { Bell } from 'lucide-react';
import { formatDateTime } from '../../utils/format';

export default function StudentNotices() {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadNotices();
  }, []);

  const loadNotices = async () => {
    try {
      const res = await studentApi.getNotices();
      if (res.success) setNotices(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Loader message="Loading campus announcements..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Campus & Classroom Bulletins</h1>
          <p className="page-subtitle">Official announcements from the administration and your course faculty</p>
        </div>
      </div>

      <div style={{ maxWidth: '900px' }}>
        {notices.length > 0 ? (
          notices.map((n) => (
            <div key={n.id || n._id} className="notice-card">
              <div className="notice-header">
                <div>
                  <h3 className="notice-title">{n.title}</h3>
                  <div className="notice-meta">
                    Target: <strong style={{ textTransform: 'capitalize' }}>{n.audience}</strong>
                    {n.section_name && ` (${n.section_name})`} &bull; Posted by {n.author_name} ({n.author_role}) &bull; {formatDateTime(n.created_at)}
                  </div>
                </div>
              </div>
              <p className="notice-body">{n.body}</p>
            </div>
          ))
        ) : (
          <div className="card empty-state">
            <Bell size={36} />
            <h3>No notices available for you right now</h3>
            <p>Important dates and bulletins will appear here once posted.</p>
          </div>
        )}
      </div>
    </div>
  );
}

