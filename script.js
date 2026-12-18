/* ==========================================================
   Docteur 3B — script du site (JavaScript natif, sans dépendance)
   ========================================================== */

/* ----------------------------------------------------------
   1. RÉSEAUX SOCIAUX
   Renseignez l'adresse officielle entre les guillemets pour
   activer un lien. Laissé vide, le réseau reste affiché
   mais inactif (« bientôt »).
   ---------------------------------------------------------- */
const RESEAUX = {
  youtube: "",
  linkedin: ""
};
/* Facebook, Instagram et YouTube sont déjà actifs dans le pied de page de chaque page HTML.
   Un réseau renseigné ci-dessus apparaît automatiquement, dans un nouvel onglet. */

/* ----------------------------------------------------------
   2. GÉNÉRIQUE AUDIO
   Déposez le fichier dans assets/audio/ sous ce nom.
   Il ne se lance JAMAIS automatiquement.
   ---------------------------------------------------------- */
const GENERIQUE = "assets/audio/generique.mp3";

/* ---------------------------------------------------------- */

const SERIES = {
  "soignants": "Côté soignants",
  "patients-proches": "Côté patients et proches"
};
const SITE = "https://docteur3b.fr/";

document.documentElement.classList.add("js");

document.addEventListener("DOMContentLoaded", () => {
  initNavigation();
  initReseaux();
  initGenerique();
  document.querySelectorAll("[data-videos]").forEach(initVideos);
});

/* ---------- Navigation mobile ---------- */
function initNavigation() {
  const nav = document.querySelector(".nav");
  const bouton = document.querySelector(".nav__bouton");
  if (!nav || !bouton) return;
  const fermer = () => {
    nav.classList.remove("nav--ouverte");
    bouton.setAttribute("aria-expanded", "false");
  };
  bouton.addEventListener("click", () => {
    const ouvert = nav.classList.toggle("nav--ouverte");
    bouton.setAttribute("aria-expanded", String(ouvert));
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("nav--ouverte")) { fermer(); bouton.focus(); }
  });
}

/* ---------- Réseaux sociaux ---------- */
function initReseaux() {
  document.querySelectorAll("[data-reseau]").forEach((el) => {
    const url = (RESEAUX[el.dataset.reseau] || "").trim();
    if (!/^https:\/\//.test(url)) return;
    const a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer me";
    a.textContent = el.textContent;
    const cache = document.createElement("span");
    cache.className = "visuellement-cache";
    cache.textContent = " (nouvel onglet)";
    a.append(cache);
    const li = el.closest("li");
    el.replaceWith(a);
    if (li) li.hidden = false;
  });
}

/* ---------- Générique (lecture uniquement à la demande) ---------- */
function initGenerique() {
  const bouton = document.querySelector("[data-generique]");
  if (!bouton) return;
  const note = document.querySelector(".generique__note");
  /* Le bouton reste masqué tant que le fichier du générique n'est pas en ligne */
  fetch(GENERIQUE, { method: "HEAD", cache: "no-cache" })
    .then((r) => {
      if (!r.ok) return;
      bouton.hidden = false;
      if (note) note.hidden = false;
    })
    .catch(() => {});
  const libelle = bouton.querySelector(".generique__libelle");
  let audio = null;

  const etat = (lecture) => {
    bouton.setAttribute("aria-pressed", String(lecture));
    if (libelle) libelle.textContent = lecture ? "Arrêter le générique" : "Écouter le générique";
  };

  bouton.addEventListener("click", () => {
    if (!audio) {
      audio = new Audio(GENERIQUE);
      audio.preload = "auto";
      audio.addEventListener("ended", () => etat(false));
      audio.addEventListener("error", () => {
        etat(false);
        if (note) note.textContent = "Le générique sera disponible très prochainement.";
      });
    }
    if (audio.paused) {
      audio.currentTime = 0;
      audio.play().then(() => etat(true)).catch(() => {
        etat(false);
        if (note) note.textContent = "Le générique sera disponible très prochainement.";
      });
    } else {
      audio.pause();
      etat(false);
    }
  });
}

/* ---------- Vidéos ---------- */
let videosPromesse = null;
function chargerVideos() {
  if (!videosPromesse) {
    videosPromesse = fetch("videos.json", { cache: "no-cache" })
      .then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then((data) => {
        const liste = Array.isArray(data) ? data : (data.videos || []);
        const aujourdhui = new Date().toISOString().slice(0, 10);
        return liste
          .filter((v) => v && v.titre && v.publie !== false && (!v.date || v.date <= aujourdhui))
          .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
      });
  }
  return videosPromesse;
}

function initVideos(bloc) {
  const serieFixe = bloc.dataset.serie || "";
  const limite = parseInt(bloc.dataset.limite || "0", 10);
  const avecFiltres = bloc.hasAttribute("data-filtres");
  const avecDonnees = bloc.hasAttribute("data-donnees-structurees");
  const zone = bloc.querySelector(".videos-zone");
  const annonce = bloc.querySelector("[data-annonce]");
  const etat = { serie: serieFixe || "toutes", categorie: "" };

  chargerVideos().then((toutes) => {
    let base = serieFixe ? toutes.filter((v) => v.serie === serieFixe) : toutes;

    if (avecFiltres) construireFiltres(bloc, base, etat, () => afficher());
    afficher();

    if (avecDonnees && base.length) injecterDonneesStructurees(base);

    function afficher() {
      let liste = base;
      if (etat.serie !== "toutes") liste = liste.filter((v) => v.serie === etat.serie);
      if (etat.categorie) liste = liste.filter((v) => v.categorie === etat.categorie);
      if (limite > 0) liste = liste.slice(0, limite);

      zone.replaceChildren();
      if (!liste.length) {
        zone.append(etatVide(base.length === 0));
      } else {
        const ul = document.createElement("ul");
        ul.className = "videos";
        liste.forEach((v) => ul.append(carteVideo(v)));
        zone.append(ul);
      }
      if (annonce && avecFiltres) {
        annonce.textContent = liste.length
          ? `${liste.length} vidéo${liste.length > 1 ? "s" : ""} affichée${liste.length > 1 ? "s" : ""}.`
          : "Aucune vidéo pour ce choix.";
      }
    }
  }).catch(() => {
    zone.replaceChildren(etatErreur());
  });
}

function construireFiltres(bloc, base, etat, rafraichir) {
  const boutons = bloc.querySelectorAll(".filtre");
  boutons.forEach((b) => {
    b.addEventListener("click", () => {
      etat.serie = b.dataset.serieFiltre;
      boutons.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      rafraichir();
    });
  });
  const select = bloc.querySelector("select[data-categorie]");
  if (select) {
    const categories = [...new Set(base.map((v) => v.categorie).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr"));
    if (categories.length < 2) {
      select.closest(".filtres__categorie").hidden = true;
    } else {
      categories.forEach((c) => {
        const o = document.createElement("option");
        o.value = c; o.textContent = c;
        select.append(o);
      });
      select.addEventListener("change", () => { etat.categorie = select.value; rafraichir(); });
    }
  }
}

function etatVide(aucunePublication) {
  const div = document.createElement("div");
  div.className = "etat-vide";
  div.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/></svg>';
  const p = document.createElement("p");
  p.className = "etat-vide__titre";
  p.textContent = aucunePublication ? "Les premières vidéos arrivent bientôt." : "Aucune vidéo dans cette sélection pour le moment.";
  div.append(p);
  return div;
}

function etatErreur() {
  const div = document.createElement("div");
  div.className = "etat-vide etat-vide--erreur";
  div.setAttribute("role", "status");
  const p = document.createElement("p");
  p.className = "etat-vide__titre";
  p.textContent = "La liste des vidéos n’a pas pu être chargée.";
  const p2 = document.createElement("p");
  p2.textContent = "Merci de réessayer dans quelques instants.";
  div.append(p, p2);
  return div;
}

function formaterDate(iso) {
  if (!iso) return "";
  const d = new Date(iso + "T12:00:00");
  if (isNaN(d)) return "";
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

function dureeIso(duree) {
  // « 1:30 » → PT1M30S ; « 45 » → PT45S
  if (!duree) return undefined;
  const p = String(duree).split(":").map((n) => parseInt(n, 10) || 0);
  const [h, m, s] = p.length === 3 ? p : p.length === 2 ? [0, p[0], p[1]] : [0, 0, p[0]];
  return "PT" + (h ? h + "H" : "") + (m ? m + "M" : "") + s + "S";
}

function idYoutube(v) {
  if (v.youtube && /^[\w-]{6,20}$/.test(v.youtube)) return v.youtube;
  return "";
}

function carteVideo(v) {
  const li = document.createElement("li");
  li.className = "video";
  const id = idYoutube(v);

  /* Média : miniature locale + lecture sur action du visiteur */
  const media = document.createElement("div");
  media.className = "video__media";
  if (v.miniature) {
    const img = document.createElement("img");
    img.src = v.miniature;
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    img.width = 640; img.height = 360;
    media.append(img);
  } else {
    const vide = document.createElement("div");
    vide.className = "video__vignette-vide";
    vide.setAttribute("aria-hidden", "true");
    vide.textContent = "3B";
    media.append(vide);
  }
  if (v.duree) {
    const d = document.createElement("span");
    d.className = "video__duree";
    d.textContent = v.duree;
    media.append(d);
  }
  if (id) {
    const lecture = document.createElement("button");
    lecture.type = "button";
    lecture.className = "video__lecture";
    lecture.setAttribute("aria-label", "Lire la vidéo : " + v.titre);
    lecture.innerHTML = '<span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg></span>';
    lecture.addEventListener("click", () => {
      const iframe = document.createElement("iframe");
      iframe.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?autoplay=1&rel=0";
      iframe.title = v.titre;
      iframe.allow = "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen";
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      iframe.allowFullscreen = true;
      media.replaceChildren(iframe);
      iframe.focus();
    });
    media.append(lecture);
  }
  li.append(media);

  /* Texte */
  const corps = document.createElement("div");
  corps.className = "video__corps";

  const meta = document.createElement("p");
  meta.className = "video__meta";
  meta.style.margin = "0";
  if (v.serie && SERIES[v.serie]) {
    const b = document.createElement("span");
    b.className = "badge badge--" + v.serie;
    b.textContent = SERIES[v.serie];
    meta.append(b);
  }
  if (v.categorie) { const c = document.createElement("span"); c.textContent = v.categorie; meta.append(c); }
  if (v.date) {
    const t = document.createElement("time");
    t.dateTime = v.date;
    t.textContent = formaterDate(v.date);
    meta.append(t);
  }
  corps.append(meta);

  const h = document.createElement("h3");
  h.className = "video__titre";
  h.textContent = v.titre;
  corps.append(h);

  if (v.description) {
    const p = document.createElement("p");
    p.className = "video__description";
    p.textContent = v.description;
    corps.append(p);
  }

  if (Array.isArray(v.references) && v.references.length) {
    const det = document.createElement("details");
    const sum = document.createElement("summary");
    sum.textContent = "Références (" + v.references.length + ")";
    const ul = document.createElement("ul");
    v.references.forEach((r) => {
      const item = document.createElement("li");
      const texte = typeof r === "string" ? r : (r.texte || r.url || "");
      const url = typeof r === "object" && r.url && /^https:\/\//.test(r.url) ? r.url : "";
      if (url) {
        const a = document.createElement("a");
        a.href = url; a.rel = "noopener"; a.textContent = texte;
        item.append(a);
      } else {
        item.textContent = texte;
      }
      ul.append(item);
    });
    det.append(sum, ul);
    corps.append(det);
  }

  const lienExterne = id ? "https://www.youtube.com/watch?v=" + id : (v.lien && /^https:\/\//.test(v.lien) ? v.lien : "");
  if (lienExterne) {
    const liens = document.createElement("p");
    liens.className = "video__liens";
    liens.style.margin = "0";
    const a = document.createElement("a");
    a.href = lienExterne;
    a.rel = "noopener";
    a.textContent = id ? "Voir sur YouTube" : "Voir la vidéo";
    liens.append(a);
    corps.append(liens);
  }

  li.append(corps);
  return li;
}

/* Données structurées VideoObject, générées uniquement pour les vidéos réellement publiées */
function injecterDonneesStructurees(liste) {
  const items = liste.filter((v) => idYoutube(v) && v.date).map((v) => {
    const o = {
      "@type": "VideoObject",
      "name": v.titre,
      "description": v.description || v.titre,
      "uploadDate": v.date,
      "embedUrl": "https://www.youtube-nocookie.com/embed/" + idYoutube(v),
      "contentUrl": "https://www.youtube.com/watch?v=" + idYoutube(v),
      "inLanguage": "fr"
    };
    const iso = dureeIso(v.duree);
    if (iso) o.duration = iso;
    o.thumbnailUrl = v.miniature ? new URL(v.miniature, SITE).href : SITE + "assets/img/og-docteur3b.jpg";
    return o;
  });
  if (!items.length) return;
  const s = document.createElement("script");
  s.type = "application/ld+json";
  s.textContent = JSON.stringify({ "@context": "https://schema.org", "@graph": items });
  document.head.append(s);
}
