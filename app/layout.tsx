import '../components/base.css';
export const metadata = { title: 'Sourcebook: policy answers with sources', description: 'Ask company policy questions and get answers tied to the exact clause.' };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
