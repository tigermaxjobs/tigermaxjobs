import { LandingPage, landingMeta } from '@/lib/job-landing';

export const dynamic = 'force-dynamic';

type Props = { params: { place: string }; searchParams: { page?: string } };

export function generateMetadata({ params, searchParams }: Props) {
  return landingMeta('place', params.place, searchParams.page);
}

export default function Page({ params, searchParams }: Props) {
  return <LandingPage kind="place" slug={params.place} pageParam={searchParams.page} />;
}
