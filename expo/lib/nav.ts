import { router } from "expo-router";

/** Back to where you came from. A screen opened cold (after a reload or from a link) has nowhere to go back to, so it returns to the home screen: no screen is ever a dead end. */
export const goBack = () => {
  if (router.canGoBack()) router.back();
  else router.replace("/");
};
