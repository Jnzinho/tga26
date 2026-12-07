import data from "@/data/catalog.json";
import type { Category, Nominee } from "./types";

interface Catalog {
  ceremony: { startsAt: string; label: string };
  categories: Category[];
}

const catalog = data as Catalog;

export const ceremony = catalog.ceremony;
export const categories: Category[] = catalog.categories;

const categoryById = new Map(categories.map((category) => [category.id, category]));

export function findCategory(categoryId: string) {
  return categoryById.get(categoryId);
}

export function findNominee(categoryId: string, nomineeId: string | null | undefined): Nominee | undefined {
  if (!nomineeId) return undefined;
  return findCategory(categoryId)?.nominees.find((nominee) => nominee.id === nomineeId);
}
