import { QueryClient } from '@tanstack/react-query';
import { createMemoryHistory, createRouter } from '@tanstack/react-router';
import { expect, it } from 'vitest';
import { routeTree } from '@/routeTree.gen';

it.each(['/properties?listing=123', '/properties-2', '/listings?cemetery=sparkman'])('redirects %s to the buyer form', async (path) => {
  const router = createRouter({
    routeTree,
    context: { queryClient: new QueryClient() },
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  await router.load();
  expect(router.state.location.href).toBe('/buy#buyer-inquiry');
});
