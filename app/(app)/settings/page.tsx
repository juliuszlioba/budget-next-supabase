import { Suspense } from "react";
import { requireUser } from "@/lib/dal/auth";
import { loadCategories } from "@/lib/dal/budget";
import { SettingsScreen } from "@/components/settings/settings-screen";
import { SettingsSkeleton } from "@/components/skeletons";

async function Settings() {
  const { supabase, email } = await requireUser();
  const categories = await loadCategories(supabase);
  return <SettingsScreen categories={categories} email={email} />;
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<SettingsSkeleton />}>
      <Settings />
    </Suspense>
  );
}
