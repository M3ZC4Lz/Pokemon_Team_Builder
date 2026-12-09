import { useState } from 'react';
import { AI } from '../lib/api';

export default function AiAdvisor() {
  const [query, setQuery] = useState('');
  const [lang, setLang] = useState('en');
  const [msgs, setMsgs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    if (!query.trim()) return;
    const q = query;
    setQuery('');
    setMsgs((m) => [...m, { role: 'user', text: q }]);
    setLoading(true);
    setError(null);
    try {
      const res = await AI.ask({ query: q, lang });
      setMsgs((m) => [...m, { role: 'ai', data: res }]);
    } catch (e: any) {
      const msg = e?.message ?? String(e);
      setError(msg);
      setMsgs((m) => [...m, { role: 'ai', text: 'Error: ' + msg }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="pixel-panel">
        <h2 className="pixel-heading mb-3">AI Advisor</h2>
        {error && <div className="bg-red-50 border-2 border-red-400 text-red-700 text-sm rounded p-2 mb-3">{error}</div>}
        <div className="flex gap-3 mb-3 flex-wrap">
          <select value={lang} onChange={(e) => setLang(e.target.value)} className="pixel-select">
            <option value="en">English</option>
            <option value="th">Thai</option>
          </select>
        </div>
        <div className="h-80 overflow-auto border-4 border-blue-400 p-3 bg-white space-y-3">
          {msgs.map((m, i) => (
            <div key={i} className={`p-3 border-2 ${m.role === 'user' ? 'bg-blue-100 border-blue-400 ml-8' : 'bg-gray-50 border-gray-300 mr-8'}`}>
              {m.text && <div>{m.text}</div>}
              {m.data && (
                <div className="space-y-2 text-sm">
                  {m.data.llmExplanation && <div className="whitespace-pre-wrap">{m.data.llmExplanation}</div>}
                  {m.data.verifiedFacts?.length > 0 && <div><b>Verified:</b> {m.data.verifiedFacts.join('; ')}</div>}
                  {m.data.recommendations?.length > 0 && <div><b>Recs:</b> {m.data.recommendations.map((r: any) => r.subject).join(', ')}</div>}
                  {m.data.unverified?.length > 0 && <div className="text-gray-500"><b>Unverified:</b> {m.data.unverified.slice(0, 3).join('; ')}</div>}
                </div>
              )}
            </div>
          ))}
          {loading && <div className="text-xs text-gray-500">Thinking...</div>}
        </div>
        <div className="flex gap-2 mt-3">
          <input value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && !loading && send()} className="pixel-input flex-1" placeholder="Ask about your team..." disabled={loading} />
          <button onClick={send} disabled={loading} className="pixel-btn pixel-btn-danger">{loading ? 'Sending...' : 'Send'}</button>
        </div>
      </div>
    </div>
  );
}