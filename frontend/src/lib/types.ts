// These types mirror the DTOs returned by the ASP.NET Core API.

export interface Product {
  id: number;
  name: string;
  description: string | null;
  price: number;
  image: string | null;
  urlSlug: string;
}

export interface Category {
  id: number;
  name: string;
  image: string | null;
  urlSlug: string;
  products: Product[];
}

export interface CartItem {
  product: Product;
  quantity: number;
  lineTotal: number;
}

export interface Cart {
  id: string;
  items: CartItem[];
  itemCount: number;
  total: number;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
}

/** One operation in a JSON Patch document (RFC 6902). */
export interface PatchOperation {
  op: "replace" | "add" | "remove";
  path: string;
  value?: unknown;
}

/** ASP.NET Core's validation error format (RFC 9110 problem details). */
export interface ValidationProblem {
  title?: string;
  status?: number;
  errors?: Record<string, string[]>;
}
