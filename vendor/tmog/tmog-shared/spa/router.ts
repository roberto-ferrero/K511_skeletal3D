type NavigationGuard = (continueNavigation: () => void) => boolean;

const navigationGuards = new Set<NavigationGuard>();

/** Protect full-document application navigation without changing its semantics. */
export function registerNavigationGuard(guard: NavigationGuard): () => void {
  navigationGuards.add(guard);
  return () => {
    navigationGuards.delete(guard);
  };
}

export function requestDocumentNavigation(
  continueNavigation: () => void,
): void {
  for (const guard of navigationGuards) {
    if (guard(continueNavigation)) return;
  }
  continueNavigation();
}

export const router = {
  reload(): void {
    requestDocumentNavigation(() => window.location.reload());
  },
  visit(url: string): void {
    requestDocumentNavigation(() => {
      window.location.href = url;
    });
  },
};
