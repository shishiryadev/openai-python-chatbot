import { select } from './db';
export type Doc = { id: string; title: string; meta: string; clauses: { num: string; body: string }[] };

export async function policies(): Promise<Doc[]> {
  const rows = await select<any>('sb_documents?select=id,title,meta,sb_clauses(num,body)&order=position');
  if (!rows?.length) return SAMPLE;
  return rows.map(d => ({ id: d.id, title: d.title, meta: d.meta, clauses: d.sb_clauses.sort((a: any, b: any) => a.num.localeCompare(b.num)) }));
}
// used only if the database cannot be reached
const SAMPLE: Doc[] = [
  { id: 'leave', title: 'Leave policy', meta: 'Owned by the People team. In force since 1 January 2026.', clauses: [
    { num: '4.1', body: 'Full-time employees earn 24 days of paid leave each calendar year.' },
    { num: '4.2', body: 'Up to 10 unused days carry forward into the next year. Days above that lapse on 31 December.' },
    { num: '4.3', body: 'Carried days must be used by 30 June.' }] },
  { id: 'travel', title: 'Travel and expenses', meta: 'Owned by Finance. In force since 1 April 2026.', clauses: [
    { num: '2.1', body: 'Tier 1 cities, including Pune, allow up to ₹6,500 per night for hotels, before taxes.' },
    { num: '2.2', body: 'Stays above the limit need written manager approval before booking.' }] },
];
