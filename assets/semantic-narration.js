(function () {
  "use strict";
  var transcript = document.querySelector("[data-page-narration]");
  if (!transcript) return;
  var root = document.querySelector(".page-inner");
  // Give prose pages the same stable word targets as the positioned lesson pages.
  if (root && !root.querySelector(".semantic-word")) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    var nodes = [];
    while (walker.nextNode()) {
      if (walker.currentNode.textContent.trim() && !walker.currentNode.parentElement.closest("script,style,.sr-only")) nodes.push(walker.currentNode);
    }
    nodes.forEach(function (node) {
      var fragment = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach(function (part) {
        if (!part.trim()) fragment.appendChild(document.createTextNode(part));
        else {
          var word = document.createElement("span");
          word.className = "semantic-word";
          word.textContent = part;
          fragment.appendChild(word);
        }
      });
      node.replaceWith(fragment);
    });
  }
  var targets = root ? Array.from(root.querySelectorAll(".semantic-word")) : [];
  var active = null;
  var mapping = [];
  var page = document.querySelector('meta[name="page-section-id"]').content;
  function sync() {
    var cue = transcript.querySelector('[data-word-index].bg-yellow-300');
    var next = cue ? targets[mapping[Number(cue.dataset.wordIndex)]] : null;
    if (active === next) return;
    if (active) active.classList.remove("pdf-word-active");
    active = next || null;
    if (active) active.classList.add("pdf-word-active");
  }
  fetch("./content/narration-targets.json?v=3").then(function (r) { return r.json(); }).then(function (data) {
    var entry = data[page];
    if (!entry) return;
    mapping = entry.wordTargets;
    document.documentElement.dataset.readerVoice = entry.voice;
    sync();
  });
  new MutationObserver(sync).observe(transcript, { subtree: true, attributes: true, childList: true, attributeFilter: ["class"] });
})();
