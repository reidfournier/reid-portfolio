(function () {
  var root = document.documentElement;
  var saved = localStorage.getItem("reid-theme");
  if (saved === "light") root.dataset.theme = "light";

  var toggle = document.querySelector(".theme-toggle");
  if (toggle) {
    toggle.addEventListener("click", function () {
      var light = root.dataset.theme === "light";
      if (light) {
        delete root.dataset.theme;
        localStorage.setItem("reid-theme", "dark");
        toggle.setAttribute("aria-label", "Theme: switch to light");
      } else {
        root.dataset.theme = "light";
        localStorage.setItem("reid-theme", "light");
        toggle.setAttribute("aria-label", "Theme: switch to dark");
      }
    });
  }

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hero = document.querySelector(".hero-title");
  var cue = document.querySelector(".hero > div");
  var deck = document.querySelector(".deck");
  var cards = deck ? Array.prototype.slice.call(deck.querySelectorAll(".deck-card")) : [];
  var copy = document.querySelector(".deck-copy");
  var count = document.querySelector(".deck-count");
  var bar = document.querySelector(".deck-bar span");
  var about = document.querySelector(".about");
  var aboutBody = document.querySelector(".about-body");
  var words = [];
  var active = -1;

  if (aboutBody && !reduce) {
    words = aboutBody.textContent.trim().split(/\s+/);
    aboutBody.textContent = "";
    words.forEach(function (word) {
      var span = document.createElement("span");
      span.textContent = word + " ";
      span.style.opacity = "0.16";
      aboutBody.appendChild(span);
    });
    words = Array.prototype.slice.call(aboutBody.children);
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function pad(value) {
    return String(value).padStart(2, "0");
  }

  function paint(index) {
    if (!copy || index === active) return;
    active = index;
    var card = cards[index];
    if (!card) return;
    var status = copy.querySelector("[data-status]");
    copy.classList.add("is-swap");
    window.setTimeout(function () {
      copy.querySelector("[data-year]").textContent = card.dataset.year;
      copy.querySelector("[data-title]").textContent = card.dataset.name;
      copy.querySelector("[data-line]").textContent = card.dataset.line;
      copy.querySelector("[data-open]").href = card.dataset.href;
      if (card.dataset.status) {
        status.hidden = false;
        status.textContent = card.dataset.status;
      } else {
        status.hidden = true;
        status.textContent = "";
      }
      copy.classList.remove("is-swap");
    }, 140);
    if (count) count.textContent = pad(index + 1) + " / " + pad(cards.length);
  }

  cards.forEach(function (card) {
    var inner = card.querySelector(".tilt-inner");
    if (!inner) return;
    card.addEventListener("pointermove", function (event) {
      if (!card.classList.contains("is-active") || reduce) return;
      var box = card.getBoundingClientRect();
      var nx = (event.clientX - box.left) / box.width;
      var ny = (event.clientY - box.top) / box.height;
      inner.style.transform = "rotateX(" + ((0.5 - ny) * 10) + "deg) rotateY(" + ((nx - 0.5) * 10) + "deg)";
      inner.style.setProperty("--mx", String(nx * 100));
      inner.style.setProperty("--my", String(ny * 100));
      inner.style.setProperty("--glow", "1");
    });
    card.addEventListener("pointerleave", function () {
      inner.style.transform = "none";
      inner.style.setProperty("--glow", "0");
    });
  });

  document.querySelectorAll(".tab").forEach(function (button) {
    button.addEventListener("click", function () {
      var list = document.querySelector(".index-ul");
      if (!list) return;
      document.querySelectorAll(".tab").forEach(function (other) {
        var on = other === button;
        other.classList.toggle("active", on);
        other.setAttribute("aria-selected", on ? "true" : "false");
        var line = other.querySelector(".tab-line");
        if (on && !line) {
          line = document.createElement("span");
          line.className = "tab-line";
          other.appendChild(line);
        }
        if (!on && line) line.remove();
      });
      list.dataset.show = button.dataset.tab;
    });
  });

  function onScroll() {
    var y = window.scrollY || 0;
    if (hero) {
      var fade = clamp(1 - y / 560, 0, 1);
      var lift = clamp(y / 800, 0, 1) * -170;
      hero.style.opacity = String(fade);
      hero.style.transform = "translateY(" + lift + "px)";
    }
    if (cue) cue.style.opacity = String(clamp(1 - y / 220, 0, 1));

    if (deck && cards.length && !reduce) {
      var start = deck.offsetTop;
      var end = start + deck.offsetHeight - window.innerHeight;
      var span = Math.max(1, end - start);
      var raw = clamp((y - start) / span, 0, 1);
      var t = raw * (cards.length - 1);
      var step = Math.floor(t);
      var local = clamp((t - step - 0.2) / 0.6, 0, 1);
      var eased = step + local * local * (3 - 2 * local);
      cards.forEach(function (card, index) {
        var behind = Math.max(0, index - eased);
        var passed = Math.max(0, eased - index);
        card.style.setProperty("--u", String(behind));
        card.style.setProperty("--p", String(passed));
        card.style.zIndex = String(cards.length - index);
        var gone = eased - index > 0.48 || index - eased > 2.6;
        card.style.visibility = gone ? "hidden" : "visible";
        var on = Math.round(eased) === index;
        card.classList.toggle("is-active", on);
        var link = card.querySelector(".deck-frame");
        if (link) link.tabIndex = on ? 0 : -1;
      });
      if (bar) bar.style.transform = "scaleX(" + raw + ")";
      paint(clamp(Math.round(eased), 0, cards.length - 1));
    }

    if (aboutBody && words.length) {
      var box = aboutBody.getBoundingClientRect();
      var seen = clamp((window.innerHeight * 0.92 - box.top) / Math.max(1, box.height * 0.55), 0, 1);
      words.forEach(function (word, index) {
        var mark = (index + 1) / words.length;
        var local = clamp((seen - mark + 0.2) / 0.2, 0, 1);
        word.style.opacity = String(0.16 + 0.84 * local);
      });
    }
  }

  if (cards.length) paint(0);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
})();
