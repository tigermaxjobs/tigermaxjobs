import { Skeleton, SkTitle, SkCard } from '@/lib/interaction/skeleton';
export default function Loading() { return <Skeleton label="Checking with Paynow"><SkTitle /><SkCard lines={3} /></Skeleton>; }
