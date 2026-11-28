import React, { useState } from 'react';
import { adminApi } from '../../api/adminApi';
import Toast from '../../components/Toast';
import { UploadCloud, Download, CheckCircle2, AlertTriangle, FileText } from 'lucide-react';

export default function AdminStudentImport() {
  const [file, setFile] = useState(null);
  const [csvContent, setCsvContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [toast, setToast] = useState(null);

  const sampleCsv = `roll_no,name,email,username,course_name,section_name,semester,phone,guardian_email
BCA-2024-020,Manish Sharma,manish@college.edu,bca020,Bachelor of Computer Applications (BCA),Section A,5,9876500001,guardian.manish@gmail.com
BCA-2024-021,Kavita Singhania,kavita@college.edu,bca021,Bachelor of Computer Applications (BCA),Section A,5,9876500002,guardian.kavita@gmail.com`;

  const downloadSampleTemplate = () => {
    const blob = new Blob([sampleCsv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'students_import_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected) {
      setFile(selected);
      const reader = new FileReader();
      reader.onload = (event) => {
        setCsvContent(event.target.result);
      };
      reader.readAsText(selected);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file && !csvContent) {
      setToast({ message: 'Please select a CSV file or paste CSV text', type: 'error' });
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const formData = new FormData();
      if (file) {
        formData.append('file', file);
      } else {
        formData.append('csv_content', csvContent);
      }

      const res = await adminApi.importStudentsCsv(formData);
      if (res.success) {
        setResult(res.data);
        setToast({ message: res.message, type: 'success' });
      }
    } catch (err) {
      setToast({ message: err.response?.data?.error || 'Import failed', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Bulk Student Enrollment</h1>
          <p className="page-subtitle">Upload a CSV file to register multiple students and generate credentials at once</p>
        </div>
        <button className="btn btn-secondary" onClick={downloadSampleTemplate}>
          <Download size={18} /> Download Sample CSV
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.5rem' }}>
        {/* Upload Form */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <UploadCloud size={20} color="#4f46e5" />
              <span>Select CSV File</span>
            </h2>
          </div>

          <form onSubmit={handleUpload}>
            <div className="import-dropzone" onClick={() => document.getElementById('csvFileInput').click()}>
              <UploadCloud size={44} style={{ color: '#4f46e5', margin: '0 auto 0.75rem' }} />
              <div style={{ fontWeight: 600, color: '#0f172a', marginBottom: '0.25rem' }}>
                {file ? file.name : 'Click to select CSV file from your computer'}
              </div>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                Accepts standard UTF-8 CSV formatted spreadsheets
              </p>
              <input
                id="csvFileInput"
                type="file"
                accept=".csv"
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />
            </div>

            <div style={{ marginTop: '1.25rem' }}>
              <label className="form-label">Or Paste CSV Text Directly:</label>
              <textarea
                className="form-control"
                rows={6}
                placeholder="Paste CSV rows here..."
                value={csvContent}
                onChange={(e) => setCsvContent(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '1.25rem' }}
              disabled={loading || (!file && !csvContent.trim())}
            >
              {loading ? 'Processing Import...' : 'Execute Student Import'}
            </button>
          </form>
        </div>

        {/* Instructions & Template Info */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <FileText size={20} color="#0284c7" />
              <span>Required CSV Header Columns</span>
            </h2>
          </div>

          <div style={{ fontSize: '0.88rem', color: '#334155', lineHeight: 1.6 }}>
            <p style={{ marginBottom: '0.75rem' }}>The first line of your CSV must match these exact field headers:</p>
            <ul style={{ paddingLeft: '1.25rem', marginBottom: '1.25rem' }}>
              <li><code>roll_no</code> (e.g. BCA-2024-020) - <strong>Unique</strong></li>
              <li><code>name</code> (Student full name)</li>
              <li><code>email</code> (Student official email) - <strong>Unique</strong></li>
              <li><code>username</code> (Defaults to roll number if empty)</li>
              <li><code>course_name</code> (Must match an existing course, e.g. "Bachelor of Computer Applications (BCA)")</li>
              <li><code>section_name</code> (e.g. "Section A")</li>
              <li><code>semester</code> (Semester number e.g. 5)</li>
              <li><code>phone</code> (Contact phone)</li>
              <li><code>guardian_email</code> (Parent/guardian email)</li>
            </ul>

            <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
              <div style={{ fontWeight: 600, color: '#0f172a', marginBottom: '0.25rem' }}>Automated Student Password</div>
              <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)' }}>
                Each newly imported student will have default login credentials: <code>&lt;roll_no&gt;@123</code> with a prompt to set their password on first login.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Import Result Summary */}
      {result && (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <div className="card-header">
            <h2 className="card-title">Import Execution Results</h2>
          </div>
          <div style={{ display: 'flex', gap: '2rem', marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#065f46', fontWeight: 600 }}>
              <CheckCircle2 size={20} />
              <span>Successfully Enrolled: {result.imported} students</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: result.skipped_count > 0 ? '#991b1b' : 'var(--text-muted)', fontWeight: 600 }}>
              <AlertTriangle size={20} />
              <span>Skipped / Errors: {result.skipped_count} rows</span>
            </div>
          </div>

          {result.skipped && result.skipped.length > 0 && (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Row #</th>
                    <th>Roll Number</th>
                    <th>Failure Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {result.skipped.map((skip, idx) => (
                    <tr key={idx}>
                      <td>{skip.row}</td>
                      <td>{skip.roll_no || 'N/A'}</td>
                      <td style={{ color: 'var(--danger)' }}>{skip.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}

