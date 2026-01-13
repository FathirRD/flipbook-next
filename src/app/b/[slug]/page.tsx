import Viewer from '@/components/viewer/Viewer'

export const dynamic = 'force-static'

export default function ViewerPage({ params, searchParams }: { params: { slug: string }; searchParams: Record<string, string | string[] | undefined> }) {
  const slug = params.slug
  return (
    <div className="panel">
      <Viewer slug={slug} key={`${slug}-${searchParams?.page ?? ''}`} />
    </div>
  )
}
