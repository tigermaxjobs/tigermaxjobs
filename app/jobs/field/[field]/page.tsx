import { LandingPage, landingMeta } from '@/lib/job-landing';

export const dynamic = 'force-dynamic';

type Props = { params: { field: string }; searchParams: { page?: string } };

export function generateMetadata({ params, searchParams }: Props) {
  return landingMeta('field', params.field, searchParams.page);
}

export default function Page({ params, searchParams }: Props) {
  return <LandingPage kind="field" slug={params.field} pageParam={searchParams.page} />;
}
