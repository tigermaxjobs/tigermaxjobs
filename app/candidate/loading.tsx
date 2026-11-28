import { Skeleton, SkCard, SkForm } from '@/lib/interaction/skeleton';
export default function Loading() { return <Skeleton label="Loading your dashboard"><SkCard lines={2} /><SkCard lines={4} /><SkForm fields={4} /></Skeleton>; }
