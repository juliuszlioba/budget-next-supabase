import { Suspense } from "react";
import { MonthView } from "@/components/month/month-view";
import { MonthSkeleton } from "@/components/skeletons";

export default function CurrentMonthPage() {
  return (
    <Suspense fallback={<MonthSkeleton />}>
      <MonthView ym={null} />
    </Suspense>
  );
}
