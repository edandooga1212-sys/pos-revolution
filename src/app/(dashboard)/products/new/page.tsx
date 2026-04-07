import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import ProductForm from "@/components/products/ProductForm";

export default async function NewProductPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const admin = createAdminClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { data: accessRaw } = await admin
    .from("user_business_access")
    .select("business_id")
    .eq("user_id", user.id)
    .limit(1)
    .single();

  const access = accessRaw as { business_id: string } | null;
  if (!access) redirect("/onboarding");

  const { data: categories } = await admin
    .from("categories")
    .select("*")
    .eq("business_id", access.business_id)
    .order("sort_order");

  return (
    <div>
      <div className="flex items-center gap-2 text-sm mb-6">
        <Link href="/products" className="text-gray-500 hover:text-gray-900 transition-colors">
          Products
        </Link>
        <span className="text-gray-300">/</span>
        <span className="text-gray-900 font-medium">Add product</span>
      </div>

      <h1 className="text-2xl font-bold text-gray-900 mb-6">Add product</h1>

      <ProductForm businessId={access.business_id} categories={categories ?? []} />
    </div>
  );
}
