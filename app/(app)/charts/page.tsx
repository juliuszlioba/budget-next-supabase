import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { getChartData } from "@/lib/dal/budget";
import { yearSeries, yearSummary } from "@/lib/domain/charts";
import { todayIso } from "@/lib/domain/dates";
import { ChartsScreen } from "@/components/charts/charts-screen";
import { ChartsSkeleton } from "@/components/skeletons";

export const metadata: Metadata = { title: "Charts · Budget" };

async function Charts({ searchParams }: { searchParams: PageProps<"/charts">["searchParams"] }) {
  await connection();
  const today = todayIso();
  const { categories, years, year, months } = await getChartData(Number((await searchParams).year), {
    year: Number(today.slice(0, 4)),
    month: Number(today.slice(5, 7)),
  });
  const points = yearSeries(months);
  return (
    <ChartsScreen
      year={year}
      years={years}
      points={points}
      summary={yearSummary(points)}
      categories={categories}
    />
  );
}

export default function ChartsPage({ searchParams }: PageProps<"/charts">) {
  return (
    <Suspense fallback={<ChartsSkeleton />}>
      <Charts searchParams={searchParams} />
    </Suspense>
  );
}
