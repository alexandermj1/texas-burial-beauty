import { createElement } from "react";

/** Quick view: the signing page inside the app's own screen. */
export function SignFrame({ url }: { url: string }) {
  return createElement("iframe", { src: url, title: "Purchase agreement", style: { flex: 1, width: "100%", height: "100%", border: 0, backgroundColor: "#fff" } });
}
export const signFrameAvailable = true;
