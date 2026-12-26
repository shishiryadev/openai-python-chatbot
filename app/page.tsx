import Client from '../components/Client';
import { policies } from '@/lib/policies';
export const revalidate = 300;
export default async function Page() { return <Client docs={await policies()} />; }
