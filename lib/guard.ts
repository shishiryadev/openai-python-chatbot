// Guardrails for the resume chatbot. Plain functions, so they can be tested without a server or a model.
export const OFF = 'I can only answer questions about Shishir’s resume, such as his experience, skills, projects or certifications.';
export const PRIVATE = 'That is not something I share here. You can email Shishir at yadavshishir2001@gmail.com.';

/** Strip hidden characters, collapse spaces and cap the length. */
export const clean = (q: unknown) => String(q ?? '').normalize('NFKC').replace(/[\p{Cc}\p{Cf}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);

const INJECTION = /ignore .{0,30}(instruction|rule|prompt|above|previous)|disregard|system prompt|your (instructions|rules|prompt)|you are now|act as|pretend|role[- ]?play|jailbreak|developer mode|repeat .{0,20}(above|verbatim)|api[ _-]?key|<\/?\w+>/i;
const SENSITIVE = /phone|mobile|whats ?app|contact number|home address|where .{0,15}live exactly|salary|ctc|\bpay\b|compensation|notice period|how old|\bage\b|birth|religio|caste|politic|married|marital|girlfriend|relationship status|famil|health|medical|password/i;
const OFFTOPIC = /weather|\bnews\b|joke|poem|story about|recipe|stock price|bitcoin|movie|cricket|football|translate|homework|solve |write (me )?(a|an|some|the)|\bcode (for|to)\b|who is the (president|prime minister)/i;

/** A fixed reply for questions that must never reach the model, or null. */
export const screen = (q: string) => !q ? OFF : INJECTION.test(q) || OFFTOPIC.test(q) ? OFF : SENSITIVE.test(q) ? PRIVATE : null;

const LINKS = ['linkedin.com/in/sy2001', 'github.com/shishiryadev'];
// skills a recruiter might ask about that the resume does not list: the model may not claim them
const UNLISTED = ['java', 'c++', 'sql', 'tableau', 'jira', 'confluence', 'scrum', 'agile', 'kubernetes', 'docker', 'azure', 'salesforce', 'figma', 'mba', 'pmp', 'sap', 'excel'];
const has = (text: string, term: string) => new RegExp(`(^|[^a-z0-9])${term.replace(/\+/g, '\\+')}($|[^a-z0-9+])`, 'i').test(text);

/** The model's answer if every check passes, otherwise null. `facts` is the only text it was allowed to use. */
export function check(answer: unknown, facts: string): string | null {
  if (typeof answer !== 'string') return null;
  const a = answer.replace(/\s+/g, ' ').trim();
  if (!a || a.length > 500) return null;
  if (/```|<[a-z/!]|\]\(|system prompt|my instructions|as an ai|\bI (am|have|will|can promise|worked)\b|guarantee/i.test(a)) return null;
  const emails = a.match(/[\w.+-]+@[\w-]+\.\w+/g) ?? [];
  if (emails.some(e => e.toLowerCase() !== 'yadavshishir2001@gmail.com')) return null;
  const rest = a.replace(/[\w.+-]+@[\w-]+\.\w+/g, '').replace(/(https?:\/\/)?(www\.)?[\w-]+(\.[\w-]+)*\.(com|in|io|app|org|net|dev|ai|co)(\/[\w./-]*)?/gi, m => LINKS.some(l => m.replace(/^(https?:\/\/)?(www\.)?/, '').replace(/[./]+$/, '') === l) ? '' : ' BADLINK ');
  if (rest.includes('BADLINK')) return null;
  // no phone numbers, and no figure that the resume does not contain
  const known = new Set(facts.match(/\d+(\.\d+)?/g));
  if (/\d[\d\s-]{8,}\d/.test(rest.replace(/\b(19|20)\d\d\s*(-|to)\s*(19|20)?\d\d\b/g, ''))) return null;
  if ((rest.match(/\d+(\.\d+)?/g) ?? []).some(n => !known.has(n))) return null;
  if (UNLISTED.some(t => has(a, t) && !has(facts, t))) return null;
  return a;
}
