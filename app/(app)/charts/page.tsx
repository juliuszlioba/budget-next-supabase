import { Suspense } from "react";
import { getBudget } from "@/lib/dal/budget";
import { yearSeries, yearSummary } from "@/lib/domain/charts";
import { todayIso } from "@/lib/domain/dates";
import { ChartsScreen } from "@/components/charts/charts-screen";
import { ChartsSkeleton } from "@/components/skeletons";

async function Charts({ searchParams }: { searchParams: PageProps<"/charts">["searchParams"] }) {
  const { categories, months: allMonths } = await getBudget();
  const today = todayIso();
  const thisYear = Number(today.slice(0, 4));
  const thisMonth = Number(today.slice(5, 7));
  // Future months are only plans, so charts show what has happened up to this month.
  const months = allMonths.filter((m) => m.year < thisYear || (m.year === thisYear && m.month <= thisMonth));
  const years = [...new Set([...months.map((m) => m.year), thisYear])].sort();
  const requested = Number((await searchParams).year);
  const year = years.includes(requested) ? requested : thisYear;

  const points = yearSeries(months.filter((m) => m.year === year));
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
