import { Skeleton } from '@/components/ui/skeleton';

export default function AppLoading() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Skeleton className="h-24 rounded-[10px]" />
        <Skeleton className="h-24 rounded-[10px]" />
        <Skeleton className="h-24 rounded-[10px]" />
        <Skeleton className="h-24 rounded-[10px]" />
      </div>
      <Skeleton className="h-64 rounded-[10px]" />
    </div>
  );
}
