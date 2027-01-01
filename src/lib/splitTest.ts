// One shared draw for the site's wording and layout tests: a version per browser,
// remembered, with ?name=A previews and non-live sites never counted.
export type Split<V extends string> = { version: V; measured: boolean };
const kept = new Map<string, string>();
let undrawn: string | undefined;
/** Test suites call this so a browser with no saved version gets a fixed one instead of a random draw. */
export const fixUndrawnSplits = (version: string | undefined) => { undrawn = version; };
const LIVE = ["texascemeterybrokers.com", "www.texascemeterybrokers.com", "texas-burial-beauty.lovable.app"];

/** The server and first paint always hold the first version. */
export const splitStart = <V extends string>(first: V): Split<V> => ({ version: first, measured: false });

export function drawSplit<V extends string>(key: string, versions: readonly [V, ...V[]], preview: string | null): Split<V> {
  const valid = (v: string | null | undefined): v is V => !!v && (versions as readonly string[]).includes(v);
  if (valid(preview)) return { version: preview, measured: false };
  if (typeof window === "undefined") return splitStart(versions[0]);
  // Private browsing: the draw is kept for the current visit only.
  const draw = (): V => {
    const held = kept.get(key);
    if (valid(held)) return held;
    const next = versions[Math.floor(Math.random() * versions.length)] ?? versions[0];
    kept.set(key, next);
    return next;
  };
  let version: V;
  try {
    const saved = localStorage.getItem(key);
    if (valid(saved)) version = saved;
    else if (valid(undrawn)) version = undrawn;
    else { version = draw(); localStorage.setItem(key, version); }
  } catch {
    version = draw();
  }
  return { version, measured: LIVE.includes(location.hostname) };
}
