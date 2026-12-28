'use client';
import { useState } from 'react';
import '@fontsource-variable/source-serif-4';
import '@fontsource-variable/schibsted-grotesk';
import { Shell, useStore, useCloud, URLS, useRoute, useWork, Busy, Sim, Empty, Modal, download, csv, date, toast } from './ui';
import { Doc, State, uid, now, note } from './store';
import { words, lines as split, docType, extract, compare, overlap } from './ai';
import './sourcebook.css';
import { readFile } from '../files';

const figures = (t: string) => (t.match(/\d+(\.\d+)?/g) ?? []).join();
/** Best matching line across the chosen documents, or null when nothing is close enough. */
function find(docs: Doc[], q: string) {
  const qw = [...new Set(words(q))]; let best = { n: 0, doc: null as Doc | null, line: -1 };
  docs.forEach(d => d.lines.forEach((l, i) => { const lw = new Set(words(l)); const n = qw.filter(w => lw.has(w)).length; if (n >= best.n && n > 0) best = { n, doc: d, line: i }; }));
  return best.doc && best.n >= Math.min(2, qw.length) ? best : null;
}
/** Another document that talks about the same thing with different figures. */
function conflict(docs: Doc[], doc: Doc, line: number) {
  const mine = doc.lines[line];
  for (const d of docs) if (d.id !== doc.id) { const i = d.lines.findIndex(l => { const o = overlap(l, mine); return o.n >= 3 && o.ratio >= .6 && figures(l) !== figures(mine); }); if (i >= 0) return { doc: d, line: i }; }
  return null;
}
const subject = (l: string) => l.split(/\b(must|should|may|will|can|is|are|replies)\b/i)[0].replace(/^(the|all|our|a|an)\s+/i, '').replace(/[.,:]+$/, '').trim().toLowerCase();
const suggestions = (d?: Doc) => !d ? [] : d.lines.filter(l => /\d/.test(l) && /\b(must|may|within|replies|promised|is|are)\b/i.test(l) && subject(l).length > 3 && subject(l).length < 50).slice(0, 3).map(l => `What does it say about ${subject(l)}?`);

function Root() {
  const [s, update, saved] = useStore();
  const { api, log } = useCloud();
  const [asking, setAsking] = useState('');
  const [r, go] = useRoute('library');
  const [busy, work] = useWork();
  const [sel, setSel] = useState('');
  const [hit, setHit] = useState(-1);
  const [q, setQ] = useState('');
  const [scope, setScope] = useState('all');
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const doc = s.docs.find(d => d.id === (sel || r.id)) ?? s.docs[0];
  const open = (id: string, line = -1, view = r.view) => { setSel(id); setHit(line); if (view !== r.view) go(view); setTimeout(() => document.getElementById('l' + line)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 80); };

  const add = (name: string, text: string) => {
    const ls = split(text).slice(0, 800);
    if (!ls.length) return toast('That file has no readable text.');
    work('Reading and indexing', () => {
      const d: Doc = { id: uid(), name: name.slice(0, 80) || 'Untitled document', type: docType(name, ls), added: now(), lines: ls };
      update(st => { st.docs.push(d); note(st, 'Sourcebook', `Document added: ${d.name}`); });
      setSel(d.id); log('Added a document'); toast(`${d.name} is ready.`);
    });
  };
  const upload = async (files: FileList | null) => {
    for (const f of Array.from(files ?? [])) {
      try { add(f.name.replace(/\.\w+$/, ''), await readFile(f)); } catch (e) { toast(`${f.name}: ${e instanceof Error ? e.message : 'could not be read.'}`); }
    }
  };
  const ask = async (text: string) => {
    if (!text.trim()) return toast('Type a question first.');
    if (asking) return;
    const docs = scope === 'all' ? s.docs : s.docs.filter(d => d.id === scope);
    setQ(''); setAsking('Reading your documents'); log('Asked a question');
    try {
      const out = await api<{ covered: boolean; answer: string; d?: number; c?: number; mode: 'ai' | 'search'; model?: string }>('/api/ask', { question: text.trim().slice(0, 200), docs: docs.slice(0, 10).map(d => ({ title: d.name, lines: d.lines })) });
      const d = out.covered ? docs[out.d!] : undefined, line = d ? out.c : undefined;
      const entry = { id: uid(), q: text.trim().slice(0, 200), docId: d?.id, line, at: now(), answer: d && out.mode === 'ai' ? out.answer : undefined, by: out.mode === 'ai' ? out.model : undefined };
      update(st => { st.asks.push(entry); st.asks = st.asks.slice(-40); note(st, 'Sourcebook', d ? `Answered a question from ${d.name}` : 'A question had no answer in the documents'); });
      if ((out as any).cut || docs.length > 10) toast('Only part of your library was searched. Choose one document under “Look in” to search it fully.');
      if (d) { setSel(d.id); setHit(line!); setTimeout(() => document.getElementById('l' + line)?.scrollIntoView({ block: 'center' }), 80); }
    } catch (e) { toast((e as Error).message); setQ(text); }
    setAsking('');
  };

  const hits = search.trim().length > 1 ? s.docs.flatMap(d => d.lines.map((l, i) => ({ d, l, i }))).filter(x => x.l.toLowerCase().includes(search.trim().toLowerCase())).slice(0, 30) : [];
  const paper = doc && <article className="paper" aria-label={doc.name} tabIndex={0}>
    <h2>{doc.name}</h2><p className="meta">{doc.type}, added {date(doc.added)}, {doc.lines.length} lines, {doc.lines.join(' ').split(/\s+/).length} words{doc.demo && ', sample document'}</p>
    {doc.lines.map((l, i) => <p key={i} id={'l' + i} className={i === hit ? 'hit' : ''}><b>{i + 1}</b><span>{l}</span></p>)}
  </article>;
  const picker = <label>Document<select value={doc?.id} onChange={e => open(e.target.value)}>{s.docs.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>;
  const none = <Empty title="Add a document first" text="Sourcebook only works from documents you give it."><button className="primary" onClick={() => setAdding(true)}>Add a document</button></Empty>;

  return <Shell app="Sourcebook" theme="sourcebook" promise="Documents you can question and check" view={r.view} go={go} state={s} update={update} saved={saved}
    nav={[['library', 'Library'], ['ask', 'Ask'], ['extract', 'Extract'], ['compare', 'Compare']]}
    tour={[['library', 'Build your library', 'Add documents by upload or paste, or load the demo workspace.'], ['ask', 'Ask, then check', 'Every answer shows the line it came from and says when something is inferred.'], ['extract', 'Pull out what matters', 'Dates, requirements, risks and more, each linked to its line.'], ['compare', 'Find what changed', 'Compare two versions and see changed figures and missing points.']]}>
    {(busy || asking) && <Busy label={busy || asking} />}

    {r.view === 'library' && <><div className="between"><div><h1>Library</h1><p className="sub">Everything answers can come from.</p></div><button className="primary" onClick={() => setAdding(true)}>Add a document</button></div>
      {!s.docs.length ? <div onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); upload(e.dataTransfer.files); }}><Empty title="Your library is empty" text="Upload a PDF, Word or text file, paste a policy or contract, or load the sample workspace from the top of the page."><button onClick={() => setAdding(true)}>Add a document</button></Empty></div> : <>
        <input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search inside all documents" aria-label="Search inside all documents" />
        {search.trim().length > 1 ? <ul className="results">{hits.length ? hits.map(h => <li key={h.d.id + h.i}><button onClick={() => open(h.d.id, h.i, 'ask')}><b>{h.d.name}, line {h.i + 1}</b><span>{h.l}</span></button></li>) : <li className="small">No line contains “{search}”.</li>}</ul>
          : <div className="scroll"><table className="lib"><thead><tr><th>Name</th><th>Type</th><th>Lines</th><th>Added</th><th>Status</th><th><span className="sr">Actions</span></th></tr></thead><tbody>{s.docs.map(d => <tr key={d.id}><td><button className="link" onClick={() => open(d.id, -1, 'ask')}>{d.name}</button></td><td>{d.type}</td><td>{d.lines.length}</td><td>{date(d.added)}</td><td><span className="tag ok">Ready</span></td>
            <td><button onClick={() => { if (confirm(`Delete ${d.name}?`)) { update(st => { st.docs = st.docs.filter(x => x.id !== d.id); st.asks = st.asks.filter(a => a.docId !== d.id); }); setSel(''); } }}>Delete</button></td></tr>)}</tbody></table></div>}</>}</>}

    {r.view === 'ask' && (!s.docs.length ? none : <div className="desk">
      <section className="stack"><h1>Ask</h1>
        <form className="stack" onSubmit={e => { e.preventDefault(); ask(q); }}>
          <label>Look in<select value={scope} onChange={e => setScope(e.target.value)}><option value="all">All documents</option>{s.docs.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
          <div className="askbar"><input value={q} onChange={e => setQ(e.target.value)} maxLength={200} placeholder="How fast are refunds paid?" aria-label="Your question" /><button className="primary" disabled={!!busy || !!asking}>Ask</button></div></form>
        {s.settings.followUps && <div className="row tight">{suggestions(doc).map(x => <button className="chip" key={x} onClick={() => ask(x)}>{x}</button>)}</div>}
        <Sim>AI writes the answer and points to one line. Check the line, because the answer can be wrong.</Sim>
        <div aria-live="polite" className="stack">{[...s.asks].reverse().slice(0, 8).map(a => {
          const d = s.docs.find(x => x.id === a.docId), line = d?.lines[a.line!];
          const other = d && line ? conflict(s.docs, d, a.line!) : null;
          const noFigure = line && /how (much|many|long|fast|soon)|when/i.test(a.q) && !/\d/.test(line);
          return <div className="answer" key={a.id}><h2>{a.q}</h2>{!d || !line ? <><span className="tag warn">Not in your documents</span><p className="small">Nothing matched closely enough, so no answer is given. Add the missing document or ask its owner.</p></> : <>
            {a.answer ? <><span className="tag ok">AI answer</span><p className="aiout">{a.answer}</p><p className="small">Written by {a.by}. The source line:</p></> : <span className="tag ok">Closest line</span>}<blockquote>{line}</blockquote>
            <button className="link" onClick={() => open(d.id, a.line!)}>Show in {d.name}, line {a.line! + 1}</button>
            <p className="infer"><b>A note on the wording:</b> {noFigure ? 'this line is about your question but gives no figure or date, so part of the answer is missing.' : /\bmust\b|\bshall\b/i.test(line) ? 'this is worded as an obligation, not a suggestion.' : /\bmay\b/i.test(line) ? 'this is worded as permission, not a requirement.' : 'this appears to be a statement of current practice.'}</p>
            {other && <p className="clash"><span className="tag bad">Documents disagree</span> {other.doc.name}, line {other.line + 1} gives different figures. <button className="link" onClick={() => open(other.doc.id, other.line)}>Inspect it</button></p>}
            {s.settings.followUps && <div className="row tight">{['What are the exceptions?', `Who is responsible for ${subject(line).slice(0, 30) || 'this'}?`].map(x => <button className="chip" key={x} onClick={() => ask(x)}>{x}</button>)}</div>}</>}</div>;
        })}</div></section>
      <div>{picker}{paper}</div></div>)}

    {r.view === 'extract' && (!s.docs.length ? none : <div className="desk"><section className="stack"><h1>Extract</h1><p className="small">Lines are picked by wording. Check them: a line can be missed or listed twice.</p>
      {extract(doc!.lines).map(g => <details key={g.kind} open={g.hits.length > 0 && g.kind !== 'Stakeholders'}><summary>{g.kind} <span className="tag">{g.hits.length}</span></summary>
        {g.hits.length ? <ul>{g.hits.map(h => <li key={h.i}><button className="plain" onClick={() => open(doc!.id, h.i)}><b>{h.i + 1}</b> {h.text}</button></li>)}</ul> : <p className="small">Nothing found. That may be worth asking about.</p>}</details>)}
      <div className="row"><button className="primary" onClick={() => { const found = extract(doc!.lines)[1].hits; if (!found.length) return toast('No requirement wording found in this document.');
        update(st => { let p = st.projects.find(p => p.name === doc!.name); if (!p) { p = { id: uid(), name: doc!.name, objective: '', stakeholders: '', milestones: [], notes: '', docIds: [doc!.id], demo: doc!.demo }; st.projects.push(p); } p.notes = found.map(h => h.text).join('\n'); note(st, 'Planline', `${found.length} requirement lines received from Sourcebook`); });
        toast('Sent. Open Planline to review them.'); }}>Send requirements to Planline</button>
        <button onClick={() => download(doc!.name + ' extract.csv', csv([['Category', 'Line', 'Text'], ...extract(doc!.lines).flatMap(g => g.hits.map(h => [g.kind, h.i + 1, h.text]))]), 'text/csv')}>Export CSV</button></div>
    </section><div>{picker}{paper}</div></div>)}

    {r.view === 'compare' && <Compare s={s} open={open} />}

    {adding && <AddDoc close={() => setAdding(false)} add={add} upload={upload} />}
  </Shell>;
}

function Compare({ s, open }: { s: State; open: (id: string, line: number, view: string) => void }) {
  const [a, setA] = useState(s.docs[0]?.id ?? ''); const [b, setB] = useState(s.docs[1]?.id ?? '');
  const x = s.docs.find(d => d.id === a) ?? s.docs[0], y = s.docs.find(d => d.id === b && d.id !== x?.id) ?? s.docs.find(d => d.id !== x?.id);
  if (!x || !y) return <Empty title="Compare needs two documents" text="Add a second version, or load the sample workspace to compare two policies." />;
  const { out, same } = compare(x.lines, y.lines);
  const count = (t: string) => out.filter(o => o.type === t).length;
  const pick = (label: string, v: string, set: (v: string) => void) => <label>{label}<select value={v} onChange={e => set(e.target.value)}>{s.docs.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>;
  const cell = (d: Doc, i?: number) => i === undefined ? <em className="small">Missing here</em> : <button className="plain" onClick={() => open(d.id, i, 'ask')}>{d.lines[i]}</button>;
  return <><h1>Compare</h1><div className="cols pickers">{pick('First', x.id, setA)}{pick('Second', y.id, setB)}</div>
    <p className="verdict">{count('Changed figures')} changed figure{count('Changed figures') !== 1 && 's'}, {count('Reworded')} reworded, {count('Only in second')} added, {count('Only in first')} removed, {same} unchanged.</p>
    <Sim>Lines are paired by shared words. A heavily rewritten point can show as removed and added.</Sim>
    <div className="scroll"><table className="diff"><thead><tr><th>Difference</th><th>{x.name}</th><th>{y.name}</th></tr></thead><tbody>{out.map((o, i) => <tr key={i}><td><span className={'tag ' + (o.type === 'Changed figures' ? 'bad' : 'warn')}>{o.type}</span></td><td>{cell(x, o.a)}</td><td>{cell(y, o.b)}</td></tr>)}</tbody></table></div>
    <button onClick={() => download('comparison.csv', csv([['Difference', x.name, y.name], ...out.map(o => [o.type, x.lines[o.a!] ?? '', y.lines[o.b!] ?? ''])]), 'text/csv')}>Export comparison</button></>;
}

function AddDoc({ close, add, upload }: { close: () => void; add: (n: string, t: string) => void; upload: (f: FileList | null) => void }) {
  const [name, setName] = useState(''); const [text, setText] = useState(''); const [err, setErr] = useState('');
  return <Modal title="Add a document" onClose={close}>
    <label>Upload a PDF, Word or text file<input type="file" multiple accept=".pdf,.docx,.txt,.md" onChange={e => { upload(e.target.files); close(); }} /></label>
    <p className="small">Or paste the text.</p>
    <form className="stack" onSubmit={e => { e.preventDefault(); if (!name.trim() || text.trim().length < 20) return setErr('Give it a name and at least a sentence of text.'); add(name.trim(), text); close(); }}>
      <label>Name<input value={name} onChange={e => setName(e.target.value)} maxLength={80} /></label>
      <label>Text<textarea rows={7} value={text} onChange={e => setText(e.target.value)} /></label>
      {err && <p className="tag bad" role="alert">{err}</p>}<div className="row"><button className="primary">Add document</button></div></form>
  </Modal>;
}
export default Root;
