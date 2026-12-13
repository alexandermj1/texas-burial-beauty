import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import App from '@/App';

vi.mock('@/pages/Index', () => ({ default: () => null }));
vi.mock('@/hooks/useAuth', () => ({ AuthProvider: ({ children }) => children }));
vi.mock('@/components/PageTransition', async () => ({ default: (await import('react-router-dom')).Outlet }));
vi.mock('@/components/ScrollToTop', () => ({ default: () => null }));
vi.mock('@/pages/BuyProperty', () => ({ default: () => null }));
afterEach(() => { cleanup(); history.replaceState(null, '', '/'); });

it.each(['/properties?listing=123', '/properties-2', '/listings?cemetery=sparkman'])('redirects %s to the buyer form', async (path) => {
  history.replaceState(null, '', path);
  render(<App />);
  await waitFor(() => expect(location.pathname + location.search + location.hash).toBe('/buy#buyer-inquiry'));
});
