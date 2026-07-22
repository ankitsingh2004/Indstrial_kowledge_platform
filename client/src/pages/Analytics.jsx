import { useState, useEffect } from 'react';
import { analytics } from '../services/api';
import Layout from '../components/Layout';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { TrendingUp, Zap, Clock, FileText, CheckCircle, Loader } from 'lucide-react';

function StatCard({ icon: Icon, label, value, unit, color, bg }) {
  return (
    <div className="card" style={{ padding: 24 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>{label}</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-1px' }}>
            {value ?? '—'}<span style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-muted)', marginLeft: 4 }}>{unit}</span>
          </div>
        </div>
        <div style={{ width: 44, height: 44, borderRadius: 12, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', border: `1px solid ${color}30` }}>
          <Icon size={20} color={color} />
        </div>
      </div>
    </div>
  );
}

const TERM_COLORS = ['#3b82f6', '#06b6d4', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#3b82f6', '#06b6d4', '#10b981', '#f59e0b'];

export default function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analytics.get().then(r => setData(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <Layout>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 400, gap: 12, color: 'var(--text-muted)' }}>
        <Loader size={20} className="animate-spin" /> Loading analytics...
      </div>
    </Layout>
  );

  return (
    <Layout>
      <div style={{ marginBottom: 28 }}>
        <div style={{ fontSize: 12, color: 'var(--accent-blue)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>📊 Platform Analytics</div>
        <h1 style={{ fontSize: 26, fontWeight: 800, margin: 0 }}>Analytics Dashboard</h1>
        <p style={{ color: 'var(--text-muted)', marginTop: 4, fontSize: 14 }}>Platform usage metrics and AI performance insights</p>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 28 }}>
        <StatCard icon={Zap} label="Total AI Queries" value={data?.total_queries ?? 0} color="#3b82f6" bg="rgba(59,130,246,0.1)" />
        <StatCard icon={Clock} label="Avg Response Time" value={data?.avg_response_time_ms ?? '—'} unit="ms" color="#06b6d4" bg="rgba(6,182,212,0.1)" />
        <StatCard icon={CheckCircle} label="Avg Confidence" value={data?.avg_confidence_score?.toFixed(1) ?? '—'} unit="%" color="#10b981" bg="rgba(16,185,129,0.1)" />
        <StatCard icon={FileText} label="Ready Documents" value={data?.ready_documents ?? 0} color="#f59e0b" bg="rgba(245,158,11,0.1)" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        {/* Top search terms */}
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ margin: '0 0 20px', fontSize: 15, fontWeight: 700 }}>Top Search Terms</h3>
          {data?.top_search_terms?.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={data.top_search_terms} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" horizontal={false} />
                <XAxis type="number" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis dataKey="term" type="category" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} width={80} />
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                  {data.top_search_terms.map((_, i) => <Cell key={i} fill={TERM_COLORS[i % TERM_COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: 13 }}>No queries yet</div>
          )}
        </div>

        {/* Recent Queries */}
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700 }}>Recent AI Queries</h3>
          {data?.recent_queries?.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {data.recent_queries.map((q, i) => (
                <div key={i} style={{ padding: '10px 12px', background: 'var(--bg-secondary)', borderRadius: 8 }}>
                  <div style={{ fontSize: 12, color: 'var(--text-primary)', marginBottom: 4, fontWeight: 500 }}>{q.question}</div>
                  <div style={{ display: 'flex', gap: 10, fontSize: 11, color: 'var(--text-muted)' }}>
                    {q.confidence != null && <span style={{ color: 'var(--accent-green)' }}>{q.confidence.toFixed(0)}% confidence</span>}
                    {q.time_ms != null && <span>{q.time_ms}ms</span>}
                    <span>{new Date(q.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: 13 }}>No queries yet — start chatting!</div>
          )}
        </div>
      </div>
    </Layout>
  );
}
