(function () {
  "use strict";

  var preferredSpeed = 0.85;
  var bookPath = location.pathname.slice(0, location.pathname.lastIndexOf("/") + 1);
  var migrationKey = "adt-accessible-audio-speed-v3:" + bookPath;

  try {
    if (window.localStorage.getItem(migrationKey) !== String(preferredSpeed)) {
      window.localStorage.setItem("audioSpeed", JSON.stringify(preferredSpeed));
      // The shared reader uses cookies by default and localStorage when selected.
      document.cookie = "audioSpeed=" + preferredSpeed + "; path=" + bookPath + "; max-age=31536000; SameSite=Lax";
      window.localStorage.setItem(migrationKey, String(preferredSpeed));
    }
  } catch (_error) {
    // The player will use its built-in default when browser storage is unavailable.
  }
})();
