/* =========================================================
   CONFIGURATION : à compléter avant la mise en ligne
   ========================================================= */
const CONFIG = {
  email: "cotivalerie@hotmail.com",  // adresse qui reçoit les messages du formulaire
  adresseCarte: "7 rue Lyautey, 75016 Paris",
  acces: "Métro 6 et 9 · Bus 22 et 32 · RER C",
  tarifBilan: "125 à 155 €",
  tarifSeance: "50 €",
  // Facultatif : clé Web3Forms (https://web3forms.com). Si elle est vide, le formulaire utilise FormSubmit.
  web3formsKey: "",
  // Bouton « Voir mes ajouts » : mettre false pour la version finale
  relecture: true
};

(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  /* ---- Tarifs et accès depuis CONFIG ---- */
  $$("[data-cfg]").forEach(el => {
    const v = (CONFIG[el.dataset.cfg] || "").trim();
    if (v) { el.textContent = v; el.removeAttribute("data-todo"); }
    else if (el.dataset.todo) el.classList.add("todo");
  });
  const yr = $("#year"); if (yr) yr.textContent = new Date().getFullYear();

  /* ---- Menu mobile ---- */
  const nav = $("#nav"), burger = $("#burger");
  burger.addEventListener("click", () => burger.setAttribute("aria-expanded", String(nav.classList.toggle("open"))));

  /* ---- Sommaire de page ---- */
  $$("[data-goto]").forEach(b => b.addEventListener("click", () => {
    const t = document.getElementById(b.dataset.goto);
    if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
  }));

  /* ---- Onglets des exemples ---- */
  const tabs = $$('[role="tab"]');
  function selectTab(t) {
    tabs.forEach(x => { const on = x === t; x.setAttribute("aria-selected", String(on)); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute("aria-controls")).hidden = !on; });
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => selectTab(t));
    t.addEventListener("keydown", e => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const n = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
      selectTab(n); n.focus();
    });
  });

  /* ---- Agrandissement des écritures ---- */
  const lb = $("#lightbox"), lbImg = $("#lb-img"), lbCap = $("#lb-cap");
  let lastFocus = null;
  $$(".zoom").forEach(b => b.addEventListener("click", () => {
    lastFocus = b; lbImg.src = b.dataset.full; lbImg.alt = b.querySelector("img").alt; lbCap.textContent = b.dataset.cap || "";
    lb.classList.add("open"); $("#lb-close").focus();
  }));
  function closeLb() { if (!lb.classList.contains("open")) return; lb.classList.remove("open"); if (lastFocus) lastFocus.focus(); }
  $("#lb-close").addEventListener("click", closeLb);
  lb.addEventListener("click", e => { if (e.target === lb) closeLb(); });

  /* ---- Carte (page Contact) ---- */
  const map = $("#map");
  const inPreview = /claude|anthropic/i.test(location.hostname);
  if (map && !inPreview && location.protocol.startsWith("http")) {
    const f = document.createElement("iframe");
    f.title = "Plan d'accès au cabinet, 7 rue Lyautey, 75016 Paris";
    f.loading = "lazy"; f.referrerPolicy = "no-referrer-when-downgrade";
    f.src = "https://maps.google.com/maps?q=" + encodeURIComponent(CONFIG.adresseCarte) + "&z=16&output=embed";
    map.appendChild(f);
    $("#map-note").style.display = "none";
  }

  /* ---- Formulaire (page Contact) ---- */
  const form = $("#contact-form");
  if (form) {
    const status = $("#f-status"), submit = $("#f-submit");
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const fallback = " Vous pouvez me joindre au <strong>07 82 92 42 69</strong> ou à <strong>cotivalerie@hotmail.com</strong>.";
    const setStatus = (kind, html) => { status.className = "form-status show " + kind; status.innerHTML = html; };
    const check = (id, ok) => { $("#" + id).closest(".field").classList.toggle("invalid", !ok); return ok; };
    form.addEventListener("submit", async e => {
      e.preventDefault();
      const ok = [
        check("f-nom", $("#f-nom").value.trim().length > 1),
        check("f-tel", $("#f-tel").value.replace(/\D/g, "").length >= 8),
        check("f-email", emailRe.test($("#f-email").value.trim())),
        check("f-consent", $("#f-consent").checked)
      ].every(Boolean);
      if (!ok) { setStatus("bad", "Certains champs sont à compléter (en rouge)."); const first = form.querySelector(".invalid input"); if (first) first.focus(); return; }
      if ($("#f-bot").value) return;
      const data = Object.fromEntries(new FormData(form).entries());
      delete data._honey;
      const subject = "Demande de rendez-vous depuis le site : " + data["Nom"];
      let url, body;
      if (CONFIG.web3formsKey) {
        url = "https://api.web3forms.com/submit";
        body = Object.assign({ access_key: CONFIG.web3formsKey, subject, from_name: "Site Valérie Coti", replyto: data.email }, data);
      } else {
        url = "https://formsubmit.co/ajax/" + CONFIG.email;
        body = Object.assign({ _subject: subject, _template: "table", _captcha: "false", _replyto: data.email }, data);
      }
      submit.disabled = true; submit.textContent = "Envoi en cours…";
      try {
        const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(body) });
        const j = await r.json().catch(() => ({}));
        if (r.ok && (j.success === true || j.success === "true")) {
          setStatus("ok", "Merci, votre demande a bien été envoyée. Je vous recontacte rapidement.");
          form.reset();
        } else setStatus("bad", "L'envoi a échoué." + fallback);
      } catch (err) {
        setStatus("bad", "L'envoi a échoué : le service d'envoi n'a pas répondu." + fallback);
      } finally { submit.disabled = false; submit.textContent = "Envoyer la demande"; }
    });
    ["f-nom", "f-tel", "f-email"].forEach(id => $("#" + id).addEventListener("input", () => $("#" + id).closest(".field").classList.remove("invalid")));
    $("#f-consent").addEventListener("change", () => $("#f-consent").closest(".field").classList.remove("invalid"));
  }

  /* ---- Mode relecture (ajouts de cette page) ---- */
  const toggle = $("#review-toggle"), panel = $("#review-panel"), list = $("#review-list");
  function openReview(open) {
    panel.classList.toggle("open", open);
    document.body.classList.toggle("review", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.style.display = open ? "none" : "";
  }
  document.addEventListener("keydown", e => { if (e.key === "Escape") { closeLb(); openReview(false); } });
  if (!CONFIG.relecture) { toggle.style.display = "none"; return; }
  const page = document.body.dataset.page || "";
  const ajouts = $$("[data-ajout]");
  const seen = new Set(), todos = [];
  $$(".todo[data-todo]").forEach(t => { if (!seen.has(t.dataset.todo)) { seen.add(t.dataset.todo); todos.push(t); } });
  $("#review-count").textContent = ajouts.length + todos.length;
  function goTo(el) {
    const tp = el.closest('[role="tabpanel"]');
    if (tp && tp.hidden) selectTab(document.getElementById(tp.getAttribute("aria-labelledby")));
    requestAnimationFrame(() => {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
      if (window.innerWidth < 900) { panel.classList.remove("open"); toggle.style.display = ""; }
    });
  }
  function group(title, items, isTodo) {
    if (!items.length) return;
    const h = document.createElement("h3"); h.textContent = title; list.appendChild(h);
    items.forEach(el => {
      const b = document.createElement("button"); b.type = "button"; b.className = "review-item" + (isTodo ? " is-todo" : "");
      b.innerHTML = '<span class="k"></span><span class="t"></span>';
      b.querySelector(".k").textContent = (isTodo ? "À compléter · " : "Ajout · ") + (el.closest(".site-footer") ? "Pied de page" : page);
      b.querySelector(".t").textContent = isTodo ? el.dataset.todo : el.dataset.ajout;
      b.addEventListener("click", () => goTo(el));
      list.appendChild(b);
    });
  }
  group("Informations à compléter", todos, true);
  group(page + " · ajouts", ajouts.filter(el => !el.closest(".site-footer")), false);
  group("Pied de page", ajouts.filter(el => el.closest(".site-footer")), false);
  toggle.addEventListener("click", () => openReview(!panel.classList.contains("open")));
  $("#review-close").addEventListener("click", () => openReview(false));
})();
