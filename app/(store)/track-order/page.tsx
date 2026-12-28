import { getSettings } from '@/lib/data'
import { TrackForm } from './form'
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const q = await searchParams
  return <TrackForm code={q.order ?? q.id ?? q.code ?? ''} storeName={(await getSettings()).store_name} />
}
