const $ = (s, p = document) => p.querySelector(s);
const $$ = (s, p = document) => [...p.querySelectorAll(s)];
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
document.documentElement.classList.add("js");

// Menu sur téléphone
const bouton = $(".menu");
const nav = $("#navigation");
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

// Nom : chaque lettre monte à son tour
let rang = 0;
for (const mot of $$(".mot")) {
  mot.replaceChildren(...[...mot.textContent].map((l) => {
    const s = document.createElement("span");
    s.className = "lettre";
    s.textContent = l;
    s.style.setProperty("--i", rang++);
    return s;
  }));
}

// Apparition des blocs situés sous l'écran de départ
if (!calme) {
  const obs = new IntersectionObserver((entrees) => {
    for (const { isIntersecting, boundingClientRect, target } of entrees) {
      if (isIntersecting || boundingClientRect.bottom < 0) { target.classList.remove("attend"); obs.unobserve(target); }
    }
  }, { rootMargin: "0px 0px -32px 0px" });
  for (const el of $$("h2, .detail article, .phare, .grille article, .groupes li, .contact dl > div")) {
    if (el.getBoundingClientRect().top < innerHeight) continue;
    el.style.setProperty("--i", el.tagName === "H2" ? 0 : [...el.parentElement.children].indexOf(el) % (el.matches(".grille article") ? 2 : 9));
    el.classList.add("attend");
    el.offsetWidth; // fige l'état de départ avant d'activer la transition
    el.classList.add("apparait");
    obs.observe(el);
  }
}

// Bus sur la ligne, barre d'avancement et section active
const trajet = $(".trajet"), bus = $(".bus"), etapes = $$(".ligne li");
const vertical = matchMedia("(max-width: 48rem)");
const liens = $$("a", nav), sections = liens.map((a) => $(a.hash));
let position = calme ? 1 : 0, cible = position, boucle = 0;

function placer() {
  const n = etapes.length - 2; // le bus s'arrête au poste actuel
  const t = position * n, i = Math.min(Math.floor(t), n - 1), r = t - i;
  const v = vertical.matches, cle = v ? "offsetTop" : "offsetLeft";
  const d = etapes[i][cle] + (etapes[i + 1][cle] - etapes[i][cle]) * r + 17;
  bus.style.setProperty("--x", (v ? 17 : d) - 34 + "px");
  bus.style.setProperty("--y", (v ? d - 1 : 17) - 17 + "px");
  bus.style.setProperty("--r", v ? "90deg" : "0deg");
  etapes.forEach((e, k) => {
    e.style.setProperty("--f", Math.max(0, Math.min(1, t - k)));
    e.classList.toggle("passe", t >= k - 0.04 || (k > n && position > 0.98));
  });
}
function avancer() {
  const ecart = cible - position;
  position = Math.abs(ecart) < 0.0005 ? cible : position + ecart * 0.09;
  placer();
  boucle = position === cible ? 0 : requestAnimationFrame(avancer);
}
function defilement() {
  const total = document.documentElement.scrollHeight - innerHeight;
  document.documentElement.style.setProperty("--lu", total > 0 ? Math.min(1, scrollY / total) : 0);
  if (!calme) {
    const b = trajet.getBoundingClientRect(), v = vertical.matches;
    const depart = innerHeight * 0.82, course = v ? b.height * 0.8 + innerHeight * 0.15 : innerHeight * 0.5;
    cible = Math.max(0, Math.min(1, (depart - b.top) / course));
    if (!boucle && cible !== position) boucle = requestAnimationFrame(avancer);
  }
  let actif = -1;
  sections.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * 0.4) actif = i; });
  if (total - scrollY < 4) actif = sections.length - 1;
  liens.forEach((a, i) => {
    a.classList.toggle("ici", i === actif);
    if (i === actif) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
  });
}
document.documentElement.classList.toggle("anime", !calme);
placer();
defilement();
addEventListener("scroll", defilement, { passive: true });
addEventListener("resize", () => { placer(); defilement(); });

// Plan de sièges : les places se vendent, puis le visiteur peut réserver
const sieges = $$(".sieges rect"), vendus = $(".vendus");
const compter = () => { vendus.textContent = sieges.filter((s) => !s.classList.contains("libre")).length; };
$(".sieges").addEventListener("click", (e) => {
  if (e.target.matches("rect")) { e.target.classList.toggle("libre"); compter(); }
});
if (!calme) {
  const aVendre = sieges.filter((s) => !s.classList.contains("libre")).sort(() => Math.random() - 0.5);
  aVendre.forEach((s) => s.classList.add("libre"));
  compter();
  new IntersectionObserver(([e], o) => {
    if (!e.isIntersecting) return;
    o.disconnect();
    aVendre.forEach((s, i) => setTimeout(() => { s.classList.remove("libre"); compter(); }, 500 + i * 70));
  }, { threshold: 0.4 }).observe($(".plan"));
}

// Scènes des projets : actives seulement quand elles sont visibles
const scenes = new IntersectionObserver((entrees) => {
  for (const { isIntersecting, target } of entrees) {
    target.classList.toggle("pause", !isIntersecting);
    if (isIntersecting) target.unpauseAnimations(); else target.pauseAnimations();
  }
});
for (const s of $$(".scene")) {
  if (calme) { s.setCurrentTime(2); s.pauseAnimations(); } else scenes.observe(s);
}
const numero = $(".numero");
let ticket = 42;
$(".file").addEventListener("animationiteration", (e) => {
  if (e.target !== e.currentTarget) return;
  ticket = ticket >= 99 ? 1 : ticket + 1;
  numero.textContent = "A " + String(ticket).padStart(3, "0");
  numero.classList.remove("change");
  numero.getBoundingClientRect();
  numero.classList.add("change");
});

// Copier l'adresse e-mail
const copier = $(".copier");
copier.addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(copier.dataset.texte); copier.textContent = "Adresse copiée"; }
  catch { copier.textContent = copier.dataset.texte; }
  setTimeout(() => { copier.textContent = "Copier l’adresse"; }, 2500);
});
