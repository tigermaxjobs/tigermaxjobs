import { Skeleton, SkTitle, SkRows } from '@/lib/interaction/skeleton';
export default function Loading() { return <Skeleton label="Loading jobs"><SkTitle /><SkRows rows={6} /></Skeleton>; }
