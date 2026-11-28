import { Skeleton, SkCard } from '@/lib/interaction/skeleton';
export default function Loading() { return <Skeleton label="Loading the office"><SkCard lines={3} /><SkCard lines={6} /><SkCard lines={6} /></Skeleton>; }
