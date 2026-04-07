"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import type { Category } from "@/types/database";

function getSupabase() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

interface ExistingProduct {
  id: string;
  name: string;
  description: string | null;
  category_id: string | null;
  image_url: string | null;
  price: number;
  barcode: string | null;
  variantId: string;
  barcodeId: string | null;
}

interface ProductFormProps {
  businessId: string;
  categories: Category[];
  product?: ExistingProduct;
}

export default function ProductForm({ businessId, categories: initialCategories, product }: ProductFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(product?.name ?? "");
  const [price, setPrice] = useState(product?.price !== undefined ? String(product.price) : "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [barcode, setBarcode] = useState(product?.barcode ?? "");
  const [categoryId, setCategoryId] = useState(product?.category_id ?? "");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);
  const [categories, setCategories] = useState(initialCategories);

  // Image state
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(product?.image_url ?? null);
  const [removeImage, setRemoveImage] = useState(false);

  // AI image search state
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [searchResults, setSearchResults] = useState<{ id: string; thumb: string; regular: string; alt: string; credit: string }[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setRemoveImage(false);
    setImagePreview(URL.createObjectURL(file));
  }

  async function handleFindImage() {
    if (!name.trim()) return;
    setShowImagePicker(true);
    setSearchLoading(true);
    setSearchError("");
    setSearchResults([]);
    try {
      const res = await fetch(`/api/image-search?query=${encodeURIComponent(name.trim())}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Search failed");
      setSearchResults(data.images ?? []);
    } catch (err: unknown) {
      setSearchError(err instanceof Error ? err.message : "Search failed");
    } finally {
      setSearchLoading(false);
    }
  }

  function handlePickImage(url: string) {
    setImagePreview(url);
    setImageFile(null);
    setRemoveImage(false);
    setShowImagePicker(false);
  }

  function handleRemoveImage() {
    setImageFile(null);
    setImagePreview(null);
    setRemoveImage(true);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  // If imagePreview is set but imageFile is null, it's either the existing URL or a picked Unsplash URL
  // We only upload when imageFile is set (user picked a local file)

  async function uploadImage(file: File, productId: string): Promise<string> {
    const supabase = getSupabase();
    const ext = file.name.split(".").pop() ?? "jpg";
    const path = `${businessId}/${productId}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("product-images")
      .upload(path, file, { upsert: true });

    if (uploadError) throw new Error(`Image upload failed: ${uploadError.message}`);

    const { data } = supabase.storage.from("product-images").getPublicUrl(path);
    return data.publicUrl;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const supabase = getSupabase();

    try {
      let finalCategoryId: string | null = categoryId || null;

      if (isCreatingCategory && newCategoryName.trim()) {
        const { data: newCat, error: catError } = await supabase
          .from("categories")
          .insert({
            business_id: businessId,
            name: newCategoryName.trim(),
            color: null,
            sort_order: categories.length,
          })
          .select()
          .single();
        if (catError) throw new Error(catError.message);
        finalCategoryId = newCat.id;
        setCategories((prev) => [...prev, newCat]);
        setCategoryId(newCat.id);
        setIsCreatingCategory(false);
        setNewCategoryName("");
      }

      if (product) {
        // Handle image for existing product
        let imageUrl = product.image_url;
        if (imageFile) {
          imageUrl = await uploadImage(imageFile, product.id);
        } else if (removeImage) {
          imageUrl = null;
        } else if (imagePreview && imagePreview !== product.image_url) {
          // Picked from Unsplash — use URL directly
          imageUrl = imagePreview;
        }

        const { error: productError } = await supabase
          .from("products")
          .update({
            name: name.trim(),
            description: description.trim() || null,
            category_id: finalCategoryId,
            image_url: imageUrl,
          })
          .eq("id", product.id);
        if (productError) throw new Error(productError.message);

        const { error: variantError } = await supabase
          .from("product_variants")
          .update({ price: parseFloat(price) })
          .eq("id", product.variantId);
        if (variantError) throw new Error(variantError.message);

        if (barcode.trim()) {
          if (product.barcodeId) {
            await supabase.from("product_barcodes").update({ barcode: barcode.trim() }).eq("id", product.barcodeId);
          } else {
            await supabase.from("product_barcodes").insert({ product_variant_id: product.variantId, barcode: barcode.trim(), type: "EAN13" });
          }
        } else if (product.barcodeId) {
          await supabase.from("product_barcodes").delete().eq("id", product.barcodeId);
        }
      } else {
        // Create product first (need ID for image path)
        const { data: newProduct, error: productError } = await supabase
          .from("products")
          .insert({
            business_id: businessId,
            name: name.trim(),
            description: description.trim() || null,
            category_id: finalCategoryId,
            is_active: true,
            image_url: null,
          })
          .select()
          .single();
        if (productError) throw new Error(productError.message);

        // Upload image now that we have the product ID
        let imageUrl: string | null = null;
        if (imageFile) {
          imageUrl = await uploadImage(imageFile, newProduct.id);
        } else if (imagePreview) {
          // Picked from Unsplash — use URL directly
          imageUrl = imagePreview;
        }
        if (imageUrl) {
          await supabase.from("products").update({ image_url: imageUrl }).eq("id", newProduct.id);
        }

        const { data: newVariant, error: variantError } = await supabase
          .from("product_variants")
          .insert({ product_id: newProduct.id, name: "Default", price: parseFloat(price) })
          .select()
          .single();
        if (variantError) throw new Error(variantError.message);

        if (barcode.trim()) {
          await supabase.from("product_barcodes").insert({ product_variant_id: newVariant.id, barcode: barcode.trim(), type: "EAN13" });
        }
      }

      router.push("/products");
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  async function handleDelete() {
    setLoading(true);
    const supabase = getSupabase();
    try {
      const { error } = await supabase.from("products").update({ is_active: false }).eq("id", product!.id);
      if (error) throw new Error(error.message);
      router.push("/products");
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setLoading(false);
    }
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="max-w-lg space-y-5">
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">
            {error}
          </div>
        )}

        {/* Image upload */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Image <span className="text-gray-400 font-normal">(optional)</span>
          </label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            className="hidden"
          />
          {imagePreview ? (
            <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imagePreview}
                alt="Product preview"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/0 hover:bg-black/30 transition-all flex items-center justify-center gap-2 opacity-0 hover:opacity-100">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 bg-white text-gray-900 text-xs font-medium rounded-lg shadow"
                >
                  Upload
                </button>
                <button
                  type="button"
                  onClick={handleFindImage}
                  disabled={!name.trim()}
                  className="px-3 py-1.5 bg-white text-gray-900 text-xs font-medium rounded-lg shadow disabled:opacity-40"
                >
                  ✨ Find image
                </button>
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="px-3 py-1.5 bg-white text-red-600 text-xs font-medium rounded-lg shadow"
                >
                  Remove
                </button>
              </div>
            </div>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 aspect-video rounded-xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center gap-2 hover:border-gray-300 hover:bg-gray-50 transition-all"
              >
                <div className="text-2xl">📁</div>
                <span className="text-sm text-gray-500">Upload image</span>
                <span className="text-xs text-gray-400">JPG, PNG, WEBP</span>
              </button>
              <button
                type="button"
                onClick={handleFindImage}
                disabled={!name.trim()}
                className="flex-1 aspect-video rounded-xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center gap-2 hover:border-gray-300 hover:bg-gray-50 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <div className="text-2xl">✨</div>
                <span className="text-sm text-gray-500">Find image by name</span>
                <span className="text-xs text-gray-400">Powered by Unsplash</span>
              </button>
            </div>
          )}
        </div>

        {/* Name */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Product name <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Flat White"
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent"
          />
        </div>

        {/* Price */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Price <span className="text-red-400">*</span>
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm select-none">$</span>
            <input
              type="number"
              required
              min="0"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="0.00"
              className="w-full pl-7 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent"
            />
          </div>
        </div>

        {/* Category */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Category</label>
          {!isCreatingCategory ? (
            <div className="flex gap-2">
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent bg-white"
              >
                <option value="">No category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setIsCreatingCategory(true)}
                className="px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition-colors whitespace-nowrap"
              >
                + New
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <input
                type="text"
                autoFocus
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="Category name"
                className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent"
              />
              <button
                type="button"
                onClick={() => { setIsCreatingCategory(false); setNewCategoryName(""); }}
                className="px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Description <span className="text-gray-400 font-normal">(optional)</span>
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="Short description…"
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent resize-none"
          />
        </div>

        {/* Barcode */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Barcode <span className="text-gray-400 font-normal">(optional)</span>
          </label>
          <input
            type="text"
            value={barcode}
            onChange={(e) => setBarcode(e.target.value)}
            placeholder="e.g. 012345678901"
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent"
          />
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between pt-2">
          <div className="flex gap-3">
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-gray-900 text-white text-sm font-medium rounded-lg hover:bg-gray-700 disabled:opacity-50 transition-colors"
            >
              {loading ? "Saving…" : product ? "Save changes" : "Add product"}
            </button>
            <button
              type="button"
              onClick={() => router.push("/products")}
              className="px-5 py-2 border border-gray-200 text-gray-600 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
          </div>

          {product && (
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className="text-sm text-red-500 hover:text-red-700 transition-colors"
            >
              Delete product
            </button>
          )}
        </div>
      </form>

      {/* Image picker modal */}
      {showImagePicker && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[85vh]">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <div>
                <h3 className="font-semibold text-gray-900">Find an image</h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  Searching for &ldquo;{name}&rdquo; — click one to use it
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowImagePicker(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors text-xl leading-none"
              >
                ×
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-5">
              {searchLoading && (
                <div className="flex items-center justify-center py-16 text-gray-400 text-sm">
                  Searching…
                </div>
              )}
              {searchError && (
                <div className="text-sm text-red-600 text-center py-8">
                  {searchError === "UNSPLASH_ACCESS_KEY not set"
                    ? "Add your Unsplash API key to .env.local as UNSPLASH_ACCESS_KEY"
                    : searchError}
                </div>
              )}
              {!searchLoading && !searchError && searchResults.length === 0 && (
                <div className="text-sm text-gray-400 text-center py-8">No results found.</div>
              )}
              {!searchLoading && searchResults.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {searchResults.map((img) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => handlePickImage(img.regular)}
                      className="relative aspect-video rounded-xl overflow-hidden border-2 border-transparent hover:border-gray-900 transition-all group"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img.thumb}
                        alt={img.alt}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/60 to-transparent px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <p className="text-white text-[10px] truncate">{img.credit}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-3 border-t border-gray-100 flex items-center justify-between">
              <p className="text-xs text-gray-400">
                Photos by{" "}
                <span className="font-medium">Unsplash</span>
              </p>
              <button
                type="button"
                onClick={() => setShowImagePicker(false)}
                className="px-4 py-1.5 border border-gray-200 text-sm text-gray-600 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-sm w-full shadow-xl">
            <h3 className="font-semibold text-gray-900 mb-2">Delete product?</h3>
            <p className="text-sm text-gray-500 mb-5">
              This will remove &ldquo;{name}&rdquo; from your products. This can&rsquo;t be undone.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleDelete}
                disabled={loading}
                className="flex-1 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 disabled:opacity-50 transition-colors"
              >
                {loading ? "Deleting…" : "Yes, delete"}
              </button>
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 py-2 border border-gray-200 text-gray-600 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
