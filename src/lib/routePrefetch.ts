export const loadAboutPage = () =>
  import('../features/about/AboutPage').then((mod) => ({ default: mod.AboutPage }));

export const loadAwardsPage = () =>
  import('../features/awards/AwardsPage').then((mod) => ({ default: mod.AwardsPage }));

export const loadContactPage = () =>
  import('../features/contact/ContactPage').then((mod) => ({ default: mod.ContactPage }));

export const loadLettersPage = () =>
  import('../features/letters/LettersPage').then((mod) => ({ default: mod.LettersPage }));

export const loadLetterReviewPage = () =>
  import('../features/letters/LetterReviewPage').then((mod) => ({
    default: mod.LetterReviewPage
  }));

export const loadAdminPage = () =>
  import('../features/admin/AdminPage').then((mod) => ({ default: mod.AdminPage }));

const ROUTE_LOADERS: Record<string, () => Promise<unknown>> = {
  '/about': loadAboutPage,
  '/awards': loadAwardsPage,
  '/contact': loadContactPage,
  '/letters': loadLettersPage,
  '/letters/review': loadLetterReviewPage,
  '/admin': loadAdminPage
};

const prefetchedRoutes = new Set<string>();

export function prefetchRoute(path: string): void {
  const basePath = path.split('?')[0];
  if (prefetchedRoutes.has(basePath)) {
    return;
  }
  const loader = ROUTE_LOADERS[basePath];
  if (!loader) {
    return;
  }
  prefetchedRoutes.add(basePath);
  void loader().catch(() => {
    prefetchedRoutes.delete(basePath);
  });
}
