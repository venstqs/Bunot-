/**
 * Runs before anything else on the page. Nothing compiles it and old TVs have to understand it, so
 * it stays plain old JavaScript.
 */
export const earlyScript = `(function (w, root) {
  // Big text goes on before the first paint, so the page does not jump.
  try { root.dataset.elder = localStorage.getItem("bunot:elder-mode") === "true"; } catch (e) {}

  // What the browser on a 2020 TV (Chrome 68) is missing. The first is for Next's own script further
  // down the page; the files that may run before this one are handled by scripts/after-build.mjs.
  function add(on, name, value) {
    if (!on[name]) Object.defineProperty(on, name, { value: value, writable: true, configurable: true });
  }
  add(w, "globalThis", w);
  add(w, "queueMicrotask", function (run) { Promise.resolve().then(run); });
  add(Object, "fromEntries", function (pairs) {
    var all = {};
    Array.from(pairs).forEach(function (pair) { all[pair[0]] = pair[1]; });
    return all;
  });
  add(Array.prototype, "flat", function () { return [].concat.apply([], this); });
  add(Array.prototype, "flatMap", function (each) { return [].concat.apply([], this.map(each)); });

  // Anything older never starts. The app sets data-ready as soon as it runs.
  function check() {
    var note = document.getElementById("too-old");
    if (note && !root.dataset.ready) note.hidden = false;
  }
  setTimeout(check, 12000);
  w.addEventListener("error", function () { setTimeout(check, 2000); });
})(window, document.documentElement);`;
