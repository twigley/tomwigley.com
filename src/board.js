// The home page board: parts light up their tracks, and the big ones open a section over the board
(() => {
  const desk = document.querySelector(".desk");
  const peek = document.querySelector(".peek");
  const sheet = document.querySelector(".sheet");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const section = id => id && document.getElementById(id);
  const visiblePart = id => [...desk.querySelectorAll(`.part[data-part="${id}"]`)].find(part => part.getClientRects().length);

  // A few lines from the section, beside the part
  const showPeek = part => {
    const from = section(part.dataset.part);
    if (!from) return;
    const lines = [...from.querySelectorAll("h3, .rows strong")];
    const list = document.createElement("ul");
    (lines.length ? lines : [...from.querySelectorAll(".rows span:first-child")]).slice(0, 5).forEach(line => {
      list.appendChild(document.createElement("li")).textContent = line.textContent;
    });
    peek.replaceChildren(list);
    peek.hidden = false;
    const box = part.getBoundingClientRect(), frame = desk.getBoundingClientRect();
    const gap = 16, width = peek.offsetWidth, height = peek.offsetHeight;
    let left, top = box.top + box.height / 2 - height / 2;
    if (box.right + gap + width < frame.right) left = box.right + gap;
    else if (box.left - gap - width > frame.left) left = box.left - gap - width;
    else {   // no room at either side
      left = box.left + box.width / 2 - width / 2;
      top = box.bottom + gap + height < frame.bottom ? box.bottom + gap : box.top - gap - height;
    }
    const within = (value, room) => Math.max(0, Math.min(value, room));
    peek.style.left = `${within(left - frame.left, frame.width - width)}px`;
    peek.style.top = `${within(top - frame.top, frame.height - height)}px`;
  };

  // The preview waits a moment before it goes, so the mouse can reach it
  let leaving = 0, darken = () => {};
  const hidePeek = () => { clearTimeout(leaving); peek.hidden = true; };
  const hidePeekSoon = () => { clearTimeout(leaving); leaving = setTimeout(hidePeek, 250); };
  peek.addEventListener("pointerenter", () => clearTimeout(leaving));
  peek.addEventListener("pointerleave", event => {
    hidePeekSoon();
    if (!event.relatedTarget?.closest?.(".board")) darken();
  });
  document.addEventListener("keydown", event => { if (event.key === "Escape") hidePeek(); });

  desk.querySelectorAll(".board").forEach(board => {
    const parts = board.querySelectorAll(".part");
    const tracks = board.querySelectorAll(".net");

    const light = id => {
      const linked = new Set([id]);
      tracks.forEach(track => {
        const { from, to } = track.dataset;
        const on = from === id || to === id;
        track.classList.toggle("is-on", on);
        if (on) linked.add(from).add(to);
      });
      parts.forEach(part => part.classList.toggle("is-on", Boolean(id) && linked.has(part.dataset.part)));
    };

    parts.forEach(part => {
      const enter = event => {
        light(part.dataset.part);
        darken = () => light(null);
        hidePeek();
        if (event.pointerType !== "touch") showPeek(part);
      };
      part.addEventListener("pointerenter", enter);
      part.addEventListener("focus", () => { if (part.matches(":focus-visible")) enter({}); });
      part.addEventListener("blur", hidePeek);
      part.addEventListener("pointerleave", hidePeekSoon);
    });
    board.addEventListener("pointerleave", event => {
      // A tap leaves straight away, so keep its highlight until the next tap
      if (event.pointerType === "mouse" && !peek.contains(event.relatedTarget)) light(null);
    });
  });

  // The address decides what is open, so links, the back button and bookmarks all work
  let openedHere = false, current = null, moving = null;

  const grow = (id, closing) => {
    const part = visiblePart(id);
    if (!part || calm.matches) return null;
    const a = part.getBoundingClientRect(), b = sheet.getBoundingClientRect();
    const small = {
      transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.width / b.width}, ${a.height / b.height})`,
      opacity: 0.2
    };
    const frames = [small, { transform: "none", opacity: 1 }];
    return sheet.animate(closing ? frames.reverse() : frames, { duration: closing ? 180 : 320, easing: "cubic-bezier(.2, .8, .2, 1)" });
  };

  const home = document.querySelector(".sections");
  const putBack = () => { if (current) home.append(current); current = null; };

  const sync = () => {
    const next = section(location.hash.slice(1));
    const wanted = next && next.matches(".section") ? next : null;
    if (wanted === current) return;
    if (moving) { moving.onfinish = null; moving.cancel(); moving = null; }
    hidePeek();
    if (!wanted) {
      const done = () => { moving = null; sheet.close(); putBack(); };
      moving = grow(current.id, true);
      if (moving) moving.onfinish = done; else done();
      return;
    }
    putBack();
    current = wanted;
    sheet.append(wanted);
    sheet.setAttribute("aria-label", wanted.querySelector("h2").textContent);
    if (!sheet.open) { sheet.showModal(); grow(wanted.id); }
    sheet.scrollTop = 0;
  };

  const close = () => {
    if (openedHere) { openedHere = false; history.back(); }
    else { history.replaceState(null, "", location.pathname); sync(); }
  };

  document.addEventListener("click", event => {
    const link = event.target.closest("a[href*='#']");
    if (link && !current) openedHere = true;
  });
  sheet.querySelector(".sheet__close").addEventListener("click", close);
  sheet.addEventListener("cancel", event => { event.preventDefault(); close(); });
  sheet.addEventListener("click", event => { if (event.target === sheet) close(); });
  // Browsers close the dialog themselves on a second Escape
  sheet.addEventListener("close", () => {
    if (!current || sheet.open) return;
    openedHere = false;
    history.replaceState(null, "", location.pathname);
    putBack();
  });
  addEventListener("hashchange", sync);
  addEventListener("popstate", sync);
  sync();
})();
