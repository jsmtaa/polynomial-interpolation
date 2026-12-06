// Creates the one global object every other script attaches to (D-018).
// globalThis instead of window so the same file also runs in Node for the tests.
(function () {
  'use strict';
  globalThis.PCF = globalThis.PCF || {};
})();
