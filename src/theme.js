// Light and dark switch. The starting theme is set in the page head, before anything is drawn.
document.querySelector(".top__theme").addEventListener("click", () => {
  localStorage.setItem("theme", document.documentElement.classList.toggle("dark") ? "dark" : "light");
});

