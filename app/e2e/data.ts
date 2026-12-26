/**
 * Test data set up through the API.
 *
 * Records a spec creates are deleted afterwards (see `cleanup` in fixtures.ts).
 * Two kinds have no delete endpoint in the API, so they are created once and reused:
 *   - the product "E2E Fixture Product"
 *   - the catalogue category "E2E Catalogue Category"
 */
import fs from "node:fs";
import { expect, type APIRequestContext } from "@playwright/test";
import { fixtureFile } from "./fixtures";

export const FIXTURE_PRODUCT_NAME = "E2E Fixture Product";
export const FIXTURE_CATALOGUE_CATEGORY = "E2E Catalogue Category";

const unwrap = <T>(body: unknown): T => ((body as { data?: T })?.data ?? body) as T;

async function json<T>(res: Awaited<ReturnType<APIRequestContext["get"]>>, what: string): Promise<T> {
  expect(res.ok(), `${what}: HTTP ${res.status()} ${await res.text().catch(() => "")}`).toBeTruthy();
  return unwrap<T>(await res.json());
}

type Subcategory = { id: number; category_id: number };
type AttachedOption = { option: { name: string; values: { id: number }[] } };

const isColorOption = (name: string) => /^colou?r$/i.test(name.trim());
const isSizeOption = (name: string) => /^size$/i.test(name.trim());

/** A subcategory that has a Color/Size option attached, and one of its values. */
export async function productTaxonomy(api: APIRequestContext) {
  const subs = await json<Subcategory[]>(await api.get("/api/v1/admin/categories/sub/all"), "list subcategories");
  let fallback: { categoryId: number; subcategoryId: number; optionValueId: number } | null = null;
  for (const sub of subs) {
    const res = await api.get(`/api/v1/admin/products/options/subcategories/${sub.id}/admin-view`);
    if (!res.ok()) continue;
    const attached = unwrap<AttachedOption[]>(await res.json());
    for (const a of attached) {
      const values = a.option?.values ?? [];
      if (!values.length) continue;
      const candidate = { categoryId: sub.category_id, subcategoryId: sub.id, optionValueId: values[0].id };
      if (!fallback) fallback = candidate;
      if (isColorOption(a.option?.name ?? "") || isSizeOption(a.option?.name ?? "")) {
        return candidate;
      }
    }
  }
  if (fallback) return fallback;
  throw new Error("No subcategory has an option (Color/Size) with values: seed product options first.");
}

export type CompleteProduct = {
  id: number;
  product_name: string;
  status: string;
  base_price: string;
  compare_price: string;
  stock: number;
  product_visibility: string;
  images: { id: number; image_url: string }[];
  variants: { id: number; combination_name: string; stock: number }[];
};

export const getProduct = async (api: APIRequestContext, id: number) =>
  json<CompleteProduct>(await api.get(`/api/v1/admin/products/multi-step/${id}/complete`), `get product ${id}`);

/**
 * The shared fixture product: found by name, else created through all four wizard
 * steps. It is returned published, with a known price and stock.
 */
export async function ensureFixtureProduct(api: APIRequestContext): Promise<CompleteProduct> {
  const found = await api.get("/api/v1/admin/products/", { params: { search: FIXTURE_PRODUCT_NAME, page_size: 20 } });
  const list = found.ok() ? unwrap<{ id: number; name: string }[]>(await found.json()) : [];
  let id = (Array.isArray(list) ? list : []).find((p) => p.name === FIXTURE_PRODUCT_NAME)?.id;

  const { categoryId, subcategoryId, optionValueId } = await productTaxonomy(api);
  const step1 = {
    product_name: FIXTURE_PRODUCT_NAME,
    brand: null,
    category_id: categoryId,
    subcategory_id: subcategoryId,
    base_price: 799,
    compare_price: 999,
    gst_percentage: 18,
    stock: 50,
    selected_option_value_ids: [optionValueId],
    product_visibility: "PUBLIC",
    vendor_ids: [],
  };

  if (!id) {
    const created = await json<{ id: number }>(
      await api.post("/api/v1/admin/products/multi-step/step-1", { data: step1 }),
      "create fixture product",
    );
    id = created.id;
  } else {
    // reset it to a known state (it must be a draft to edit)
    const current = await getProduct(api, id);
    if (current.status === "PUBLISHED") await api.post(`/api/v1/admin/products/multi-step/${id}/unpublish`);
    await json(await api.patch(`/api/v1/admin/products/multi-step/${id}/step-1`, { data: step1 }), "reset fixture product");
  }

  await json(
    await api.patch(`/api/v1/admin/products/multi-step/${id}/step-2`, {
      data: {
        short_description: "Fixture product for the end-to-end tests.",
        full_description: "Fixture product for the end-to-end tests. Do not use it in real orders or themes.",
        meta_title: FIXTURE_PRODUCT_NAME,
        meta_description: null,
        specifications: { Material: "Cotton" },
      },
    }),
    "fixture product step 2",
  );

  const product = await getProduct(api, id);
  if (product.images.length === 0) {
    await json(
      await api.post(`/api/v1/admin/products/multi-step/${id}/step-3/images`, {
        params: { is_primary: true },
        multipart: { file: { name: "square.jpg", mimeType: "image/jpeg", buffer: fs.readFileSync(fixtureFile("square.jpg")) } },
      }),
      "fixture product image",
    );
  }
  await json(
    await api.patch(`/api/v1/admin/products/multi-step/${id}/step-4/customization`, {
      data: { is_customizable: false, branding_areas: [] },
    }),
    "fixture product step 4",
  );
  await json(await api.post(`/api/v1/admin/products/multi-step/${id}/step-4/publish`), "publish fixture product");
  return getProduct(api, id);
}

/** The catalogue category the catalogue specs use (found by name, else created). */
export async function ensureCatalogueCategory(api: APIRequestContext): Promise<{ id: number; name: string }> {
  const list = await json<{ id: number; name: string }[]>(await api.get("/api/v1/admin/catalogue/categories"), "list catalogue categories");
  const existing = list.find((c) => c.name === FIXTURE_CATALOGUE_CATEGORY);
  if (existing) return existing;
  return json(
    await api.post("/api/v1/admin/catalogue/categories", { data: { name: FIXTURE_CATALOGUE_CATEGORY, slug: "e2e-catalogue-category" } }),
    "create catalogue category",
  );
}

/** DELETE that treats "already gone" as success. */
export async function deleteIfExists(api: APIRequestContext, path: string) {
  const res = await api.delete(path);
  if (!res.ok() && res.status() !== 404) throw new Error(`DELETE ${path}: HTTP ${res.status()}`);
}
