import type {
  Cart,
  Category,
  PagedResult,
  PatchOperation,
  Product,
  TokenResponse,
  ValidationProblem,
} from "./types";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5186";

/** Thrown when the API answers with a non-2xx status code. */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public problem?: ValidationProblem,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit = {}, token?: string): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${API_URL}${path}`, { ...init, headers, cache: "no-store" });

  if (!response.ok) {
    const body = await response.json().catch(() => undefined);
    throw new ApiError(response.status, errorMessage(response.status, body), body);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

function errorMessage(status: number, body: unknown): string {
  if (body && typeof body === "object") {
    const b = body as ValidationProblem & { error?: string };
    if (b.errors) return Object.values(b.errors).flat().join(" ");
    if (b.error) return b.error;
    if (b.title) return b.title;
  }
  if (status === 401) return "Du är inte inloggad, eller så har din session gått ut.";
  if (status === 404) return "Hittades inte.";
  return `Något gick fel (HTTP ${status}).`;
}

const json = (value: unknown) => JSON.stringify(value);
const patchHeaders = { "Content-Type": "application/json-patch+json" };

// ---------- Products ----------

export async function getProducts(page = 1, pageSize = 10): Promise<PagedResult<Product>> {
  const response = await fetch(`${API_URL}/api/products?page=${page}&pageSize=${pageSize}`, {
    cache: "no-store",
  });
  if (!response.ok) throw new ApiError(response.status, errorMessage(response.status, undefined));
  return {
    items: (await response.json()) as Product[],
    totalCount: Number(response.headers.get("X-Total-Count") ?? 0),
  };
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const matches = await request<Product[]>(`/api/products?slug=${encodeURIComponent(slug)}`);
  return matches[0] ?? null;
}

export const createProduct = (
  product: Omit<Product, "id" | "urlSlug"> & { categories?: number[] },
  token: string,
) => request<Product>("/api/products", { method: "POST", body: json(product) }, token);

export const updateProduct = (id: number, operations: PatchOperation[], token: string) =>
  request<Product>(
    `/api/products/${id}`,
    { method: "PATCH", body: json(operations), headers: patchHeaders },
    token,
  );

export const deleteProduct = (id: number, token: string) =>
  request<void>(`/api/products/${id}`, { method: "DELETE" }, token);

// ---------- Categories ----------

export const getCategories = () => request<Category[]>("/api/categories");

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  const matches = await request<Category[]>(`/api/categories?slug=${encodeURIComponent(slug)}`);
  return matches[0] ?? null;
}

export const createCategory = (category: { name: string; image: string | null }, token: string) =>
  request<Category>("/api/categories", { method: "POST", body: json(category) }, token);

export const updateCategory = (id: number, operations: PatchOperation[], token: string) =>
  request<void>(
    `/api/categories/${id}`,
    { method: "PATCH", body: json(operations), headers: patchHeaders },
    token,
  );

export const deleteCategory = (id: number, token: string) =>
  request<void>(`/api/categories/${id}`, { method: "DELETE" }, token);

export const addProductToCategory = (categoryId: number, productId: number, token: string) =>
  request<void>(`/api/categories/${categoryId}/products/${productId}`, { method: "POST" }, token);

export const removeProductFromCategory = (categoryId: number, productId: number, token: string) =>
  request<void>(`/api/categories/${categoryId}/products/${productId}`, { method: "DELETE" }, token);

// ---------- Auth ----------

export const login = (username: string, password: string) =>
  request<TokenResponse>("/api/auth/login", { method: "POST", body: json({ username, password }) });

// ---------- Cart ----------

export const createCart = () => request<Cart>("/api/carts", { method: "POST" });

export const getCart = (cartId: string) => request<Cart>(`/api/carts/${cartId}`);

export const addCartItem = (cartId: string, productId: number, quantity = 1) =>
  request<Cart>(`/api/carts/${cartId}/items`, { method: "POST", body: json({ productId, quantity }) });

export const updateCartItem = (cartId: string, productId: number, quantity: number) =>
  request<Cart>(`/api/carts/${cartId}/items/${productId}`, { method: "PUT", body: json({ quantity }) });

export const removeCartItem = (cartId: string, productId: number) =>
  request<Cart>(`/api/carts/${cartId}/items/${productId}`, { method: "DELETE" });

/** Loads every product by walking through the pages (used by the admin page). */
export async function getAllProducts(): Promise<Product[]> {
  const pageSize = 100;
  const all: Product[] = [];
  for (let page = 1; ; page++) {
    const { items, totalCount } = await getProducts(page, pageSize);
    all.push(...items);
    if (all.length >= totalCount || items.length === 0) return all;
  }
}
