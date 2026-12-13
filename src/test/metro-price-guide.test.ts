import { expect, it } from 'vitest';
import { eligibleLocalPrice } from '@/components/buy/BuyPriceGuide';
import { CITY_PAGES } from '@/pages/city-page-data';

const row = { cemetery: 'Forest Park Lawndale', city: 'Houston', listings: 3, typical_low: 3000, typical_high: 4000 };
it('limits a cemetery range to the matching metro and city', () => {
  expect(CITY_PAGES.filter(page => eligibleLocalPrice(row, page.regions)).map(page => page.slug)).toEqual(['houston']);
  expect(eligibleLocalPrice({...row, city:'Dallas'}, ['Greater Houston'])).toBe(false);
});
it('requires three listings', () => {
  expect(eligibleLocalPrice({...row, listings:2}, ['Greater Houston'])).toBe(false);
  expect(eligibleLocalPrice(row, ['Greater Houston'])).toBe(true);
});
it('omits incomplete ranges', () => {
  expect(eligibleLocalPrice({...row, typical_high:0}, ['Greater Houston'])).toBe(false);
});
