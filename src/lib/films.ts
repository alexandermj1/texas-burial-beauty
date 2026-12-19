/** Pauses every other film on the page, so two never play over each other. */
export const pauseOtherFilms = (playing: HTMLVideoElement) => {
  document.querySelectorAll("video").forEach((v) => {
    if (v !== playing && !v.paused && !v.loop) v.pause();
  });
};
