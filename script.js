/* =========================================================
   Fotógrafo Alex Par — script principal
   Seguridad: todo el contenido dinámico se construye con
   createElement/textContent (nunca innerHTML con datos),
   y las URLs externas se validan antes de usarse.
   ========================================================= */
"use strict";

/* ------------------------------------------------------
   CONFIGURACIÓN DE FORMULARIOS (Web3Forms)
   1. Entra en https://web3forms.com
   2. Escribe el correo del fotógrafo y pulsa "Create Access Key"
   3. Pega aquí la clave recibida. Es una clave PÚBLICA
      (solo permite enviar correos hacia ese buzón, no leerlos).
   ------------------------------------------------------ */
const WEB3FORMS_ACCESS_KEY = "PEGA_AQUI_TU_ACCESS_KEY";
const WEB3FORMS_ENDPOINT = "https://api.web3forms.com/submit";

/* ---------- Utilidades ---------- */

// Solo acepta URLs http(s) o rutas relativas del propio sitio.
// Evita esquemas peligrosos (javascript:, data:, etc.) si los
// datos del CMS fueran manipulados.
const safeUrl = (value) => {
  if (typeof value !== "string" || value.trim() === "") return "";
  try {
    const url = new URL(value, window.location.href);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch {
    return "";
  }
};

const fetchJson = async (path) => {
  const response = await fetch(path, { credentials: "same-origin" });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
};

/* ---------- Navegación ---------- */

const navToggle = document.querySelector("[data-nav-toggle]");
const navMenu = document.querySelector("[data-nav-menu]");
const currentPage = document.body.dataset.page;

document.querySelectorAll("[data-route]").forEach((link) => {
  if (link.dataset.route === currentPage) {
    link.classList.add("active");
    link.setAttribute("aria-current", "page");
  }
});

const closeMenu = () => {
  if (!navToggle || !navMenu) return;
  navToggle.setAttribute("aria-expanded", "false");
  navMenu.classList.remove("open");
  document.body.classList.remove("menu-open");
};

if (navToggle && navMenu) {
  navToggle.addEventListener("click", () => {
    const isOpen = navToggle.getAttribute("aria-expanded") === "true";
    navToggle.setAttribute("aria-expanded", String(!isOpen));
    navMenu.classList.toggle("open", !isOpen);
    document.body.classList.toggle("menu-open", !isOpen);
  });
  navMenu.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
}

/* ---------- Animaciones de aparición ---------- */

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);

const observeReveals = (root = document) => {
  root.querySelectorAll(".reveal:not(.visible)").forEach((el) => revealObserver.observe(el));
};
observeReveals();

/* ---------- Galería (portafolio) ---------- */

const galleryRoot = document.querySelector("[data-gallery]");
const lightbox = document.querySelector("[data-lightbox]");
const lightboxImg = document.querySelector("[data-lightbox-img]");
const lightboxClose = document.querySelector("[data-lightbox-close]");
const lightboxPrev = document.querySelector("[data-lightbox-prev]");
const lightboxNext = document.querySelector("[data-lightbox-next]");
const lightboxCaption = document.querySelector("[data-lightbox-caption]");

let lightboxIndex = -1;
let lastFocusedItem = null;

const visibleItems = () =>
  galleryRoot ? [...galleryRoot.querySelectorAll("[data-category]:not(.hidden)")] : [];

const showLightboxAt = (index) => {
  const items = visibleItems();
  if (!items.length || !lightboxImg) return;
  lightboxIndex = (index + items.length) % items.length;
  const item = items[lightboxIndex];
  const full = safeUrl(item.dataset.full);
  if (!full) return;
  lightboxImg.src = full;
  const img = item.querySelector("img");
  lightboxImg.alt = img ? img.alt : "Imagen ampliada del portafolio";
  if (lightboxCaption) {
    const label = item.querySelector("span");
    lightboxCaption.textContent = label ? label.textContent : "";
  }
};

const openLightbox = (item) => {
  if (!lightbox) return;
  lastFocusedItem = item;
  showLightboxAt(visibleItems().indexOf(item));
  lightbox.classList.add("open");
  lightbox.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  if (lightboxClose) lightboxClose.focus();
};

const closeLightbox = () => {
  if (!lightbox || !lightbox.classList.contains("open")) return;
  lightbox.classList.remove("open");
  lightbox.setAttribute("aria-hidden", "true");
  if (lightboxImg) {
    lightboxImg.src = "";
    lightboxImg.alt = "";
  }
  document.body.style.overflow = "";
  if (lastFocusedItem) lastFocusedItem.focus();
};

const bindGalleryItems = () => {
  if (!galleryRoot || !lightbox) return;
  galleryRoot.querySelectorAll("[data-category]").forEach((item) => {
    item.addEventListener("click", () => openLightbox(item));
  });
};

const bindFilters = () => {
  const filterButtons = document.querySelectorAll("[data-filter]");
  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;
      filterButtons.forEach((b) => {
        b.classList.toggle("active", b === button);
        b.setAttribute("aria-pressed", String(b === button));
      });
      document.querySelectorAll("[data-category]").forEach((item) => {
        const show = filter === "all" || item.dataset.category === filter;
        item.classList.toggle("hidden", !show);
      });
    });
  });
};

// Reemplaza la galería estática con los datos del CMS (data/galeria.json).
// Si el fetch falla (sin conexión, vista local), se conserva la galería
// estática ya presente en el HTML: mejora progresiva.
const CATEGORY_LABELS = {
  retratos: "Retratos",
  eventos: "Eventos",
  parejas: "Parejas",
  urbano: "Urbano",
  lifestyle: "Lifestyle",
  comercial: "Comercial",
  redes: "Redes sociales",
};

const renderGallery = (fotos) => {
  if (!galleryRoot) return;
  const fragment = document.createDocumentFragment();
  fotos.forEach((foto) => {
    const src = safeUrl(foto.imagen);
    if (!src || !CATEGORY_LABELS[foto.categoria]) return;

    const item = document.createElement("button");
    item.type = "button";
    item.className = "portfolio-item reveal visible";
    if (foto.tamano === "tall" || foto.tamano === "wide") item.classList.add(foto.tamano);
    item.dataset.category = foto.categoria;
    item.dataset.full = src;
    item.setAttribute("aria-label", `Ver imagen: ${foto.alt || foto.titulo || "fotografía"}`);

    const img = document.createElement("img");
    img.src = src;
    img.alt = typeof foto.alt === "string" ? foto.alt : "";
    img.loading = "lazy";
    img.decoding = "async";

    const tag = document.createElement("span");
    tag.textContent = foto.titulo || CATEGORY_LABELS[foto.categoria];

    item.append(img, tag);
    fragment.append(item);
  });
  if (fragment.childElementCount > 0) {
    galleryRoot.replaceChildren(fragment);
  }
};

const initGallery = async () => {
  if (!galleryRoot) return;
  try {
    const data = await fetchJson("data/galeria.json");
    if (Array.isArray(data.fotos)) renderGallery(data.fotos);
  } catch {
    /* se mantiene la galería estática del HTML */
  }
  bindFilters();
  bindGalleryItems();
};
initGallery();

if (lightbox) {
  if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
  if (lightboxPrev) lightboxPrev.addEventListener("click", () => showLightboxAt(lightboxIndex - 1));
  if (lightboxNext) lightboxNext.addEventListener("click", () => showLightboxAt(lightboxIndex + 1));
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) closeLightbox();
  });

  // Mantiene el foco dentro del lightbox mientras está abierto (accesibilidad).
  lightbox.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;
    const focusables = [lightboxPrev, lightboxNext, lightboxClose].filter(Boolean);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeLightbox();
    closeMenu();
  }
  if (lightbox && lightbox.classList.contains("open")) {
    if (event.key === "ArrowLeft") showLightboxAt(lightboxIndex - 1);
    if (event.key === "ArrowRight") showLightboxAt(lightboxIndex + 1);
  }
});

/* ---------- Precios (data/precios.json) ---------- */

const packagesRoot = document.querySelector("[data-packages]");

const renderPackages = (paquetes) => {
  const fragment = document.createDocumentFragment();
  paquetes.forEach((paquete) => {
    const card = document.createElement("article");
    card.className = "package-card reveal visible";
    if (paquete.destacado) card.classList.add("featured");

    const title = document.createElement("h2");
    title.textContent = paquete.nombre || "";

    const price = document.createElement("p");
    price.className = "price";
    price.textContent = paquete.precio || "";

    const list = document.createElement("ul");
    (Array.isArray(paquete.incluye) ? paquete.incluye : []).forEach((linea) => {
      const li = document.createElement("li");
      li.textContent = linea;
      list.append(li);
    });

    const cta = document.createElement("a");
    cta.className = paquete.destacado ? "btn btn-primary" : "btn btn-outline";
    cta.href = "reservas.html";
    cta.textContent = paquete.textoBoton || "Reservar ahora";

    card.append(title, price, list, cta);
    fragment.append(card);
  });
  if (fragment.childElementCount > 0) {
    packagesRoot.replaceChildren(fragment);
  }
};

if (packagesRoot) {
  fetchJson("data/precios.json")
    .then((data) => {
      if (Array.isArray(data.paquetes)) renderPackages(data.paquetes);
    })
    .catch(() => {
      /* se mantienen los paquetes estáticos del HTML */
    });
}

/* ---------- Formularios (envío real por correo) ---------- */

const setFormMessage = (element, text, isError) => {
  if (!element) return;
  element.textContent = text;
  element.classList.toggle("error", Boolean(isError));
};

const buildSubject = (form, fields) => {
  if (form.dataset.form === "booking") {
    const fecha = fields.get("fecha") || "sin fecha";
    const hora = fields.get("hora") || "sin hora";
    return `Nueva solicitud de reserva — ${fields.get("nombre") || "Cliente"} (${fecha} ${hora})`;
  }
  return `Nuevo mensaje de contacto — ${fields.get("nombre-contacto") || "Cliente"}`;
};

document.querySelectorAll("[data-form]").forEach((form) => {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = form.querySelector(".form-message");
    const submitButton = form.querySelector('button[type="submit"]');
    const fields = new FormData(form);

    // Honeypot anti-spam: los bots rellenan este campo oculto.
    if (fields.get("botcheck")) {
      form.reset();
      return;
    }

    if (WEB3FORMS_ACCESS_KEY === "PEGA_AQUI_TU_ACCESS_KEY") {
      setFormMessage(
        message,
        "El formulario aún no está conectado. Falta configurar la Access Key de Web3Forms (ver README).",
        true
      );
      return;
    }

    const payload = { access_key: WEB3FORMS_ACCESS_KEY, subject: buildSubject(form, fields) };
    fields.forEach((value, key) => {
      if (key !== "botcheck") payload[key] = value;
    });

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.dataset.originalText = submitButton.textContent;
      submitButton.textContent = "Enviando…";
    }
    setFormMessage(message, "", false);

    try {
      const response = await fetch(WEB3FORMS_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error("send-failed");

      setFormMessage(
        message,
        form.dataset.form === "booking"
          ? "✓ Solicitud enviada correctamente. Recibirás una respuesta con la disponibilidad y los próximos pasos."
          : "✓ Mensaje enviado correctamente. Gracias por escribir; responderé lo antes posible.",
        false
      );
      form.reset();
    } catch {
      setFormMessage(
        message,
        "No se pudo enviar el formulario. Inténtalo de nuevo o escribe directamente por WhatsApp o correo.",
        true
      );
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = submitButton.dataset.originalText || "Enviar";
      }
    }
  });
});

// La fecha de reserva no puede ser anterior a hoy.
document.querySelectorAll('input[type="date"]').forEach((input) => {
  const today = new Date();
  const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(
    today.getDate()
  ).padStart(2, "0")}`;
  input.min = iso;
});

/* ---------- Año dinámico del pie de página ---------- */
document.querySelectorAll("[data-year]").forEach((el) => {
  el.textContent = String(new Date().getFullYear());
});
