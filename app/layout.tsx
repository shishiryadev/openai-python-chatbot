import '../components/shared.css';
export const metadata = { title: 'Sourcebook: ask your documents', description: 'Upload a document, ask a question and see the exact line that answers it.' };
export const viewport = { width: 'device-width', initialScale: 1 };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
