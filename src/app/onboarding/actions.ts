"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export type CreateBusinessState = {
  error?: string;
};

export async function createBusiness(
  _prev: CreateBusinessState,
  formData: FormData
): Promise<CreateBusinessState> {
  // Verify the user is logged in first
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const name = (formData.get("name") as string).trim();
  const type = (formData.get("type") as string).trim();
  const locationName = (formData.get("locationName") as string).trim();
  const address = (formData.get("address") as string).trim();

  if (!name || !type || !locationName) {
    return { error: "Please fill in all required fields." };
  }

  // Use service role for the inserts — this is a trusted server action and
  // bypasses RLS. The user's identity is explicitly set in user_business_access.
  const admin = createAdminClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  // 1. Create the business
  const { data: business, error: bizError } = await admin
    .from("businesses")
    .insert({ name, type, timezone: "UTC", currency: "USD", settings: {} })
    .select("id")
    .single();

  if (bizError || !business) {
    return { error: bizError?.message ?? "Failed to create business." };
  }

  // 2. Register the current user as owner
  const { error: accessError } = await admin
    .from("user_business_access")
    .insert({ user_id: user.id, business_id: business.id, role: "owner" });

  if (accessError) {
    return { error: accessError.message };
  }

  // 3. Create the first location
  const { error: locError } = await admin
    .from("locations")
    .insert({
      business_id: business.id,
      name: locationName,
      address: address || null,
      phone: null,
      is_active: true,
    });

  if (locError) {
    return { error: locError.message };
  }

  redirect("/dashboard");
}
