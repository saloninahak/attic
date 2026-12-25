/* Attic's contents: choosing a drawer pulls it all the way out, and only
   then does its page open, the drawer carrying on towards you as the page
   changes (tokens.css). Coming back, it is in its place again. Without this
   file the drawers still come out under the pointer and the focus, and the
   links simply go. */
(function () {
  "use strict";

  // How long the pull takes before the page opens, in ms: a little less
  // than the pull itself (attic.css), so the change of page carries it on.
  const PULL_MS = 380;
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  // Safari on iOS shows :active, a drawer held down, only where a touch is
  // listened for.
  document.addEventListener("touchstart", () => {}, { passive: true });

  const links = document.querySelectorAll(".drawer > a");
  for (const link of links) {
    link.addEventListener("click", (event) => {
      // A new tab or window leaves this page as it is.
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (link.classList.contains("pulled")) {
        event.preventDefault(); // already on its way
        return;
      }
      link.classList.add("pulled");
      // With reduced motion the page simply opens.
      if (still.matches) return;
      event.preventDefault();
      setTimeout(() => location.assign(link.href), PULL_MS);
    });
  }

  // Coming back with the browser's Back button can show this page as it was
  // left, drawer out; it slides back into its place.
  addEventListener("pageshow", () => {
    for (const link of links) link.classList.remove("pulled");
  });
})();
