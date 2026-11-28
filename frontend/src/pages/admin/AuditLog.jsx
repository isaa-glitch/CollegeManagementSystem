import React, { useState, useEffect } from 'react';
import { adminApi } from '../../api/adminApi';
import DataTable from '../../components/DataTable';
import Toast from '../../components/Toast';
import Loader from '../../components/Loader';
import { formatDateTime } from '../../utils/format';
import { ShieldCheck } from 'lucide-react';

export default function AdminAuditLog() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    loadAuditLogs();
  }, []);

  const loadAuditLogs = async () => {
    try {
      const res = await adminApi.getAuditLog({ limit: 100 });
      if (res.success) setLogs(res.data);
    } catch {
      setToast({ message: 'Failed to load audit logs', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      header: 'Timestamp',
      accessor: 'timestamp',
      width: '180px',
      render: (row) => formatDateTime(row.timestamp)
    },
    {
      header: 'Action Event',
      accessor: 'action',
      width: '180px',
      render: (row) => <span className="audit-badge">{row.action}</span>
    },
    {
      header: 'User',
      accessor: 'username',
      render: (row) => <strong>{row.username}</strong>
    },
    {
      header: 'Collection',
      accessor: 'collection',
      render: (row) => <code>{row.collection}</code>
    },
    {
      header: 'Changes / Audit Details',
      render: (row) => (
        <div style={{ fontSize: '0.8rem', maxWidth: '400px', overflowX: 'auto' }}>
          {row.old_value && (
            <div style={{ color: 'var(--danger)', marginBottom: '2px' }}>
              <strong>Before:</strong> {JSON.stringify(row.old_value)}
            </div>
          )}
          {row.new_value && (
            <div style={{ color: 'var(--success-text)' }}>
              <strong>After:</strong> {JSON.stringify(row.new_value)}
            </div>
          )}
          {!row.old_value && !row.new_value && (
            <span style={{ color: 'var(--text-muted)' }}>Doc ID: {row.doc_id || 'N/A'}</span>
          )}
        </div>
      )
    }
  ];

  if (loading) return <Loader message="Retrieving administrative audit trail..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Security & System Audit Log</h1>
          <p className="page-subtitle">Immutable chronological record of administrative actions, attendance modifications, and permission events</p>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={logs}
        searchPlaceholder="Filter audit records by action, user, or collection..."
        emptyMessage="No audit log entries recorded yet"
      />

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}

