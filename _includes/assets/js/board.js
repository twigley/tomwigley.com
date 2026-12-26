// Light up a part's tracks and neighbours on the home page board
document.querySelectorAll(".board").forEach(board => {
  const parts = board.querySelectorAll(".board__part");
  const tracks = board.querySelectorAll(".board__track");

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

  parts.forEach(part => part.addEventListener("pointerenter", () => light(part.dataset.part)));
  board.addEventListener("pointerleave", event => {
    // A tap leaves straight away, so keep its highlight until the next tap
    if (event.pointerType === "mouse") light(null);
  });
});
