import { createRootRoute, createRoute, createRouter } from '@tanstack/react-router';
import { RootLayout } from './routes/root.tsx';
import { OverviewPage } from './routes/overview.tsx';
import { FrequenciesPage } from './routes/frequencies.tsx';
import { HeadTailPage } from './routes/headtail.tsx';
import { LoganPage } from './routes/logan.tsx';
import { KepSumsPage } from './routes/kepsum.tsx';
import { HistoryPage } from './routes/history.tsx';
import { AdminPage } from './routes/admin.tsx';
import { SuggestionsPage } from './routes/suggestions.tsx';
import { SearchNumberPage } from './routes/search-number.tsx';

// Create the root route using the layout component
const rootRoute = createRootRoute({
  component: RootLayout
});

// Create child routes
const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: OverviewPage
});

const frequenciesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/frequencies',
  component: FrequenciesPage
});

const headtailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/headtail',
  component: HeadTailPage
});

const loganRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/logan',
  component: LoganPage
});

const kepsumRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/kepsum',
  component: KepSumsPage
});

const historyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/history',
  component: HistoryPage
});

const adminRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin',
  component: AdminPage
});

const suggestionsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/suggestions',
  component: SuggestionsPage
});

const searchNumberRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/search-number',
  component: SearchNumberPage
});

// Create route tree
const routeTree = rootRoute.addChildren([
  indexRoute,
  frequenciesRoute,
  headtailRoute,
  loganRoute,
  kepsumRoute,
  historyRoute,
  suggestionsRoute,
  searchNumberRoute,
  adminRoute
]);

// Initialize the router
export const router = createRouter({
  routeTree,
  defaultPreload: 'intent'
});

// Register the router for type safety
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
