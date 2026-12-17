// Page order for every enabled occasion: Hero → complete collection (all products) → the
// occasion's remaining sections in their configured order. Applied by OccasionRedesign so all
// occasion pages stay consistent without each `sections` list in occasionConfig.js having to put
// `collection` first. Kept dependency-free so it can be unit tested in Node.
const LEAD_SECTION = 'collection';

export function orderSections(sections = []) {
  if (!sections.includes(LEAD_SECTION)) return sections;
  return [LEAD_SECTION, ...sections.filter((id) => id !== LEAD_SECTION)];
}
