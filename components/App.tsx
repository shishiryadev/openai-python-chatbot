'use client';
import { Gate } from './eco/cloud';
import Screens from './eco/screens';
import './eco/eco.css';
import './eco/cloud.css';

const intro = { app: 'Sourcebook' as const, theme: 'sourcebook', promise: 'Ask your documents. See the exact line that answers.', steps: ['Add a document', 'Ask a question', 'Check the source line'], color: '#1b49c9', aurora: '#9db8ff' };
export default function App(p: { url: string; dbKey: string }) {
  return <Gate {...p} intro={intro}><Screens /></Gate>;
}
