import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import Sidebar from "@/components/layout/Sidebar";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Use service role to read business — new Supabase key format doesn't pass
  // the user JWT to PostgREST the same way, so RLS queries can silently return nothing.
  const admin = createAdminClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { data: accessRaw } = await admin
    .from("user_business_access")
    .select("business_id, businesses(name)")
    .eq("user_id", user.id)
    .limit(1)
    .single();

  const access = accessRaw as {
    business_id: string;
    businesses: { name: string } | null;
  } | null;

  if (!access) redirect("/onboarding");

  const businessName = access.businesses?.name ?? "My Business";

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar businessName={businessName} />
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}
