(function () {
  "use strict";

  var VIDEO_SELECTOR = 'video[src*="/video/"]';
  var enhancedPlayers = new WeakSet();
  var scheduled = false;

  function ensureDock() {
    var dock = document.querySelector("[data-sign-language-dock]");
    if (dock) return dock;

    dock = document.createElement("aside");
    dock.setAttribute("data-sign-language-dock", "");
    dock.setAttribute("aria-label", "Video ya lugha ya alama");
    var content = document.querySelector("main");
    if (content) content.insertAdjacentElement("afterend", dock);
    else document.body.insertBefore(dock, document.body.firstChild);
    return dock;
  }

  function availableHeight() {
    var viewport = window.visualViewport;
    var top = (viewport ? viewport.offsetTop : 0) + 16;
    var viewportBottom = (viewport ? viewport.offsetTop + viewport.height : window.innerHeight) - 76;
    var controls = document.querySelector("[data-reader-audio-controls]");
    if (controls) {
      var controlsRect = controls.getBoundingClientRect();
      if (controlsRect.height > 0 && controlsRect.top > top) {
        viewportBottom = Math.min(viewportBottom, controlsRect.top - 12);
      }
    }
    return Math.max(44, viewportBottom - top);
  }

  function sizePlayer(player) {
    window.requestAnimationFrame(function () {
      if (!player.isConnected) return;
      player.style.setProperty("--sign-language-available-height", availableHeight() + "px");
    });
  }

  function dockPlayer(player) {
    var dock = ensureDock();
    if (player.parentElement !== dock) dock.appendChild(player);
    player.setAttribute("data-sign-language-player", "");
    document.body.setAttribute("data-sign-language-active", "");
    dock.hidden = false;

    var handle = Array.prototype.find.call(player.children, function (child) {
      return child.getAttribute && child.getAttribute("role") === "button";
    });
    if (handle) handle.setAttribute("data-sign-language-drag-handle", "");

    if (!enhancedPlayers.has(player)) {
      enhancedPlayers.add(player);
      var video = player.querySelector("video");
      if (video) video.addEventListener("loadedmetadata", function () { sizePlayer(player); });
    }
    sizePlayer(player);
  }

  function syncDockState() {
    var dock = document.querySelector("[data-sign-language-dock]");
    var hasPlayer = !!(dock && dock.querySelector("[data-sign-language-player]"));
    document.body.toggleAttribute("data-sign-language-active", hasPlayer);
    if (dock) dock.hidden = !hasPlayer;
  }

  function install() {
    scheduled = false;
    Array.prototype.forEach.call(document.querySelectorAll(VIDEO_SELECTOR), function (video) {
      var player = video.parentElement;
      if (!player) return;
      if (!player.hasAttribute("data-sign-language-player") && window.getComputedStyle(player).position !== "fixed") return;
      dockPlayer(player);
    });
    syncDockState();
  }

  function scheduleInstall() {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(install);
  }

  new MutationObserver(scheduleInstall).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener("resize", scheduleInstall);
  window.addEventListener("orientationchange", scheduleInstall);
  if (window.visualViewport) window.visualViewport.addEventListener("resize", scheduleInstall);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", scheduleInstall, { once: true });
  } else {
    scheduleInstall();
  }
})();
