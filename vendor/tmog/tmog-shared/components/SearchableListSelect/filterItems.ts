export type SearchableListItem = {
  value: string;
  label: string;
  searchText?: string;
};

export function filterSearchableItems(
  items: SearchableListItem[],
  query: string,
): SearchableListItem[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return items;
  return items.filter((item) =>
    (item.searchText ?? item.label).toLowerCase().includes(needle),
  );
}

export function shouldShowEmptyAction(
  filteredCount: number,
  query: string,
): boolean {
  return query.trim().length > 0 && filteredCount === 0;
}
