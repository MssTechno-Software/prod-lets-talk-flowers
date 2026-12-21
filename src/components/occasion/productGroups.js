// Sorts a page's live products into the named groups of its config (Funerals page). Each product
// appears once, in the first group whose `match` fits its name; the rest go to the group without a
// `match`, so a newly added product is never hidden. Empty groups are left out.
// Dependency-free so it can be unit tested in Node.
export function groupProducts(products, groups) {
  const fallback = groups.find((g) => !g.match) ?? groups[0];
  const groupOf = (product) => groups.find((g) => g.match?.test(product.name)) ?? fallback;
  return groups
    .map((group) => ({ ...group, products: products.filter((p) => groupOf(p) === group) }))
    .filter((group) => group.products.length > 0);
}
