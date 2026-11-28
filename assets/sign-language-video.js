(function () {
  "use strict";

  var VIDEO_SELECTOR = 'video[src*="/video/"]';
  var SIGN_LANGUAGE_LABEL = "Lugha ya alama";
  var enhancedHandles = new WeakSet();
  var scheduled = false;

  function replaceLegacyPhrase(value) {
    if (!value) return value;
    return value
      .replace(/Lugha ya ishara/g, SIGN_LANGUAGE_LABEL)
      .replace(/lugha ya ishara/g, "lugha ya alama");
  }

  function correctSignLanguageLabels() {
    Array.prototype.forEach.call(document.querySelectorAll('button[data-dock-trigger]'), function (button) {
      var hand = button.querySelector('svg.lucide-hand, svg[class*="lucide-hand"]');
      if (!hand) return;
      if (button.getAttribute("aria-label") !== SIGN_LANGUAGE_LABEL) {
        button.setAttribute("aria-label", SIGN_LANGUAGE_LABEL);
      }
      if (button.getAttribute("title") !== SIGN_LANGUAGE_LABEL) {
        button.setAttribute("title", SIGN_LANGUAGE_LABEL);
      }
      button.setAttribute("data-sign-language-toggle", "");
    });

    Array.prototype.forEach.call(document.querySelectorAll(
      '#interface-container [aria-label], #interface-container [title], ' +
      '#nav-container [aria-label], #nav-container [title], [role="tooltip"]'
    ), function (element) {
      ["aria-label", "title"].forEach(function (attribute) {
        var current = element.getAttribute(attribute);
        var corrected = replaceLegacyPhrase(current);
        if (corrected !== current) element.setAttribute(attribute, corrected);
      });
      if (element.getAttribute("role") === "tooltip") {
        var tooltipText = element.textContent.trim();
        if (/^(Lugha ya ishara|Sign language)$/i.test(tooltipText)) {
          element.textContent = SIGN_LANGUAGE_LABEL;
        }
      }
    });

    [document.getElementById("interface-container"), document.getElementById("nav-container")]
      .filter(Boolean)
      .forEach(function (root) {
        var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        var node;
        while ((node = walker.nextNode())) {
          var corrected = replaceLegacyPhrase(node.nodeValue);
          if (corrected !== node.nodeValue) node.nodeValue = corrected;
        }
      });
  }

  function viewportSize() {
    var viewport = window.visualViewport;
    var left = viewport ? viewport.offsetLeft : 0;
    var top = viewport ? viewport.offsetTop : 0;
    var width = viewport ? viewport.width : window.innerWidth;
    var bottom = top + (viewport ? viewport.height : window.innerHeight) - 76;
    var audioControls = document.querySelector("[data-reader-audio-controls]");
    if (audioControls) {
      var audioRect = audioControls.getBoundingClientRect();
      if (audioRect.height > 0 && audioRect.top > top) bottom = Math.min(bottom, audioRect.top - 12);
    }
    return {
      left: left,
      top: top,
      width: width,
      height: Math.max(44, bottom - top)
    };
  }

  function clamp(value, minimum, maximum) {
    return Math.max(minimum, Math.min(value, maximum));
  }

  function movePlayer(player, x, y) {
    var size = viewportSize();
    var width = player.offsetWidth;
    var height = player.offsetHeight;
    var nextX = clamp(x, size.left, Math.max(size.left, size.left + size.width - width));
    var nextY = clamp(y, size.top, Math.max(size.top, size.top + size.height - height));
    player.style.left = nextX + "px";
    player.style.top = nextY + "px";
    player.style.right = "auto";
    player.style.bottom = "auto";
  }

  function keepPlayerOnScreen(player) {
    window.requestAnimationFrame(function () {
      if (!player.isConnected) return;
      var size = viewportSize();
      player.style.setProperty("--sign-language-available-height", size.height + "px");
      var rect = player.getBoundingClientRect();
      var fullyVisible = rect.left >= size.left && rect.top >= size.top &&
        rect.right <= size.left + size.width && rect.bottom <= size.top + size.height;
      if (!fullyVisible) movePlayer(player, rect.left, rect.top);
    });
  }

  function enhanceHandle(handle, player) {
    if (!player || !player.querySelector("video")) return;
    handle.setAttribute("data-sign-language-drag-handle", "");
    player.setAttribute("data-sign-language-player", "");
    document.body.setAttribute("data-sign-language-active", "");

    if (enhancedHandles.has(handle)) {
      keepPlayerOnScreen(player);
      return;
    }
    enhancedHandles.add(handle);
    var drag = null;

    function start(clientX, clientY) {
      var rect = player.getBoundingClientRect();
      drag = { x: clientX - rect.left, y: clientY - rect.top };
      player.setAttribute("data-sign-language-dragging", "");
    }

    function move(clientX, clientY) {
      if (drag) movePlayer(player, clientX - drag.x, clientY - drag.y);
    }

    function finish() {
      drag = null;
      player.removeAttribute("data-sign-language-dragging");
      keepPlayerOnScreen(player);
    }

    handle.addEventListener("pointerdown", function (event) {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      start(event.clientX, event.clientY);
      if (handle.setPointerCapture) handle.setPointerCapture(event.pointerId);
      event.preventDefault();
    });
    handle.addEventListener("pointermove", function (event) {
      if (!drag) return;
      move(event.clientX, event.clientY);
      event.preventDefault();
    });
    handle.addEventListener("pointerup", function (event) {
      if (!drag) return;
      move(event.clientX, event.clientY);
      finish();
      event.preventDefault();
    });
    handle.addEventListener("pointercancel", finish);

    if (!window.PointerEvent) {
      handle.addEventListener("touchstart", function (event) {
        if (event.touches.length !== 1) return;
        start(event.touches[0].clientX, event.touches[0].clientY);
        event.preventDefault();
      }, { passive: false });
      handle.addEventListener("touchmove", function (event) {
        if (!drag || event.touches.length !== 1) return;
        move(event.touches[0].clientX, event.touches[0].clientY);
        event.preventDefault();
      }, { passive: false });
      handle.addEventListener("touchend", finish);
      handle.addEventListener("touchcancel", finish);
    }

    var video = player.querySelector("video");
    if (video) video.addEventListener("loadedmetadata", function () { keepPlayerOnScreen(player); });
    keepPlayerOnScreen(player);
  }

  function install() {
    scheduled = false;
    correctSignLanguageLabels();
    var foundPlayer = false;
    Array.prototype.forEach.call(document.querySelectorAll(VIDEO_SELECTOR), function (video) {
      var player = video.parentElement;
      if (!player || window.getComputedStyle(player).position !== "fixed") return;
      var handle = Array.prototype.find.call(player.children, function (child) {
        return child.getAttribute && child.getAttribute("role") === "button";
      });
      if (handle) {
        foundPlayer = true;
        enhanceHandle(handle, player);
      }
    });
    document.body.toggleAttribute("data-sign-language-active", foundPlayer);
  }

  function scheduleInstall() {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(install);
  }

  new MutationObserver(scheduleInstall).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["aria-label", "title"]
  });
  window.addEventListener("resize", scheduleInstall);
  window.addEventListener("orientationchange", scheduleInstall);
  if (window.visualViewport) window.visualViewport.addEventListener("resize", scheduleInstall);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", scheduleInstall, { once: true });
  } else {
    scheduleInstall();
  }
})();
