// "See the whole painting". The buttons use the HTML command attributes, which
// open and close the <dialog> with no script at all in current browsers.
// This file fills the gaps: older browsers, and a click on the backdrop.
// (A click on the fore-edge moves through the text; see scripts/edge.js.)
{
  "use strict";

  const dialog = document.getElementById("painting");

  if (dialog) {
    const hasCommands = "command" in HTMLButtonElement.prototype;

    if (!hasCommands) {
      for (const button of document.querySelectorAll('button[commandfor="painting"]')) {
        button.addEventListener("click", () => {
          if (button.getAttribute("command") === "show-modal") dialog.showModal();
          else dialog.close();
        });
      }
    }

    // Close on a click outside the picture, for browsers without closedby="any".
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
  }
}
