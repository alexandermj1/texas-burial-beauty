import { Redirect, useLocalSearchParams } from "expo-router";

/** The conversation now lives on the Ask tab; older links land there. */
export default function Chat() {
  const { q } = useLocalSearchParams<{ q?: string }>();
  return <Redirect href={{ pathname: "/ask", params: q ? { q, n: "link" } : {} }} />;
}
