// The display on the board: a short boot sequence when the page loads and when RESET is pressed
(() => {
  const screen = document.querySelector(".screen");
  const buttons = document.querySelectorAll(".reset");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const steps = [
    ["TOMWIGLEY.COM  REV 1.0", 260],
    ["CPU    DEVOPS-100", 220, "OK"],
    ["FLASH  EXPERIENCE", 160, "OK"],
    ["CARD   PROJECTS", 300, "OK"],
    ["NET    GCP AWS", 240, "OK"],
    ["Starting...", 420]
  ];
  let run = 0;
  const wait = ms => new Promise(done => setTimeout(done, ms));

  async function boot() {
    const mine = ++run, old = () => mine !== run;   // a second press starts again
    screen.querySelectorAll(".screen__boot").forEach(log => log.remove());
    screen.classList.remove("is-ready");
    const log = document.createElement("div"), bar = document.createElement("div");
    log.className = "screen__boot";
    log.setAttribute("aria-hidden", "true");
    bar.className = "screen__bar";
    screen.append(log);
    await wait(300);   // dark for a moment, as if the power had gone
    if (old()) return;
    log.append(bar);
    for (const [i, [text, ms, result]] of steps.entries()) {
      bar.before(text.padEnd(result ? 24 : 0));
      await wait(ms);
      if (old()) return;
      if (result) bar.before(Object.assign(document.createElement("b"), { textContent: result }));
      bar.before("\n");
      bar.style.backgroundSize = `${(i + 1) / steps.length * 100}% 100%`;
    }
    await wait(200);
    if (old()) return;
    log.remove();
    screen.classList.add("is-ready");
    // The panel is redrawn from the top down
    if (!calm.matches) for (const part of screen.children) part.animate([{ clipPath: "inset(0 0 100%)" }, { clipPath: "inset(0)" }], { duration: 260, easing: "steps(9)" });
  }

  const press = button => {
    button.classList.add("is-down");
    setTimeout(() => button.classList.remove("is-down"), 160);
    boot();
  };
  buttons.forEach(button => {
    button.addEventListener("click", () => press(button));
    button.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      if (!event.repeat) press(button);
    });
  });

  if (calm.matches) screen.classList.add("is-ready"); else boot();
})();
