import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { useNavigate } from 'react-router-dom';
import { documents } from '../services/api';
import Layout from '../components/Layout';
import { Upload, FileText, X, CheckCircle, AlertCircle, Loader, File } from 'lucide-react';
import toast from 'react-hot-toast';

const DOC_TYPES = ['Manual', 'SOP', 'Drawing', 'Report', 'Safety Guideline', 'Inspection Report', 'Other'];

function FileIcon({ ext }) {
  const colors = { pdf: '#ef4444', docx: '#3b82f6', doc: '#3b82f6', txt: '#64748b' };
  return (
    <div style={{ width: 40, height: 40, borderRadius: 8, background: `${colors[ext] || '#64748b'}20`, border: `1px solid ${colors[ext] || '#64748b'}40`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <File size={18} color={colors[ext] || '#64748b'} />
    </div>
  );
}

export default function UploadPage() {
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [docType, setDocType] = useState('Manual');
  const navigate = useNavigate();

  const onDrop = useCallback((accepted) => {
    const newFiles = accepted.map(f => ({
      file: f,
      id: Math.random().toString(36).slice(2),
      status: 'pending',
      progress: 0,
      ext: f.name.split('.').pop().toLowerCase()
    }));
    setFiles(prev => [...prev, ...newFiles]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'], 'text/plain': ['.txt'] },
    maxSize: 50 * 1024 * 1024
  });

  const removeFile = (id) => setFiles(f => f.filter(x => x.id !== id));

  const uploadAll = async () => {
    const pending = files.filter(f => f.status === 'pending');
    if (!pending.length) return;
    setUploading(true);

    for (const fileItem of pending) {
      setFiles(prev => prev.map(f => f.id === fileItem.id ? { ...f, status: 'uploading' } : f));
      try {
        const fd = new FormData();
        fd.append('file', fileItem.file);
        fd.append('doc_type', docType);
        await documents.upload(fd);
        setFiles(prev => prev.map(f => f.id === fileItem.id ? { ...f, status: 'done' } : f));
        toast.success(`${fileItem.file.name} uploaded!`);
      } catch (err) {
        setFiles(prev => prev.map(f => f.id === fileItem.id ? { ...f, status: 'error', error: err.response?.data?.detail || 'Upload failed' } : f));
        toast.error(`Failed: ${fileItem.file.name}`);
      }
    }
    setUploading(false);
  };

  const formatSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const pendingCount = files.filter(f => f.status === 'pending').length;
  const doneCount = files.filter(f => f.status === 'done').length;

  return (
    <Layout>
      <div style={{ maxWidth: 760, margin: '0 auto' }}>
        {/* Header */}
        <div style={{ marginBottom: 32 }}>
          <div style={{ fontSize: 12, color: 'var(--accent-blue)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>📂 Document Upload</div>
          <h1 style={{ fontSize: 26, fontWeight: 800, margin: 0 }}>Upload Industrial Documents</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: 6, fontSize: 14 }}>PDF, DOCX, and TXT files — up to 50MB each. Documents are auto-processed and indexed for AI search.</p>
        </div>

        {/* Doc Type */}
        <div className="card" style={{ padding: 20, marginBottom: 20 }}>
          <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 10 }}>Document Category</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {DOC_TYPES.map(type => (
              <button key={type} onClick={() => setDocType(type)}
                style={{
                  padding: '7px 16px', borderRadius: 20, border: `1px solid ${docType === type ? 'var(--accent-blue)' : 'var(--border)'}`,
                  background: docType === type ? 'rgba(59,130,246,0.15)' : 'transparent',
                  color: docType === type ? 'var(--accent-blue)' : 'var(--text-muted)',
                  fontWeight: 600, fontSize: 12, cursor: 'pointer', transition: 'all 0.15s', fontFamily: 'Inter, sans-serif'
                }}>
                {type}
              </button>
            ))}
          </div>
        </div>

        {/* Dropzone */}
        <div
          {...getRootProps()}
          style={{
            border: `2px dashed ${isDragActive ? 'var(--accent-blue)' : 'var(--border)'}`,
            borderRadius: 16, padding: '48px 32px', textAlign: 'center', cursor: 'pointer',
            background: isDragActive ? 'rgba(59,130,246,0.06)' : 'var(--bg-card)',
            transition: 'all 0.2s', marginBottom: 24,
            boxShadow: isDragActive ? 'var(--glow-blue)' : 'none'
          }}>
          <input {...getInputProps()} />
          <div style={{ width: 64, height: 64, borderRadius: 16, background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
            <Upload size={28} color="var(--accent-blue)" />
          </div>
          <h3 style={{ margin: '0 0 8px', fontSize: 17, fontWeight: 700 }}>
            {isDragActive ? 'Drop files here' : 'Drag & drop files here'}
          </h3>
          <p style={{ color: 'var(--text-muted)', margin: '0 0 16px', fontSize: 13 }}>or click to browse files</p>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
            {['PDF', 'DOCX', 'TXT'].map(ext => (
              <span key={ext} className="badge badge-blue">{ext}</span>
            ))}
          </div>
          <p style={{ color: 'var(--text-muted)', margin: '12px 0 0', fontSize: 12 }}>Maximum file size: 50MB</p>
        </div>

        {/* File List */}
        {files.length > 0 && (
          <div className="card" style={{ padding: 20, marginBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>
                Files ({files.length}) {doneCount > 0 && <span style={{ color: 'var(--accent-green)', fontSize: 12 }}>— {doneCount} uploaded</span>}
              </h3>
              {pendingCount > 0 && (
                <button className="btn-secondary" style={{ fontSize: 12, padding: '6px 12px' }} onClick={() => setFiles([])}>
                  <X size={13} /> Clear all
                </button>
              )}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {files.map(f => (
                <div key={f.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', background: 'var(--bg-secondary)', borderRadius: 10, border: '1px solid var(--border)' }}>
                  <FileIcon ext={f.ext} />
                  <div style={{ flex: 1, overflow: 'hidden' }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.file.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{formatSize(f.file.size)} · {f.ext.toUpperCase()}</div>
                  </div>
                  <div style={{ flexShrink: 0 }}>
                    {f.status === 'pending' && (
                      <button onClick={() => removeFile(f.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4 }}>
                        <X size={16} />
                      </button>
                    )}
                    {f.status === 'uploading' && <Loader size={18} color="var(--accent-blue)" className="animate-spin" />}
                    {f.status === 'done' && <CheckCircle size={18} color="var(--accent-green)" />}
                    {f.status === 'error' && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--accent-red)', fontSize: 12 }}>
                        <AlertCircle size={16} /> Error
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        {pendingCount > 0 && (
          <div style={{ display: 'flex', gap: 12 }}>
            <button className="btn-primary" onClick={uploadAll} disabled={uploading} style={{ flex: 1, justifyContent: 'center' }}>
              {uploading ? <><Loader size={16} className="animate-spin" /> Uploading...</> : <><Upload size={16} /> Upload {pendingCount} File{pendingCount > 1 ? 's' : ''}</>}
            </button>
          </div>
        )}

        {doneCount > 0 && pendingCount === 0 && (
          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ flex: 1, padding: '14px 20px', background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
              <CheckCircle size={18} color="var(--accent-green)" />
              <span style={{ fontSize: 13, color: 'var(--accent-green)', fontWeight: 600 }}>
                {doneCount} document{doneCount > 1 ? 's' : ''} uploaded! Processing in background — ready for AI search shortly.
              </span>
            </div>
            <button className="btn-primary" onClick={() => navigate('/documents')}>View Documents</button>
          </div>
        )}

        {/* Info */}
        <div className="card" style={{ padding: 20, marginTop: 24 }}>
          <h4 style={{ margin: '0 0 12px', fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)' }}>Processing Pipeline</h4>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {['Text Extraction', '→', 'Cleaning', '→', 'Chunking', '→', 'AI Embeddings', '→', 'FAISS Index', '→', 'Ready for AI Search'].map((step, i) => (
              <span key={i} style={{
                padding: step === '→' ? '0 4px' : '4px 12px',
                background: step === '→' ? 'transparent' : 'rgba(59,130,246,0.08)',
                border: step === '→' ? 'none' : '1px solid rgba(59,130,246,0.2)',
                borderRadius: 20, fontSize: 11, fontWeight: 500,
                color: step === '→' ? 'var(--text-muted)' : 'var(--accent-blue)'
              }}>
                {step}
              </span>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
