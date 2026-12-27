'use client';
import { useState } from 'react';
import '@fontsource-variable/source-serif-4';
import '@fontsource-variable/schibsted-grotesk';
import { App, Shell, Tools } from './shell';
import { Samples, Empty } from './extras';
import SignalOrb from './bits/SignalOrb';
import { readFile, toLines } from './files';
import { SAMPLES } from './samples';
import './app.css';

type Doc = { id: string; title: string; lines: string[]; sample?: boolean; asks?: string[] };
type Turn = { q: string; answer: string; title?: string; docId?: string; line?: number; note: string };
type Data = { docs: Doc[]; turns: Turn[]; open: string; checked: boolean };
type Reply = { covered: boolean; answer: string; d?: number; c?: number; mode: 'ai' | 'search'; model?: string; cut?: boolean };

const shell: Shell<Data> = {
  id: 'sourcebook', name: 'Sourcebook', color: '#1b49c9', soft: '#eef2fc', aurora: '#9db8ff',
  promise: 'Ask your documents. See the exact line that answers.', steps: ['Add a document', 'Ask a question', 'Check the highlighted source'],
  tabs: ['Ask', 'Documents', 'Unanswered'],
  tour: [{ tab: 'Documents', title: 'Start by adding a document', text: 'Upload or paste a policy, handbook or contract, or try a sample.' },
    { tab: 'Ask', title: 'Ask in your own words', text: 'The answer points to the exact line, highlighted on the page beside it.' },
    { tab: 'Unanswered', title: 'Spot the gaps', text: 'Questions your documents could not answer are collected here.' },
    { tab: '', title: 'Need this again?', text: 'Press the question mark at any time to replay the tour.' }],
  initial: { docs: [], turns: [], open: '', checked: false },
  checklist: d => [['Add a document', d.docs.length > 0], ['Ask a question', d.turns.length > 0], ['Check the source line', d.checked]],
};

export default function Root(p: { url: string; dbKey: string }) {
  return <App s={shell} {...p}>{t => <Screens {...t} />}</App>;
}

function Screens({ tab, go, data, update, log, api }: Tools<Data>) {
  const [title, setTitle] = useState(''); const [body, setBody] = useState(''); const [q, setQ] = useState('');
  const [pending, setPending] = useState(''); const [hit, setHit] = useState(-1); const [error, setError] = useState('');
  const [reading, setReading] = useState(false);
  const { docs, turns } = data;
  const open = docs.find(d => d.id === data.open) ?? docs[0];
  const size = docs.reduce((a, d) => a + d.lines.join('').length, 0);

  const add = (doc: Omit<Doc, 'id'>) => {
    if (docs.length >= 10) return setError('You can keep up to 10 documents. Delete one first.');
    if (size + doc.lines.join('').length > 200000) return setError('Your documents are over the storage limit. Delete one, or add a shorter text.');
    const id = crypto.randomUUID();
    update(d => ({ ...d, docs: [...d.docs, { ...doc, id }], open: id }));
    setTitle(''); setBody(''); setError(''); setHit(-1); log(doc.sample ? 'Used a sample document' : 'Added a document'); go('Ask');
  };
  const use = (i: number) => {
    const x = SAMPLES[i], had = docs.find(d => d.sample && d.title === x.title);
    if (had) { update(d => ({ ...d, open: had.id })); go('Ask'); } else add({ ...x, sample: true });
  };
  const upload = async (file?: File) => {
    if (!file) return;
    setReading(true); setError('');
    try { setBody(await readFile(file)); setTitle(file.name.replace(/\.[^.]+$/, '')); }
    catch (e) { setError(e instanceof Error ? e.message : 'That file could not be read.'); }
    setReading(false);
  };
  const ask = async (text: string) => {
    if (!text.trim() || pending) return;
    setPending(text); setQ(''); setHit(-1); setError(''); log('Asked a question');
    try {
      const r = await api<Reply>('/api/ask', { question: text, docs: docs.map(d => ({ title: d.title, lines: d.lines })) });
      const doc = r.covered ? docs[r.d!] : undefined;
      const note = (r.mode === 'ai' ? `Written by ${r.model}. Check the source line.` : 'AI is unavailable right now, so this is the closest line by keyword.') + (r.cut ? ' Only part of your documents fitted into this question.' : '');
      update(d => ({ ...d, open: doc?.id ?? d.open, turns: [...d.turns, { q: text, answer: r.answer, docId: doc?.id, title: doc?.title, line: doc ? r.c : undefined, note }].slice(-30) }));
      if (doc) setHit(r.c!);
    } catch (e) { setError((e as Error).message); setQ(text); }
    setPending('');
  };
  const show = (t: Turn) => { update(d => ({ ...d, open: t.docId!, checked: true })); setHit(t.line!); };
  const remove = (id: string) => update(d => ({ ...d, docs: d.docs.filter(x => x.id !== id), turns: d.turns.filter(t => t.docId !== id) }));
  const missed = turns.filter(t => !t.docId);
  const alert = error && <p className="error" role="alert">{error}</p>;

  if (tab === 'Documents') return <><h1 className="page">Your documents</h1><p className="sub">Upload a PDF, Word or text file, or paste the text. Each paragraph becomes a line that answers can point to.</p>
    <div className="stack form">
      <label className="file">Choose a file<input type="file" accept=".pdf,.docx,.txt,.md" onChange={e => { upload(e.target.files?.[0]); e.target.value = ''; }} /></label>
      {reading && <p className="spin" role="status">Reading the file…</p>}
      <input placeholder="Document name" aria-label="Document name" value={title} maxLength={80} onChange={e => setTitle(e.target.value)} />
      <textarea rows={8} placeholder="Or paste the text here" aria-label="Document text" value={body} onChange={e => setBody(e.target.value)} />
      <div className="row"><button className="primary" disabled={!body.trim()} onClick={() => add({ title: title.trim() || 'Untitled document', lines: toLines(body) })}>Add document</button></div>{alert}</div>
    <Samples items={SAMPLES} pick={use} />
    {docs.map(d => <div className="docrow" key={d.id}><b>{d.title}{d.sample && <span className="tag">Sample</span>}</b><span>{d.lines.length} lines</span><button onClick={() => { update(x => ({ ...x, open: d.id })); setHit(-1); go('Ask'); }}>Open</button><button onClick={() => remove(d.id)}>Delete</button></div>)}</>;

  if (tab === 'Unanswered') return <><h1 className="page">Questions your documents could not answer</h1><p className="sub">Gaps found from your own questions.</p>
    {missed.length ? <table><tbody>{missed.map((t, i) => <tr key={i}><td>{t.q}</td></tr>)}</tbody></table> : <Empty title="No gaps yet" text="Questions with no source will collect here." />}</>;

  if (!open) return <><h1 className="page">Nothing to read yet</h1><p className="sub">Sourcebook only answers from documents you add.</p><Empty title="Add your first document" text="Upload or paste anything you often need to look something up in."><button className="primary" onClick={() => go('Documents')}>Add a document</button></Empty><Samples items={SAMPLES} pick={use} /></>;

  return <div className="desk"><section>
    <SignalOrb size={84} state={pending ? 'thinking' : turns.length ? 'speaking' : 'idle'} color="#1b49c9" highlight="#a9c2ff" ariaLabel={pending ? 'Reading' : 'Ready'} />
    <h1 className="page">What do you need to know?</h1>
    <div aria-live="polite">{turns.slice(-6).map((t, i) => <div key={i} className="turn"><p className="q">{t.q}</p>
      {t.docId ? <><p className="a">{t.answer}</p><button className="cite" onClick={() => show(t)}>{t.title}, line {t.line! + 1}</button></> : <p>Your documents do not cover this. It is now listed under Unanswered.</p>}
      <p className="how">{t.note}</p></div>)}
      {pending && <div className="turn"><p className="q">{pending}</p><p className="spin">Reading {docs.length} document{docs.length > 1 ? 's' : ''}…</p></div>}</div>
    {open.asks && <div className="asks"><span>Try asking</span>{open.asks.map(x => <button key={x} disabled={!!pending} onClick={() => ask(x)}>{x}</button>)}</div>}
    <form className="askbar" onSubmit={e => { e.preventDefault(); ask(q); }}><input value={q} maxLength={300} onChange={e => setQ(e.target.value)} placeholder="Ask in your own words" aria-label="Your question" /><button className="primary" disabled={!!pending}>Ask</button></form>{alert}
  </section>
  <article className="paper"><div className="tabs">{docs.map(d => <button key={d.id} aria-pressed={d.id === open.id} onClick={() => { update(x => ({ ...x, open: d.id })); setHit(-1); }}>{d.title}</button>)}</div>
    <h2>{open.title}{open.sample && <span className="tag">Sample</span>}</h2>{open.lines.map((c, j) => <p key={j + '-' + (hit === j)} ref={hit === j ? el => el?.scrollIntoView({ block: 'nearest' }) : undefined} className={hit === j ? 'hit' : ''}><b>{j + 1}</b><span>{c}</span></p>)}</article></div>;
}
