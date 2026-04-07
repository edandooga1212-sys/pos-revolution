import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export default async function ProductsPage() {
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

  const { data: products } = await admin
    .from("products")
    .select(
      `id, name, description, image_url,
       categories(name),
       product_variants(price)`
    )
    .eq("business_id", access.business_id)
    .eq("is_active", true)
    .order("name");

  type ProductRow = {
    id: string;
    name: string;
    description: string | null;
    image_url: string | null;
    categories: { name: string } | null;
    product_variants: { price: number }[] | null;
  };

  const rows = (products ?? []) as unknown as ProductRow[];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Products</h1>
        <Link
          href="/products/new"
          className="px-4 py-2 bg-gray-900 text-white text-sm font-medium rounded-lg hover:bg-gray-700 transition-colors"
        >
          Add product
        </Link>
      </div>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center mb-4 text-2xl">
            📦
          </div>
          <h2 className="text-base font-semibold text-gray-900 mb-1">No products yet</h2>
          <p className="text-sm text-gray-500 mb-6">Add your first product to get started.</p>
          <Link
            href="/products/new"
            className="px-4 py-2 bg-gray-900 text-white text-sm font-medium rounded-lg hover:bg-gray-700 transition-colors"
          >
            Add product
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {rows.map((product) => {
            const price = product.product_variants?.[0]?.price;
            const category = product.categories?.name;
            return (
              <Link
                key={product.id}
                href={`/products/${product.id}/edit`}
                className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:border-gray-300 hover:shadow-sm transition-all group"
              >
                {/* Image */}
                <div className="aspect-video bg-gray-50 overflow-hidden">
                  {product.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-3xl text-gray-200">
                      🖼️
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-gray-900 truncate group-hover:text-gray-700">
                        {product.name}
                      </h3>
                      {category && (
                        <span className="inline-block mt-1 text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                          {category}
                        </span>
                      )}
                    </div>
                    {price !== undefined && (
                      <span className="text-sm font-semibold text-gray-900 shrink-0 tabular-nums">
                        ${price.toFixed(2)}
                      </span>
                    )}
                  </div>
                  {product.description && (
                    <p className="text-sm text-gray-400 mt-2 line-clamp-2 leading-relaxed">
                      {product.description}
                    </p>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
