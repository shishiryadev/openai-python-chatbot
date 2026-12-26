'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import '@fontsource-variable/source-serif-4';
import '@fontsource-variable/schibsted-grotesk';
import { About, Note, Skip, useView } from './shared';
import SignalOrb from './bits/SignalOrb';
import CallChip from './bits/CallChip';
import DotGrid from './bits/DotGrid';
import ClickSpark from './bits/ClickSpark';
import CountUp from './bits/CountUp';
import ElasticSlider from './bits/ElasticSlider';
import './sourcebook.css';

import type { Doc } from '../lib/policies';
type Reply = { covered: boolean; answer: string; cites: string[]; mode: 'ai' | 'search' | 'error'; model?: string };
type Turn = { q: string; step: number; reply?: Reply };
const stream = (t: string) => t.split(' ').map((w, i) => <span key={i} className="w" style={{ animationDelay: `${i * 45}ms` }}>{w} </span>);
const PAST = [['Aisha', 'People', 3], ['Rahul', 'Sales', 9], ['Meera', 'Engineering', 12], ['Kabir', 'Finance', 6], ['Sana', 'Design', 8]] as const;
const VIEWS = ['Ask', 'Change a policy', 'Unanswered', 'What changes'];

export default function App({ docs }: { docs: Doc[] }) {
  const DOCS = docs.map(d => d.title);
  const DONE = DOCS.length + 1;
  const [asked, setAsked] = useState<string[]>([]);
  const [view, setView] = useView(VIEWS);
  const [before, setBefore] = useState<number | null>(null);
  const [carry, setCarry] = useState(10);
  const [draft, setDraft] = useState(10);
  const [notified, setNotified] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState('');
  const [doc, setDoc] = useState('leave');
  const [hit, setHit] = useState('');

  const last = turns[turns.length - 1];
  const thinking = !!last && !(last.step >= DONE && last.reply);
  const ask = async (q: string) => {
    if (!q.trim() || thinking) return;
    const n = turns.length;
    setTurns(t => [...t, { q, step: 0 }]); setText(''); setHit('');
    let reply: Reply;
    try {
      const res = await fetch('/api/ask', { method: 'POST', body: JSON.stringify({ question: q, carry }) });
      if (!res.ok) throw new Error();
      reply = await res.json();
    } catch { reply = { covered: false, answer: '', cites: [], mode: 'error' }; }
    if (!reply.covered && reply.mode !== 'error') setAsked(a => [...a, q]);
    setTurns(t => t.map((x, i) => i === n ? { ...x, reply } : x));
  };
  // documents tick off one by one while the answer is on its way
  useEffect(() => {
    if (!last || last.step >= DONE) return;
    const t = setTimeout(() => setTurns(all => all.map((x, i) => i === all.length - 1 ? { ...x, step: x.step + 1 } : x)), 380);
    return () => clearTimeout(t);
  }, [turns]);
  // then the page turns to the first cited clause
  useEffect(() => {
    if (thinking || !last?.reply?.cites.length) return;
    const [d, n] = last.reply.cites[0].split(':'); setDoc(d); setHit(n);
  }, [thinking, turns.length]);

  // a thread ties the newest citation to its clause on the page
  const [thread, setThread] = useState('');
  const main = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const draw = () => {
      const root = main.current!;
      const from = root.querySelector(`.turn:last-child .cite[data-n="${hit}"]`), to = root.querySelector('.clause.hit b');
      if (!from || !to || view !== 'Ask' || innerWidth < 960) return setThread('');
      const r = root.getBoundingClientRect(), f = from.getBoundingClientRect(), t = to.getBoundingClientRect();
      const x1 = f.right - r.left + 3, y1 = f.top + f.height / 2 - r.top, x2 = t.left - r.left - 8, y2 = t.top + t.height / 2 - r.top, xe = root.querySelector('.turn:last-child')!.getBoundingClientRect().right - r.left - 8, m = (x2 - xe) * .6;
      setThread(`M${x1} ${y1} H${xe} C${xe + m} ${y1} ${x2 - m} ${y2} ${x2} ${y2}`);
    };
    const t = setTimeout(draw, hit ? 650 : 0);
    addEventListener('resize', draw); addEventListener('scroll', draw);
    return () => { clearTimeout(t); removeEventListener('resize', draw); removeEventListener('scroll', draw); };
  }, [hit, doc, view, turns]);
  const affected = PAST.filter(p => Math.min(p[2], carry) !== Math.min(p[2], draft));
  const changing = view === 'Change a policy';
  const shown = changing ? 'leave' : doc;
  const cite = (d: string, n: string) => <button key={d + n} className="cite" data-n={n} onClick={() => { setDoc(d); setHit(n); }}>clause {n}</button>;
  const current = docs.find(d => d.id === shown) ?? docs[0];
  const liveBody = (n: string, body: string) => current.id === 'leave' && n === '4.2'
    ? <>Up to {changing && draft !== carry ? <><del>{carry}</del> <ins>{draft}</ins></> : <mark>{carry}</mark>} unused days carry forward into the next year. Days above that lapse on 31 December.</> : body;

  const paper = <article className="paper" aria-label="Source document">
    <h2>{current.title}</h2><p className="docmeta">{current.meta}</p>
    {current.clauses.map(c => <p key={c.num} className={'clause' + (hit === c.num && !changing ? ' hit' : '')}><b>{c.num}</b><span>{liveBody(c.num, c.body)}</span></p>)}
  </article>;

  return <div className="app"><Skip />
    <nav aria-label="Sections"><strong translate="no">Sourcebook</strong>{VIEWS.map(v => <button key={v} aria-current={v === view} onClick={() => setView(v)}>{v}</button>)}<span>Northwind Labs (sample)</span></nav>
    <main id="main" tabIndex={-1} ref={main}>
      {(view === 'Ask' || changing) && <div className="dots" aria-hidden="true"><DotGrid dotSize={3} gap={22} baseColor="#c5cee2" activeColor="#1b49c9" proximity={120} strength={0.5} glow={0} swell={1.2} /></div>}
      {thread && <svg className="thread" aria-hidden="true"><path key={thread} d={thread} pathLength={1} /></svg>}
      <section className="talk" hidden={view !== 'Ask'}>
        <SignalOrb size={96} state={thinking ? 'thinking' : turns.length ? 'speaking' : 'idle'} color="#1b49c9" highlight="#a9c2ff" ariaLabel={thinking ? 'Assistant is reading' : 'Assistant is ready'} />
        <h1>What does the policy actually say?</h1>{!turns.length && <p className="lede">Ask in your own words. The answer points to the exact clause on the page beside it.</p>}
        <div aria-live="polite">{turns.map((t, i) => <div className="turn" key={i}>
          <p className="q">{t.q}</p>
          <div className="chips">{DOCS.slice(0, Math.min(t.step + 1, DOCS.length)).map((d, n) => <CallChip key={d} icon="search" name="Read" argument={d} status={t.step > n ? 'done' : 'running'} expectedMs={380} size={28} color="#17213a" surfaceColor="#ffffff" doneColor="#146c43" showTimer={false} />)}</div>
          {t.step < DONE || !t.reply ? null : t.reply.mode === 'error' ? <p className="a">The answer service could not be reached. Ask again in a moment.</p>
            : !t.reply.covered ? <><p className="a">{stream('No document you can access covers this, so there is no answer to give.')}</p><Once label="Send to Facilities" done="Marked for Facilities" /></>
              : <><p className="a">{stream(t.reply.answer)}</p><p className="srcs">{[...t.reply.cites].reverse().map(c => cite(...(c.split(':') as [string, string])))}</p></>}
          {t.step >= DONE && t.reply && t.reply.mode !== 'error' && <p className="how">{t.reply.mode === 'ai' ? `Written by ${t.reply.model}. Check the cited clause.` : 'AI is unavailable right now, so this is the closest clause by keyword.'}</p>}
        </div>)}</div>
        <form onSubmit={e => { e.preventDefault(); ask(text); }}><input maxLength={300} value={text} onChange={e => setText(e.target.value)} name="question" autoComplete="off" placeholder="e.g. hotel limit for Pune…" aria-label="Your question" /><button className="primary">Ask</button></form>
        <div className="suggest">{['How many leave days carry forward?', 'What is the hotel limit for Pune?', 'Can I bring my dog to work?'].map(q => <button key={q} onClick={() => ask(q)}>{q}</button>)}</div>
      </section>
      <section className="talk" hidden={!changing}>
        <h1>Try a change before you publish it</h1><p className="lede">The page shows your redline. Below it, the people whose earlier answers would become wrong.</p>
        <p><b>Carry-forward limit: {draft} days</b></p>
        <div className="slider"><ElasticSlider thumb leftIcon={null} rightIcon={null} className="wide" startingValue={0} maxValue={20} value={draft} isStepped stepSize={1} valuePosition="none" onChange={(v: number) => { setDraft(Math.round(v)); setNotified(false); setBefore(null); }} trackColor="#d9deea" rangeColor="#1b49c9" /></div>
        <ul className="people">{affected.map(p => <li key={p[0]}><b>{p[0]}, {p[1]}</b><span>was told <del>{Math.min(p[2], carry)}</del> <ins>{Math.min(p[2], draft)}</ins> days</span></li>)}</ul>
        {!affected.length && <p className="lede">{notified ? 'Published. Corrections are queued for your review.' : 'No earlier answer is affected yet. Move the limit to see who would be.'}</p>}
        <ClickSpark sparkColor={['#1b49c9', '#ffe45c', '#146c43']} sparkCount={18} sparkRadius={70} sparkSize={14} ring className="spark"><button className="primary" disabled={draft === carry} onClick={() => { setBefore(carry); setCarry(draft); setNotified(true); }}>Publish and notify {affected.length} {affected.length === 1 ? 'person' : 'people'}</button></ClickSpark>
        {before !== null && <button className="undo" onClick={() => { setCarry(before); setDraft(before); setBefore(null); setNotified(false); }}>Undo publish</button>}
      </section>
      {(view === 'Ask' || changing) && paper}
      <section className="page" hidden={view !== 'Unanswered'}>
        <h1><CountUp to={37} duration={1} /> questions had no source this month</h1><p className="lede">Each one is a gap in the documents. The table holds sample figures.</p>{asked.length > 0 && <><h2 className="mine">Yours, this session</h2><ul>{asked.map((q, i) => <li key={i}>{q}</li>)}</ul></>}
        <div className="scroll"><table><thead><tr><th>Missing topic</th><th>Times asked</th><th>Owner</th><th>Action</th></tr></thead><tbody>
          {[['Pets in the office', 14, 'Facilities'], ['Laptop replacement cycle', 11, 'IT'], ['Internet reimbursement', 9, 'Finance']].map(r => <tr key={r[0]}><td>{r[0]}</td><td>{r[1]}</td><td>{r[2]}</td><td><Once label="Ask owner to write it" done="Owner asked" /></td></tr>)}</tbody></table></div>
      </section>
      <section className="page" hidden={view !== 'What changes'}><About users="Users: employees who need a policy answer, and the owners of those policies."
      rows={[['Product', 'Terminal script that sends one message to a model', 'Web assistant with cited answers'], ['Stand-out', 'None', 'Redline preview: see who a policy change affects before publishing'], ['Trust', 'No sources', 'Citations checked against the database, and an honest "not covered"'], ['Code', 'OpenAI call that current libraries removed', 'Server-side key, rate limits, fallback when AI is unavailable'], ['Access', 'One local user', 'Open demo. Sign-in and roles are next on the roadmap']]}
      flow={[['Web app', 'Next.js on Vercel'], ['Documents', 'Supabase Postgres'], ['Answering', 'Model reads only the policy clauses'], ['Model', 'OpenRouter'], ['Ripple', 'Sample history; changes stay in your session']]} /><Note>Demo with a fictional company. Questions go to a third-party AI model, so do not paste anything confidential.</Note></section>
    </main>
  </div>;
}
function Once({ label, done }: { label: string; done: string }) {
  const [d, set] = useState(false);
  return <button className="btn" disabled={d} onClick={() => set(true)}>{d ? done : label}</button>;
}
