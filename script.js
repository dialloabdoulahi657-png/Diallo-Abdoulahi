// Menu sur téléphone
document.documentElement.classList.add("js");
const bouton = document.querySelector(".menu");
const nav = document.querySelector("#navigation");

function basculer(ouvert) {
  nav.classList.toggle("ouvert", ouvert);
  bouton.setAttribute("aria-expanded", String(ouvert));
  bouton.textContent = ouvert ? "Fermer" : "Menu";
}

bouton.addEventListener("click", () => basculer(!nav.classList.contains("ouvert")));
nav.addEventListener("click", (e) => { if (e.target.closest("a")) basculer(false); });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav.classList.contains("ouvert")) { basculer(false); bouton.focus(); }
});
