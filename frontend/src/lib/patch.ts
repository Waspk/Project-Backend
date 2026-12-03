import type { PatchOperation } from "./types";

/**
 * Builds a JSON Patch document with one "replace" operation for every field that changed.
 * Example: buildPatch({ name: "A", price: 1 }, { name: "B", price: 1 })
 *   → [{ op: "replace", path: "/name", value: "B" }]
 */
export function buildPatch<T extends object>(original: T, updated: T): PatchOperation[] {
  return (Object.keys(updated) as (keyof T & string)[])
    .filter((key) => original[key] !== updated[key])
    .map((key) => ({ op: "replace", path: `/${key}`, value: updated[key] }));
}
