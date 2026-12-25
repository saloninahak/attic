/* Attic's contents: a drawer that is opened stays out while its page loads,
   and is back in its place if the reader comes back. Without this file the
   drawers still come out under the pointer and the focus. */
(function () {
  "use strict";

  // Safari on iOS shows :active, a drawer held down, only where a touch is
  // listened for.
  document.addEventListener("touchstart", () => {}, { passive: true });

  const links = document.querySelectorAll(".drawer > a");
  for (const link of links) {
    link.addEventListener("click", (event) => {
      // A new tab or window leaves this page as it is.
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      link.classList.add("opening");
    });
  }

  // Coming back with the browser's Back button can show this page as it was
  // left, drawer out; put it back.
  addEventListener("pageshow", () => {
    for (const link of links) link.classList.remove("opening");
  });
})();
