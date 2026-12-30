// Let the browser select the next radio. Only correct the remaining overlap.
const summary = byId("download").parentElement;
let lastView;
function showControl() {
  const control = document.activeElement;
  if (!control?.matches("#options input, #download")) return;
  const box = control.getBoundingClientRect();
  const limit = !summary.contains(control) && getComputedStyle(summary).position === "fixed"
    ? summary.getBoundingClientRect().top : document.documentElement.clientHeight;
  const offset = box.top < 10
    ? Math.floor(box.top - 10) : Math.max(0, Math.ceil(box.bottom + 10 - limit));
  if (offset) window.scrollBy(0, offset);
  lastView = { width: innerWidth, height: innerHeight, y: scrollY };
}

// Do not move a partly visible target between pointer press and release.
document.addEventListener("focusin", event => {
  if (event.target.matches(":focus-visible")) requestAnimationFrame(showControl);
});
document.addEventListener("click", event => {
  if (event.target.closest("#options input, #download")) requestAnimationFrame(showControl);
});
document.addEventListener("keydown", ({ key, target }) => {
  const radio = target.matches("#options input") && (key.startsWith("Arrow") || key === " ");
  if (radio || (key === "Enter" && target.matches("#download"))) requestAnimationFrame(showControl);
});

// Keep a reader’s scroll position, even while the fixed download has focus.
window.addEventListener("scroll", () => {
  if (lastView?.width === innerWidth && lastView.height === innerHeight && lastView.y !== scrollY) {
    lastView = null;
  }
});
window.addEventListener("resize", () => {
  if (lastView) requestAnimationFrame(showControl);
});
