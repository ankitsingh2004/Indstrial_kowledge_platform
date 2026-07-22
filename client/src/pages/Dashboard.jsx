import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { dashboard } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import Layout from '../components/Layout';
import {
  FileText, Bot, Cpu, Search, Upload, TrendingUp,
  Clock, CheckCircle, AlertCircle, Loader, BarChart2
} from 'lucide-react';
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const COLORS = ['#3b82f6', '#06b6d4', '#10b981', '#f59e0b', '#8b5cf6'];

function StatCard({ icon: Icon, label, value, color, sub }) {
  return (
    <div className="card" style={{ padding: '20px 24px' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>{label}</div>
          <div style={{ fontSize: 32, fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-1px' }}>{value ?? '—'}</div>
          {sub && <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{sub}</div>}
        </div>
        <div style={{ width: 44, height: 44, borderRadius: 12, background: `${color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', border: `1px solid ${color}30` }}>
          <Icon size={20} color={color} />
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const map = {
    ready: { cls: 'badge-green', label: 'Ready', dot: 'green' },
    processing: { cls: 'badge-blue', label: 'Processing', dot: 'blue' },
    failed: { cls: 'badge-red', label: 'Failed', dot: 'red' },
  };
  const s = map[status] || map.processing;
  return (
    <span className={`badge ${s.cls}`}>
      <span className={`status-dot ${s.dot}`} />
      {s.label}
    </span>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    dashboard.get().then(r => setData(r.data)).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <Layout>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 400, gap: 12, color: 'var(--text-muted)' }}>
        <Loader size={20} className="animate-spin" /> Loading dashboard...
      </div>
    </Layout>
  );

  const stats = data?.stats || {};

  return (
    <Layout>
      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ fontSize: 12, color: 'var(--accent-blue)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>
          ⚡ Industrial Knowledge Intelligence
        </div>
        <h1 style={{ fontSize: 28, fontWeight: 800, margin: 0, letterSpacing: '-0.5px' }}>
          Welcome back, <span style={{ color: 'var(--accent-blue)' }}>{user?.full_name?.split(' ')[0] || user?.username}</span>
        </h1>
        <p style={{ color: 'var(--text-muted)', marginTop: 6, fontSize: 14 }}>
          Your AI-powered industrial knowledge platform — {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
        </p>
      </div>

      {/* Stats Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 28 }}>
        <StatCard icon={FileText} label="Total Documents" value={stats.total_documents ?? 0} color="#3b82f6" sub={`${stats.ready_documents ?? 0} ready`} />
        <StatCard icon={FileText} label="Manuals" value={stats.uploaded_manuals ?? 0} color="#06b6d4" />
        <StatCard icon={FileText} label="SOPs" value={stats.sop_documents ?? 0} color="#10b981" />
        <StatCard icon={Cpu} label="Equipment" value={stats.equipment_count ?? 0} color="#8b5cf6" />
        <StatCard icon={Bot} label="AI Queries" value={stats.ai_queries ?? 0} color="#f59e0b" sub="Total interactions" />
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20, marginBottom: 28 }}>
        {/* Activity Chart */}
        <div className="card" style={{ padding: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>AI Query Activity</h3>
              <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>Queries & documents over time</p>
            </div>
            <span className="badge badge-green">Live</span>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={data?.monthly_data || []}>
              <defs>
                <linearGradient id="gQ" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gD" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 12 }} />
              <Area type="monotone" dataKey="queries" stroke="#3b82f6" fill="url(#gQ)" strokeWidth={2} name="Queries" />
              <Area type="monotone" dataKey="docs" stroke="#06b6d4" fill="url(#gD)" strokeWidth={2} name="Documents" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Doc Types Pie */}
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ margin: '0 0 20px', fontSize: 15, fontWeight: 700 }}>Document Types</h3>
          <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Pie data={data?.doc_types || []} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={60} paddingAngle={3}>
                {(data?.doc_types || []).map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: 8 }}>
            {(data?.doc_types || []).map((d, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--text-muted)' }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: COLORS[i % COLORS.length], display: 'inline-block' }} />
                {d.name} ({d.value})
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* Recent Documents */}
        <div className="card" style={{ padding: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Recent Uploads</h3>
            <button className="btn-secondary" style={{ padding: '6px 12px', fontSize: 12 }} onClick={() => navigate('/documents')}>View all</button>
          </div>
          {data?.recent_documents?.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {data.recent_documents.map(doc => (
                <div key={doc.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: 'var(--bg-secondary)', borderRadius: 8, cursor: 'pointer' }}
                  onClick={() => navigate('/documents')}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <FileText size={14} color="var(--accent-blue)" />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{doc.filename.length > 28 ? doc.filename.slice(0, 28) + '…' : doc.filename}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{new Date(doc.upload_date).toLocaleDateString()}</div>
                    </div>
                  </div>
                  <StatusBadge status={doc.status} />
                </div>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '32px 0', color: 'var(--text-muted)' }}>
              <Upload size={32} style={{ margin: '0 auto 12px', display: 'block', opacity: 0.3 }} />
              <p style={{ margin: 0, fontSize: 13 }}>No documents yet</p>
              <button className="btn-primary" style={{ marginTop: 12 }} onClick={() => navigate('/upload')}>Upload Now</button>
            </div>
          )}
        </div>

        {/* Recent Queries */}
        <div className="card" style={{ padding: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Recent Queries</h3>
            <button className="btn-secondary" style={{ padding: '6px 12px', fontSize: 12 }} onClick={() => navigate('/chat')}>Open Chat</button>
          </div>
          {data?.recent_queries?.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {data.recent_queries.map((q, i) => (
                <div key={i} style={{ padding: '10px 12px', background: 'var(--bg-secondary)', borderRadius: 8 }}>
                  <div style={{ fontSize: 13, color: 'var(--text-primary)', marginBottom: 4 }}>
                    <Bot size={12} style={{ marginRight: 6, color: 'var(--accent-cyan)' }} />
                    {q.question}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 11, color: 'var(--text-muted)' }}>
                    <span>{new Date(q.created_at).toLocaleDateString()}</span>
                    {q.confidence != null && (
                      <span style={{ color: 'var(--accent-green)' }}>
                        ✓ {q.confidence.toFixed(0)}% confidence
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '32px 0', color: 'var(--text-muted)' }}>
              <Bot size={32} style={{ margin: '0 auto 12px', display: 'block', opacity: 0.3 }} />
              <p style={{ margin: 0, fontSize: 13 }}>No queries yet</p>
              <button className="btn-primary" style={{ marginTop: 12 }} onClick={() => navigate('/chat')}>Start Chatting</button>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
