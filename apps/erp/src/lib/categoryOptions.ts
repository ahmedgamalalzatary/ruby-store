import { buildTree, flattenTree, listCategories } from "@ruby/db";

/** Every category in tree order, with its depth, for indented selects. */
export function categoryOptions() {
  return flattenTree(buildTree(listCategories())).map((c) => ({ id: c.id, name: c.name, depth: c.depth }));
}
