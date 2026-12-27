import { OFF, clean, screen } from './guard';
const d = (id: string) => `https://drive.google.com/file/d/${id}/view?usp=sharing`;
export const CERTS: { name: string; by: string; year: string; kind: 'AI' | 'Data' | 'Cloud'; links?: string[] }[] = [
  ...['Claude 101', 'Claude Code 101', 'AI Fluency: Framework and Foundations', 'Introduction to Model Context Protocol', 'Introduction to Agent Skills', 'Introduction to Claude Cowork', 'AI Capabilities and Limitations'].map(name => ({ name, by: 'Anthropic', year: '2026', kind: 'AI' as const })),
  { name: 'Data Analytics and Technology Job Simulation', by: 'Deloitte', year: '2025', kind: 'Data', links: [d('1tjTzz_EWpr_Mby0zjuBdi6mCyxYQ2xBv'), d('1cHWOgNymJOPUFALVImRh-x6nC4_AvBXX')] },
  { name: 'Power BI using AI', by: 'Office Master', year: '2025', kind: 'Data', links: [d('1XUBzSHf0ch-M2S6sX9MSzZmbTf_tqk7M')] },
  { name: 'Cloud Architecture Graduate', by: 'AWS', year: '2024', kind: 'Cloud', links: [d('1WTwgfWcudEjjsrP7zAejvmQpQBqirYaF')] },
  { name: 'Power BI', by: 'Udemy', year: '2024', kind: 'Data', links: [d('1blqN-2xrUGLiueQ6Oytbb9wkuc1ChQAA')] },
  { name: 'Python', by: 'Analytics Vidhya', year: '2023', kind: 'Data', links: [d('1QXilgNBxrrzCuqt-9vOAInbkC3FBreza')] },
];
export const PAPER = d('1q9Y_72LqscpnbYFQ_hm66BcdSW7deySO');

// prewritten answers: used by the preview, and by the live site whenever the AI is unavailable or fails a check
const FACTS: [RegExp, string][] = [
  [/certif|course|credential/i, `Shishir has ${CERTS.length} certifications: seven from Anthropic (2026), plus Deloitte, AWS, Power BI (Udemy and Office Master) and Python (Analytics Vidhya).`],
  [/(help|fit|suit|strength|bring|good (at|for)|why (should|hire)).*(product|analyst|role|job|team|him|shishir)/i, 'His work maps onto product tasks: at NeuIQ he turns client requirements into PRDs, workflows and use cases, and takes part in feature definition and roadmap planning with the Product Lead. The three case studies on this page show how he approaches product problems.'],
  [/(current (role|job|company|position|employer)|neuiq|employer|his (job|role)|work(s|ing)? (at|as|now|currently)|where (does|is) .{0,20}work|(does|do) .{0,20}work (now|today|currently)?)/i, 'He is a Business System Analyst in the Data & AI team at NeuIQ, Mumbai, since March 2026. He turns client requirements into functional requirements, workflows, use cases, PRDs and solution specifications.'],
  [/experience|background|career|intern|previous|before/i, 'NeuIQ: Analyst, Technology Services (December 2025 to March 2026), then Business System Analyst. Before that, an ML Developer Internship at RAIT in 2023.'],
  [/skill|tool|tech|python|react|sql|power ?bi|zoho|qualtrics|prd|roadmap|requirement/i, 'Product: PRDs, feature definition, roadmaps, requirements, workflows and use cases. Delivery: Zoho Projects, Qualtrics, SPSS Dimensions. Technical: Python, JavaScript, React, PostgreSQL, Power BI, Django, TensorFlow, OpenCV.'],
  [/educat|college|degree|study|studied|cgpa|school/i, 'B.Tech in Computer Science, Ramrao Adik Institute of Technology, Navi Mumbai, 2021 to 2025, CGPA 7.01.'],
  [/project|built|build|portfolio|signature|alumni|skin|ocr/i, 'On this page: Groundswell, Planline and Sourcebook. Earlier: a signature verification system, an SPS Alumni Association platform, skin cancer detection and an OCR tool.'],
  [/achieve|award|paper|publi|hackathon/i, 'A paper on the alumni platform published and presented at ICAIT-2025, and Level 2 finalist in the GeeksForGeeks Hackathon.'],
  [/contact|email|mail|hire|reach|linkedin|github/i, 'Email yadavshishir2001@gmail.com, or find him on LinkedIn (sy2001) and GitHub (shishiryadev).'],
  [/where|location|based|city/i, 'He is based in Mumbai, India.'],
  [/looking|want|goal|interested|open to/i, 'He is looking for Business Analyst and Product Manager roles.'],
  [/who|about|summary|shishir|himself|introduce/i, 'Shishir Yadav is a Business System Analyst at NeuIQ working on data and AI products, aiming for Business Analyst and Product Manager roles.'],
];
export const reply = (raw: string) => { const q = clean(raw); return screen(q) ?? FACTS.find(f => f[0].test(q))?.[1] ?? OFF; };
