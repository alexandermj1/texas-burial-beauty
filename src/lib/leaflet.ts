// Leaflet needs a real browser the moment it is loaded, so the server gets an
// inert stand-in (maps are only ever drawn in the browser) and the browser
// loads the real library before any component that imports this file runs.
import type Leaflet from "leaflet";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const inert: any = new Proxy(function () {}, {
  get: (_t, key) => (key === "prototype" ? {} : key === Symbol.toPrimitive ? () => "" : inert),
  apply: () => inert,
  construct: () => inert,
});

const L: typeof Leaflet =
  typeof window === "undefined" ? (inert as typeof Leaflet) : (await import("leaflet")).default;

export default L;
