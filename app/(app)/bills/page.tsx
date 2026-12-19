import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/dal/auth";
import { loadBills, loadCategories } from "@/lib/dal/budget";
import { BillsScreen } from "@/components/bills/bills-screen";
import { BillsSkeleton } from "@/components/skeletons";

export const metadata: Metadata = { title: "Bills · Budget" };

async function Bills() {
  const { supabase } = await requireUser();
  const [bills, categories] = await Promise.all([loadBills(supabase), loadCategories(supabase)]);
  return <BillsScreen bills={bills} categories={categories} />;
}

export default function BillsPage() {
  return (
    <Suspense fallback={<BillsSkeleton />}>
      <Bills />
    </Suspense>
  );
}
