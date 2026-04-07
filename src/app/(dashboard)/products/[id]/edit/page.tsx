import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import ProductForm from "@/components/products/ProductForm";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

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

  const { data: productRaw } = await admin
    .from("products")
    .select(
      `id, name, description, category_id, image_url, is_active,
       product_variants(id, price, product_barcodes(id, barcode))`
    )
    .eq("id", id)
    .eq("business_id", access.business_id)
    .single();

  type ProductRaw = {
    id: string;
    name: string;
    description: string | null;
    category_id: string | null;
    image_url: string | null;
    is_active: boolean;
    product_variants: {
      id: string;
      price: number;
      product_barcodes: { id: string; barcode: string }[] | null;
    }[] | null;
  };

  const product = productRaw as ProductRaw | null;
  if (!product || !product.is_active) redirect("/products");

  const { data: categories } = await admin
    .from("categories")
    .select("*")
    .eq("business_id", access.business_id)
    .order("sort_order");

  const variant = product.product_variants?.[0];
  const barcodeRow = variant?.product_barcodes?.[0];

  return (
    <div>
      <div className="flex items-center gap-2 text-sm mb-6">
        <Link href="/products" className="text-gray-500 hover:text-gray-900 transition-colors">
          Products
        </Link>
        <span className="text-gray-300">/</span>
        <span className="text-gray-900 font-medium">Edit product</span>
      </div>

      <h1 className="text-2xl font-bold text-gray-900 mb-6">Edit product</h1>

      <ProductForm
        businessId={access.business_id}
        categories={categories ?? []}
        product={{
          id: product.id,
          name: product.name,
          description: product.description,
          category_id: product.category_id,
          image_url: product.image_url,
          price: variant?.price ?? 0,
          barcode: barcodeRow?.barcode ?? null,
          variantId: variant?.id ?? "",
          barcodeId: barcodeRow?.id ?? null,
        }}
      />
    </div>
  );
}
