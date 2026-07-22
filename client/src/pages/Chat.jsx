import { useState, useRef, useEffect } from 'react';
import { chat, documents } from '../services/api';
import Layout from '../components/Layout';
import { Send, Bot, User, Loader, MessageSquare, ChevronDown, ChevronRight, FileText, Zap, RefreshCw, Star, Copy, CheckCheck } from 'lucide-react';
import toast from 'react-hot-toast';

const SUGGESTED = [
  'What is Pump P-101?',
  'Explain Lockout Tagout procedure.',
  'What is the maintenance interval?',
  'Show all safety precautions.',
  'Which document mentions vibration analysis?',
  'What causes bearing failure?',
  'Explain startup procedure.',
  'Summarize the uploaded manuals.',
];

function TypingIndicator() {
  return (
    <div style={{ display: 'flex', gap: 4, alignItems: 'center', padding: '12px 16px' }}>
      {[0, 1, 2].map(i => (
        <div key={i} style={{
          width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-blue)',
          animation: `typing 1.2s ease-in-out ${i * 0.2}s infinite`,
        }} />
      ))}
      <span style={{ marginLeft: 8, fontSize: 12, color: 'var(--text-muted)' }}>AI is thinking...</span>
    </div>
  );
}

function SourceCard({ source }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', cursor: 'pointer' }} onClick={() => setOpen(!open)}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <FileText size={12} color="var(--accent-blue)" />
          <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)' }}>{source.doc_name}</span>
          <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Page ~{source.page}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 10, color: 'var(--accent-green)', fontWeight: 600 }}>{source.relevance_score}% match</span>
          {open ? <ChevronDown size={12} color="var(--text-muted)" /> : <ChevronRight size={12} color="var(--text-muted)" />}
        </div>
      </div>
      {open && (
        <div style={{ padding: '0 12px 12px', borderTop: '1px solid var(--border)' }}>
          <p style={{ margin: '8px 0 0', fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.6, fontFamily: "'JetBrains Mono', monospace" }}>
            {source.excerpt}
          </p>
        </div>
      )}
    </div>
  );
}

function Message({ msg }) {
  const [copied, setCopied] = useState(false);
  const isAI = msg.role === 'assistant';

  const copyText = () => {
    navigator.clipboard.writeText(msg.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const renderContent = (text) => {
    const parts = text.split(/(\*\*.*?\*\*|`.*?`|\n)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
      if (part.startsWith('`') && part.endsWith('`')) return <code key={i} style={{ background: 'rgba(59,130,246,0.1)', color: 'var(--accent-cyan)', padding: '1px 5px', borderRadius: 4, fontFamily: 'JetBrains Mono, monospace', fontSize: '0.85em' }}>{part.slice(1, -1)}</code>;
      if (part === '\n') return <br key={i} />;
      return part;
    });
  };

  return (
    <div style={{ display: 'flex', gap: 12, padding: '16px 0', animation: 'slide-up 0.25s ease-out' }} className={`message-${msg.role}`}>
      {/* Avatar */}
      <div style={{ flexShrink: 0 }}>
        {isAI ? (
          <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg, #3b82f6, #06b6d4)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 12px rgba(59,130,246,0.3)' }}>
            <Bot size={18} color="white" />
          </div>
        ) : (
          <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg, #8b5cf6, #ec4899)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <User size={18} color="white" />
          </div>
        )}
      </div>

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{isAI ? 'IndustrialAI' : 'You'}</span>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            {new Date(msg.timestamp || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
          {msg.confidence && (
            <span style={{ fontSize: 10, color: 'var(--accent-green)', fontWeight: 600, background: 'rgba(16,185,129,0.1)', padding: '2px 8px', borderRadius: 20 }}>
              {msg.confidence.toFixed(0)}% confidence
            </span>
          )}
          {msg.response_time && (
            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{msg.response_time}ms</span>
          )}
        </div>

        <div style={{
          fontSize: 14, color: isAI ? 'var(--text-secondary)' : 'var(--text-primary)',
          lineHeight: 1.7, background: isAI ? 'var(--bg-card)' : 'rgba(59,130,246,0.06)',
          border: `1px solid ${isAI ? 'var(--border)' : 'rgba(59,130,246,0.2)'}`,
          borderRadius: 12, padding: '12px 16px', position: 'relative'
        }}>
          {renderContent(msg.content)}

          {isAI && (
            <button onClick={copyText} style={{ position: 'absolute', top: 8, right: 8, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4, borderRadius: 4, transition: 'color 0.2s' }}
              onMouseEnter={e => e.currentTarget.style.color = 'var(--accent-blue)'}
              onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}>
              {copied ? <CheckCheck size={14} color="var(--accent-green)" /> : <Copy size={14} />}
            </button>
          )}
        </div>

        {/* Sources */}
        {isAI && msg.sources?.length > 0 && (
          <div style={{ marginTop: 10 }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
              <FileText size={11} /> {msg.sources.length} Source{msg.sources.length > 1 ? 's' : ''} cited
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {msg.sources.map((s, i) => <SourceCard key={i} source={s} />)}
            </div>
          </div>
        )}

        {/* Follow-up suggestions */}
        {isAI && msg.follow_ups?.length > 0 && (
          <div style={{ marginTop: 12 }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, marginBottom: 6 }}>Suggested follow-ups:</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {msg.follow_ups.map((q, i) => (
                <button key={i} onClick={() => msg.onFollowUp?.(q)}
                  style={{ padding: '5px 12px', background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: 20, color: 'var(--accent-blue)', fontSize: 12, cursor: 'pointer', transition: 'all 0.15s', fontFamily: 'Inter, sans-serif' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(59,130,246,0.15)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'rgba(59,130,246,0.08)'}>
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Chat() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [docs, setDocs] = useState([]);
  const [selectedDocs, setSelectedDocs] = useState([]);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    documents.list().then(r => {
      const ready = r.data.filter(d => d.status === 'ready');
      setDocs(ready);
    }).catch(console.error);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (text = input) => {
    if (!text.trim() || loading) return;
    const question = text.trim();
    setInput('');

    const userMsg = { role: 'user', content: question, timestamp: new Date().toISOString() };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    try {
      const docIds = selectedDocs.length > 0 ? selectedDocs : null;
      const res = await chat.send(question, docIds);
      const data = res.data;

      const aiMsg = {
        role: 'assistant',
        content: data.answer,
        sources: data.sources,
        follow_ups: data.follow_up_questions,
        confidence: data.confidence_score,
        response_time: data.response_time_ms,
        timestamp: new Date().toISOString(),
        onFollowUp: (q) => sendMessage(q)
      };
      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      toast.error('Failed to get response');
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date().toISOString()
      }]);
    }
    setLoading(false);
  };

  const clearChat = () => setMessages([]);

  const toggleDoc = (id) => setSelectedDocs(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  return (
    <Layout>
      <div style={{ display: 'flex', gap: 20, height: 'calc(100vh - 100px)' }}>
        {/* Left panel */}
        <div style={{ width: 260, display: 'flex', flexDirection: 'column', gap: 16, flexShrink: 0 }}>
          {/* Document filter */}
          <div className="card" style={{ padding: 16, flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <h4 style={{ margin: '0 0 12px', fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)' }}>
              Filter by Document ({docs.length} ready)
            </h4>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 10 }}>
              {selectedDocs.length === 0 ? 'Searching all documents' : `${selectedDocs.length} selected`}
            </div>
            <div style={{ overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {docs.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontSize: 12, textAlign: 'center', padding: '20px 0' }}>
                  No documents ready.<br />Upload files first.
                </div>
              ) : (
                docs.map(doc => (
                  <div key={doc.id} onClick={() => toggleDoc(doc.id)}
                    style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 8, cursor: 'pointer',
                      background: selectedDocs.includes(doc.id) ? 'rgba(59,130,246,0.12)' : 'var(--bg-secondary)',
                      border: `1px solid ${selectedDocs.includes(doc.id) ? 'rgba(59,130,246,0.3)' : 'transparent'}`,
                      transition: 'all 0.15s'
                    }}>
                    <div style={{ width: 16, height: 16, borderRadius: 4, border: `2px solid ${selectedDocs.includes(doc.id) ? 'var(--accent-blue)' : 'var(--border)'}`, background: selectedDocs.includes(doc.id) ? 'var(--accent-blue)' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      {selectedDocs.includes(doc.id) && <CheckCheck size={10} color="white" />}
                    </div>
                    <div style={{ overflow: 'hidden' }}>
                      <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{doc.filename}</div>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{doc.doc_type}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Sample questions */}
          <div className="card" style={{ padding: 16 }}>
            <h4 style={{ margin: '0 0 10px', fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>Quick Questions</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              {SUGGESTED.slice(0, 5).map((q, i) => (
                <button key={i} onClick={() => sendMessage(q)}
                  style={{ padding: '7px 10px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-muted)', fontSize: 11, cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s', fontFamily: 'Inter, sans-serif', lineHeight: 1.4 }}
                  onMouseEnter={e => { e.currentTarget.style.color = 'var(--accent-blue)'; e.currentTarget.style.borderColor = 'rgba(59,130,246,0.3)'; }}
                  onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.borderColor = 'var(--border)'; }}>
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Chat area */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {/* Chat header */}
          <div className="card" style={{ padding: '14px 20px', marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-green)', boxShadow: '0 0 6px var(--accent-green)', animation: 'pulse-glow 2s infinite' }} />
              <span style={{ fontSize: 14, fontWeight: 700 }}>AI Assistant</span>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Powered by Gemini 2.0 Flash + RAG</span>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{messages.length} messages</span>
              {messages.length > 0 && (
                <button className="btn-secondary" style={{ padding: '5px 10px', fontSize: 11 }} onClick={clearChat}>
                  <RefreshCw size={12} /> Clear
                </button>
              )}
            </div>
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', paddingRight: 4 }}>
            {messages.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px 32px', color: 'var(--text-muted)' }}>
                <div style={{ width: 80, height: 80, borderRadius: 24, background: 'linear-gradient(135deg, rgba(59,130,246,0.15), rgba(6,182,212,0.15))', border: '1px solid rgba(59,130,246,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
                  <Bot size={36} color="var(--accent-blue)" />
                </div>
                <h3 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 8px' }}>Ask your industrial documents</h3>
                <p style={{ fontSize: 13, margin: '0 0 24px', maxWidth: 400, marginLeft: 'auto', marginRight: 'auto' }}>
                  Ask any question about your uploaded manuals, SOPs, and equipment documentation. AI will find and cite relevant information.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
                  {SUGGESTED.map((q, i) => (
                    <button key={i} onClick={() => sendMessage(q)}
                      style={{ padding: '8px 14px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 20, color: 'var(--text-secondary)', fontSize: 12, cursor: 'pointer', transition: 'all 0.15s', fontFamily: 'Inter, sans-serif' }}
                      onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent-blue)'; e.currentTarget.style.color = 'var(--accent-blue)'; }}
                      onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}>
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {messages.map((msg, i) => (
                  <Message key={i} msg={msg} />
                ))}
                {loading && (
                  <div style={{ display: 'flex', gap: 12, padding: '16px 0' }}>
                    <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg, #3b82f6, #06b6d4)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Bot size={18} color="white" />
                    </div>
                    <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                      <TypingIndicator />
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Input area */}
          <div className="card" style={{ marginTop: 16, padding: 16 }}>
            <div style={{ display: 'flex', gap: 10 }}>
              <textarea
                className="input"
                placeholder="Ask about your industrial documents... (Shift+Enter for new line)"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                rows={2}
                style={{ resize: 'none', flex: 1, fontFamily: 'Inter, sans-serif' }}
                disabled={loading}
              />
              <button className="btn-primary" onClick={() => sendMessage()} disabled={loading || !input.trim()}
                style={{ alignSelf: 'flex-end', padding: '10px 18px' }}>
                {loading ? <Loader size={16} className="animate-spin" /> : <Send size={16} />}
              </button>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                <Zap size={10} style={{ marginRight: 4 }} />
                Gemini 2.0 Flash · FAISS semantic search · RAG pipeline
              </span>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Enter to send · Shift+Enter for newline</span>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
