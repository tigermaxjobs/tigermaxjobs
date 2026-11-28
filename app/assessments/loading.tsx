import { Skeleton, SkTitle, SkCard } from '@/lib/interaction/skeleton';
export default function Loading() { return <Skeleton><SkTitle /><SkCard lines={4} /><SkCard lines={4} /></Skeleton>; }
