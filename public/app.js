const page = document.body.dataset.page;
const app = document.getElementById("app");
const sessionKey = "amd_session";

const navItems = [
  { key: "dashboard", label: "Accueil", href: "./dashboard.html" },
  { key: "admin-panel", label: "Admin", href: "./admin-panel.html" },
  { key: "users", label: "Personnel", href: "./users.html" },
  { key: "dossiers", label: "Dossiers", href: "./dossiers.html" },
  { key: "tutors", label: "Tuteurs", href: "./tutors.html" },
  { key: "beneficiaries", label: "Beneficiaires", href: "./beneficiaries.html" },
  { key: "payments", label: "Paiement", href: "./payments.html" },
  { key: "sessions", label: "Seances", href: "./sessions.html" },
  { key: "documents", label: "Docs", href: "./documents.html" }
];

const pageMeta = {
  dashboard: {
    title: "Tableau de bord",
    subtitle: "Une vue globale plus claire pour piloter les utilisateurs, dossiers, paiements et seances."
  },
  "admin-panel": {
    title: "Administration",
    subtitle: "Gerer les comptes, valider les demandes et voir toutes les donnees du site."
  },
  users: {
    title: "Personnel",
    subtitle: "Ajouter et modifier les membres du personnel avec des actions rapides."
  },
  dossiers: {
    title: "Dossiers",
    subtitle: "Contrats et diplomes sur une seule page separee, avec un affichage proche du modele souhaite."
  },
  tutors: {
    title: "Tuteurs",
    subtitle: "Consulter les tuteurs et leurs informations utiles."
  },
  beneficiaries: {
    title: "Beneficiaires",
    subtitle: "Ajouter, modifier et consulter les enfants suivis par le centre."
  },
  payments: {
    title: "Paiement",
    subtitle: "Suivre les paiements mensuels, annuels et bilans."
  },
  sessions: {
    title: "Seances",
    subtitle: "Voir le planning, terminer une seance et garder les remarques du professeur."
  },
  documents: {
    title: "Docs",
    subtitle: "Organiser les bilans et comptes rendus disponibles."
  }
};

const permissions = {
  admin: {
    pages: navItems.map((item) => item.key),
    actions: {
      users: ["create", "view", "edit", "delete"],
      beneficiaries: ["create", "view", "edit", "delete"],
      tutors: ["create", "view", "edit", "delete"],
      sessions: ["create", "view", "edit", "delete", "mark-done", "session-notes"],
      payments: ["create", "view", "edit", "delete", "mark-paid"],
      documents: ["create", "view", "edit", "delete", "publish", "print"],
      contracts: ["create", "view", "edit", "delete"],
      diplomas: ["create", "view", "edit", "delete", "print"]
    }
  },
  prof: {
    pages: ["dashboard", "beneficiaries", "sessions", "documents"],
    actions: {
      users: [],
      beneficiaries: ["view"],
      tutors: [],
      sessions: ["view", "edit", "mark-done", "session-notes"],
      payments: [],
      documents: ["view", "print"],
      contracts: [],
      diplomas: []
    }
  },
  user: {
    pages: ["dashboard", "users", "dossiers", "tutors", "beneficiaries", "payments", "sessions", "documents"],
    actions: {
      users: ["create", "view", "edit", "delete"],
      beneficiaries: ["create", "view", "edit", "delete"],
      tutors: ["view", "edit", "delete"],
      sessions: ["view", "edit", "delete"],
      payments: ["view", "edit", "delete"],
      documents: ["view", "edit", "delete", "print"],
      contracts: ["view", "edit", "delete"],
      diplomas: ["view", "edit", "delete", "print"]
    }
  }
};

const roleLabels = {
  admin: "admin",
  prof: "professeur",
  user: "utilisateur"
};

const roleNotes = {
  admin: "Acces complet sur toutes les pages et toutes les actions.",
  prof: "Acces aux beneficiaires, documents et seances avec saisie des remarques apres chaque seance.",
  user: "Acces lecture sur seances, paiements, tuteurs, dossiers et edition sur personnel + beneficiaires."
};

const entityConfigs = {
  users: {
    endpoint: "users",
    label: "personnel",
    searchPlaceholder: "Nom, email, ville ou departement",
    createLabel: "Ajouter personnel",
    fields: [
      { name: "fullName", label: "Nom complet", type: "text", span: 2, required: true },
      { name: "email", label: "Email", type: "email", required: true },
      { name: "phone", label: "Telephone", type: "text" },
      { name: "city", label: "Ville", type: "text" },
      { name: "department", label: "Departement", type: "text" },
      { name: "role", label: "Role", type: "select", options: ["admin", "manager", "therapeute", "reception", "assistant", "educatrice"] },
      { name: "status", label: "Statut", type: "select", options: ["active", "inactive"] }
    ],
    filters: [
      { name: "role", label: "Role", options: ["all", "admin", "manager", "therapeute", "reception", "assistant", "educatrice"] },
      { name: "status", label: "Statut", options: ["all", "active", "inactive"] }
    ],
    columns: [
      {
        label: "Prenom et nom",
        render: (item) => `
          <div class="cell-title">${escapeHtml(item.fullName)}</div>
          <div class="cell-subtitle">${escapeHtml(item.email)} · ${escapeHtml(item.phone || "-")}</div>
        `
      },
      { label: "Role", render: (item) => badge(item.role) },
      { label: "Ville", render: (item) => escapeHtml(item.city || "-") },
      { label: "Departement", render: (item) => escapeHtml(item.department || "-") },
      { label: "Statut", render: (item) => badge(item.status) }
    ],
    detailFields: ["fullName", "email", "phone", "city", "department", "role", "status", "lastAccess"],
    detailLabels: {
      fullName: "Nom complet",
      email: "Email",
      phone: "Telephone",
      city: "Ville",
      department: "Departement",
      role: "Role",
      status: "Statut",
      lastAccess: "Dernier acces"
    },
    buildPayload(values) {
      return values;
    },
    title(item) {
      return item.fullName;
    }
  },
  beneficiaries: {
    endpoint: "beneficiaries",
    label: "beneficiaire",
    searchPlaceholder: "Nom, ville, tuteur, type",
    createLabel: "Ajouter beneficiaire",
    fields: [
      { name: "firstName", label: "Prenom", type: "text", required: true },
      { name: "lastName", label: "Nom", type: "text", required: true },
      { name: "birthDate", label: "Date de naissance", type: "date" },
      { name: "city", label: "Ville", type: "text" },
      { name: "tutor", label: "Tuteur", type: "text", span: 2 },
      { name: "gender", label: "Genre", type: "select", options: ["feminin", "masculin"] },
      { name: "schoolLevel", label: "Niveau scolaire", type: "text", span: 2 },
      { name: "type", label: "Type", type: "select", options: ["Privee", "Publique"] },
      { name: "priority", label: "Priorite", type: "select", options: ["high", "medium", "low"] }
    ],
    columns: [
      {
        label: "Prenom et nom",
        render: (item) => `
          <div class="cell-title">${escapeHtml(item.firstName)} ${escapeHtml(item.lastName)}</div>
          <div class="cell-subtitle">${escapeHtml(item.gender || "-")}</div>
        `
      },
      { label: "Date naissance", render: (item) => escapeHtml(formatDate(item.birthDate)) },
      { label: "Ville", render: (item) => escapeHtml(item.city || "-") },
      { label: "Tuteur", render: (item) => escapeHtml(item.tutor || "-") },
      { label: "Niveau scolaire", render: (item) => escapeHtml(item.schoolLevel || "-") },
      { label: "Type", render: (item) => badge(item.type) }
    ],
    detailFields: ["firstName", "lastName", "birthDate", "city", "tutor", "gender", "schoolLevel", "type", "priority"],
    detailLabels: {
      firstName: "Prenom",
      lastName: "Nom",
      birthDate: "Date de naissance",
      city: "Ville",
      tutor: "Tuteur",
      gender: "Genre",
      schoolLevel: "Niveau scolaire",
      type: "Type",
      priority: "Priorite"
    },
    buildPayload(values) {
      return values;
    },
    title(item) {
      return `${item.firstName} ${item.lastName}`;
    }
  },
  tutors: {
    endpoint: "tutors",
    label: "tuteur",
    searchPlaceholder: "Nom, CIN, ville, fonction",
    createLabel: "Ajouter tuteur",
    fields: [
      { name: "fullName", label: "Nom complet", type: "text", span: 2, required: true },
      { name: "cin", label: "CIN", type: "text" },
      { name: "phone", label: "Telephone", type: "text" },
      { name: "city", label: "Ville", type: "text" },
      { name: "job", label: "Fonction", type: "text" },
      { name: "status", label: "Statut", type: "select", options: ["active", "inactive"] }
    ],
    columns: [
      {
        label: "Prenom et nom",
        render: (item) => `
          <div class="cell-title">${escapeHtml(item.fullName)}</div>
          <div class="cell-subtitle">${escapeHtml(item.phone || "-")}</div>
        `
      },
      { label: "CIN", render: (item) => escapeHtml(item.cin || "-") },
      { label: "Ville", render: (item) => escapeHtml(item.city || "-") },
      { label: "Fonction", render: (item) => escapeHtml(item.job || "-") },
      { label: "Statut", render: (item) => badge(item.status) }
    ],
    detailFields: ["fullName", "cin", "phone", "city", "job", "status"],
    detailLabels: {
      fullName: "Nom complet",
      cin: "CIN",
      phone: "Telephone",
      city: "Ville",
      job: "Fonction",
      status: "Statut"
    },
    buildPayload(values) {
      return values;
    },
    title(item) {
      return item.fullName;
    }
  },
  sessions: {
    endpoint: "sessions",
    label: "seance",
    searchPlaceholder: "Beneficiaire, therapeute, date, salle, remarque",
    createLabel: "Ajouter seance",
    fields: [
      { name: "beneficiary", label: "Beneficiaire", type: "text", span: 2, required: true },
      { name: "therapist", label: "Therapeute", type: "text", span: 2, required: true },
      { name: "date", label: "Date", type: "date", required: true },
      { name: "room", label: "Salle", type: "text" },
      { name: "startTime", label: "Debut", type: "time" },
      { name: "endTime", label: "Fin", type: "time" },
      { name: "status", label: "Statut", type: "select", options: ["programmee", "en attente", "terminee", "validee", "annulee"] },
      { name: "remarks", label: "Remarques", type: "textarea", span: 2, placeholder: "Notes rapides du professeur apres la seance" }
    ],
    filters: [{ name: "status", label: "Statut", options: ["all", "programmee", "en attente", "terminee", "validee", "annulee"] }],
    columns: [
      { label: "Beneficiaire", render: (item) => `<div class="cell-title">${escapeHtml(item.beneficiary)}</div>` },
      { label: "Therapeute", render: (item) => escapeHtml(item.therapist || "-") },
      { label: "Date", render: (item) => escapeHtml(formatDate(item.date)) },
      { label: "Horaire", render: (item) => escapeHtml(`${item.startTime || "-"} - ${item.endTime || "-"}`) },
      { label: "Salle", render: (item) => escapeHtml(item.room || "-") },
      {
        label: "Suivi",
        render: (item) => `
          ${badge(item.status)}
          <div class="cell-subtitle">${escapeHtml(sessionNotesSummary(item))}</div>
        `
      }
    ],
    detailFields: ["beneficiary", "therapist", "date", "startTime", "endTime", "room", "status", "completedAt", "remarks", "remarksFileName"],
    detailLabels: {
      beneficiary: "Beneficiaire",
      therapist: "Therapeute",
      date: "Date",
      startTime: "Debut",
      endTime: "Fin",
      room: "Salle",
      status: "Statut",
      completedAt: "Terminee le",
      remarks: "Remarques",
      remarksFileName: "Fichier Word"
    },
    detailRender: {
      remarks: (item) => `<div class="notes-text">${escapeHtml(item.remarks || "-")}</div>`,
      remarksFileName: (item) => buildWordDownload(item) || escapeHtml(item.remarksFileName || "-")
    },
    buildPayload(values) {
      return values;
    },
    title(item) {
      return item.beneficiary;
    }
  },
  payments: {
    endpoint: "payments",
    label: "paiement",
    searchPlaceholder: "Beneficiaire, type, methode",
    createLabel: "Ajouter paiement",
    fields: [
      { name: "beneficiary", label: "Beneficiaire", type: "text", span: 2, required: true },
      { name: "type", label: "Type de paiement", type: "select", options: ["annuel", "mensuel", "bilan"], required: true },
      { name: "amount", label: "Montant", type: "number", required: true },
      { name: "date", label: "Date operation", type: "date" },
      { name: "method", label: "Methode", type: "select", options: ["cash", "virement", "carte"] },
      { name: "status", label: "Statut", type: "select", options: ["paye", "partiel", "en attente"] }
    ],
    columns: [
      { label: "Beneficiaire", render: (item) => `<div class="cell-title">${escapeHtml(item.beneficiary)}</div>` },
      { label: "Type", render: (item) => badge(item.type) },
      { label: "Montant", render: (item) => escapeHtml(formatMoney(item.amount)) },
      { label: "Date operation", render: (item) => escapeHtml(formatDate(item.date)) },
      { label: "Methode", render: (item) => escapeHtml(item.method || "-") },
      { label: "Statut", render: (item) => badge(item.status) }
    ],
    detailFields: ["beneficiary", "type", "amount", "date", "method", "status"],
    detailLabels: {
      beneficiary: "Beneficiaire",
      type: "Type",
      amount: "Montant",
      date: "Date",
      method: "Methode",
      status: "Statut"
    },
    buildPayload(values) {
      return { ...values, amount: Number(values.amount || 0) };
    },
    title(item) {
      return item.beneficiary;
    }
  },
  documents: {
    endpoint: "documents",
    label: "document",
    searchPlaceholder: "Numero, beneficiaire, therapeute",
    createLabel: "Ajouter document",
    fields: [
      { name: "number", label: "Numero", type: "text", required: true },
      { name: "type", label: "Type", type: "select", options: ["Bilan", "Compte rendu", "Suivi"], required: true },
      { name: "beneficiary", label: "Beneficiaire", type: "text", span: 2, required: true },
      { name: "therapist", label: "Therapeute", type: "text", span: 2 },
      { name: "status", label: "Statut", type: "select", options: ["publie", "brouillon", "a valider"] }
    ],
    columns: [
      {
        label: "Document",
        render: (item) => `
          <div class="cell-title">${escapeHtml(item.number)}</div>
          <div class="cell-subtitle">${escapeHtml(item.type || "-")}</div>
        `
      },
      { label: "Beneficiaire", render: (item) => escapeHtml(item.beneficiary || "-") },
      { label: "Therapeute", render: (item) => escapeHtml(item.therapist || "-") },
      { label: "Mise a jour", render: (item) => escapeHtml(formatDate(item.updatedAt, true)) },
      { label: "Statut", render: (item) => badge(item.status) }
    ],
    detailFields: ["number", "type", "beneficiary", "therapist", "status", "updatedAt"],
    detailLabels: {
      number: "Numero",
      type: "Type",
      beneficiary: "Beneficiaire",
      therapist: "Therapeute",
      status: "Statut",
      updatedAt: "Mise a jour"
    },
    buildPayload(values) {
      return values;
    },
    title(item) {
      return item.number;
    }
  },
  contracts: {
    endpoint: "contracts",
    label: "contrat",
    searchPlaceholder: "Nom, type, date",
    createLabel: "Ajouter contrat",
    fields: [
      { name: "fullName", label: "Prenom et nom", type: "text", span: 2, required: true },
      { name: "contractType", label: "Type de contrat", type: "select", options: ["CDI", "CDD", "Stage"], required: true },
      { name: "startDate", label: "Date de debut", type: "date" },
      { name: "endDate", label: "Date de fin", type: "date" },
      { name: "status", label: "Statut", type: "select", options: ["actif", "en cours", "termine"] }
    ],
    columns: [
      { label: "Prenom et nom", render: (item) => `<div class="cell-title">${escapeHtml(item.fullName)}</div>` },
      { label: "Type de contrat", render: (item) => badge(item.contractType) },
      { label: "Date de debut", render: (item) => escapeHtml(formatDate(item.startDate)) },
      { label: "Date de fin", render: (item) => escapeHtml(formatDate(item.endDate)) },
      { label: "Statut", render: (item) => badge(item.status) }
    ],
    detailFields: ["fullName", "contractType", "startDate", "endDate", "status"],
    detailLabels: {
      fullName: "Prenom et nom",
      contractType: "Type de contrat",
      startDate: "Date de debut",
      endDate: "Date de fin",
      status: "Statut"
    },
    buildPayload(values) {
      return values;
    },
    title(item) {
      return item.fullName;
    }
  },
  diplomas: {
    endpoint: "diplomas",
    label: "diplome",
    searchPlaceholder: "Nom, diplome, etablissement",
    createLabel: "Ajouter diplome",
    fields: [
      { name: "fullName", label: "Prenom et nom", type: "text", span: 2, required: true },
      { name: "diploma", label: "Diplome", type: "text", span: 2, required: true },
      { name: "institution", label: "Etablissement", type: "text", span: 2 },
      { name: "years", label: "Nbr d'annees", type: "number" },
      { name: "status", label: "Statut", type: "select", options: ["verifie", "a verifier"] }
    ],
    columns: [
      { label: "Prenom et nom", render: (item) => `<div class="cell-title">${escapeHtml(item.fullName)}</div>` },
      { label: "Diplome", render: (item) => escapeHtml(item.diploma || "-") },
      { label: "Etablissement", render: (item) => escapeHtml(item.institution || "-") },
      { label: "Nbr d'annees", render: (item) => escapeHtml(item.years || "-") },
      { label: "Statut", render: (item) => badge(item.status) }
    ],
    detailFields: ["fullName", "diploma", "institution", "years", "status"],
    detailLabels: {
      fullName: "Prenom et nom",
      diploma: "Diplome",
      institution: "Etablissement",
      years: "Nbr d'annees",
      status: "Statut"
    },
    buildPayload(values) {
      return { ...values, years: Number(values.years || 0) };
    },
    title(item) {
      return item.fullName;
    }
  }
};

const state = {
  health: null,
  overview: null,
  items: [],
  contracts: [],
  diplomas: [],
  adminAccounts: [],
  approvalRequests: [],
  everything: null,
  query: {
    search: "",
    role: "all",
    status: "all"
  }
};

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatMoney(value) {
  return new Intl.NumberFormat("fr-MA", {
    style: "currency",
    currency: "MAD",
    maximumFractionDigits: 0
  }).format(Number(value || 0));
}

function formatDate(value, withTime = false) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("fr-FR", withTime ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" }).format(new Date(value));
}

function slugStatus(value) {
  return String(value || "")
    .toLowerCase()
    .replaceAll(" ", "")
    .replaceAll("é", "e")
    .replaceAll("è", "e")
    .replaceAll("à", "a")
    .replaceAll("'", "");
}

function badge(value) {
  return `<span class="status-badge status-${slugStatus(value)}">${escapeHtml(value || "-")}</span>`;
}

function isFinishedSession(item) {
  return ["terminee", "validee"].includes(String(item.status || "").toLowerCase());
}

function sessionNotesSummary(item) {
  const parts = [];
  if (String(item.remarks || "").trim()) parts.push("remarque");
  if (item.remarksFileName) parts.push("Word");
  return parts.length ? parts.join(" + ") : "Aucune remarque";
}

function buildWordDownload(item) {
  if (!item.remarksFileData || !item.remarksFileName) return "";
  return `
    <a class="file-link" href="${escapeHtml(item.remarksFileData)}" download="${escapeHtml(item.remarksFileName)}">
      Telecharger ${escapeHtml(item.remarksFileName)}
    </a>
  `;
}

function isWordFile(file) {
  return /\.(doc|docx)$/i.test(file.name || "");
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(String(reader.result || "")));
    reader.addEventListener("error", () => reject(new Error("Impossible de lire le fichier Word.")));
    reader.readAsDataURL(file);
  });
}

function getSession() {
  const raw = localStorage.getItem(sessionKey);
  if (!raw) return null;
  try {
    const session = JSON.parse(raw);
    return session?.token ? session : null;
  } catch {
    return null;
  }
}

function clearSession() {
  const session = getSession();
  if (session?.token) {
    fetch("/api/auth/logout", {
      method: "POST",
      headers: { Authorization: `Bearer ${session.token}` }
    }).catch(() => {});
  }
  localStorage.removeItem(sessionKey);
  window.location.href = "./index.html";
}

function canAccessPage(sessionRole, pageKey) {
  return permissions[sessionRole]?.pages.includes(pageKey);
}

function canDo(sessionRole, entityKey, action) {
  return permissions[sessionRole]?.actions[entityKey]?.includes(action) || false;
}

async function api(path, options = {}) {
  const session = getSession();
  const response = await fetch(path, {
    headers: {
      "Content-Type": "application/json",
      ...(session?.token ? { Authorization: `Bearer ${session.token}` } : {}),
      ...(options.headers || {})
    },
    ...options
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) {
      localStorage.removeItem(sessionKey);
      window.location.href = "./index.html";
    }
    throw new Error(data.message || "Erreur serveur.");
  }
  return data;
}

async function refreshSession() {
  const session = getSession();
  if (!session) return null;
  const account = await api("/api/auth/me");
  const fresh = { ...session, ...account, token: session.token };
  localStorage.setItem(sessionKey, JSON.stringify(fresh));
  return fresh;
}

function showToast(text) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = text;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function buildSidebar(session) {
  return `
    <aside class="sidebar">
      <div class="brand">
        <a class="association-brand sidebar-brand" href="./dashboard.html" aria-label="Association Marocaine de Dyslexie">
          <img class="association-logo" src="./logo-amd.svg" alt="" />
          <div class="association-brand-text">
            <span>AMD</span>
            <strong>Association Marocaine de Dyslexie</strong>
          </div>
        </a>
        <div class="eyebrow">Espace AMD</div>
        <h1>Tableau de bord</h1>
        <p>Interface simple, propre et separee page par page comme tu voulais.</p>
      </div>

      <nav class="sidebar-nav">
        ${navItems
          .filter((item) => canAccessPage(session.role, item.key))
          .map(
            (item) => `
              <a class="sidebar-link ${item.key === page ? "active" : ""}" href="${item.href}">
                <span>${item.label}</span>
                <span>›</span>
              </a>
            `
          )
          .join("")}
      </nav>

      <div class="sidebar-note">
        <div class="top-chip">Mode ${escapeHtml(roleLabels[session.role] || "utilisateur")}</div>
        <p>${escapeHtml(roleNotes[session.role] || roleNotes.user)}</p>
      </div>
    </aside>
  `;
}

function renderShell(session) {
  const meta = pageMeta[page];
  app.innerHTML = `
    <div class="app-shell">
      ${buildSidebar(session)}

      <main class="main-content">
        <section class="panel topbar">
          <div>
            <div class="top-chip">Bienvenue ${escapeHtml(session.displayName || "Utilisateur")}</div>
            <h2>${escapeHtml(meta.title)}</h2>
            <p>${escapeHtml(meta.subtitle)}</p>
          </div>
          <div class="topbar-actions">
            <div id="storageChip" class="top-chip">Chargement...</div>
            <button id="logoutButton" class="btn-soft">Deconnexion</button>
          </div>
        </section>
        <section id="pageContent"></section>
      </main>
    </div>

    <div id="formModal" class="modal"></div>
    <div id="detailModal" class="modal"></div>
    <div id="toast" class="toast"></div>
  `;

  document.getElementById("logoutButton").addEventListener("click", clearSession);
}

function getCommonRefs() {
  return {
    pageContent: document.getElementById("pageContent"),
    storageChip: document.getElementById("storageChip")
  };
}

function applyStorageChip() {
  const chip = document.getElementById("storageChip");
  if (chip && state.health) {
    chip.textContent = state.health.storage === "mongo" ? "MongoDB Atlas" : "Demo Memory";
  }
}

function buildToolbar(config, sessionRole) {
  const canCreate = canDo(sessionRole, config.endpoint, "create");
  return `
    <div class="panel">
      <div class="toolbar">
        <div>
          <div class="eyebrow">${escapeHtml(config.label)}</div>
          <h3>${escapeHtml(pageMeta[page].title)}</h3>
        </div>
        <div class="toolbar-actions">
          <button class="btn-ghost" id="refreshButton">Actualiser</button>
          <button class="btn-soft" id="exportButton">Exporter JSON</button>
          <button class="btn ${canCreate ? "" : "btn-disabled"}" id="createButton">${escapeHtml(config.createLabel)}</button>
        </div>
      </div>
      <div class="filters" id="filtersRow"></div>
      <div class="table-wrap">
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                ${config.columns.map((column) => `<th>${escapeHtml(column.label)}</th>`).join("")}
                <th>Action</th>
              </tr>
            </thead>
            <tbody id="tableBody"></tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function renderDashboardPage(sessionRole) {
  getCommonRefs().pageContent.innerHTML = `
    <div class="grid-4" id="statsGrid"></div>
    <div class="grid-2" style="margin-top:18px;">
      <section class="panel">
        <div class="section-head">
          <div>
            <div class="eyebrow">Paiements</div>
            <h3>Evolution mensuelle</h3>
          </div>
          ${canAccessPage(sessionRole, "payments") ? '<a class="btn-soft" href="./payments.html">Voir page</a>' : ""}
        </div>
        <div class="bars" id="monthlyBars"></div>
      </section>
      <section class="panel">
        <div class="section-head">
          <div>
            <div class="eyebrow">Activite</div>
            <h3>Derniers mouvements</h3>
          </div>
          ${canAccessPage(sessionRole, "documents") ? '<a class="btn-soft" href="./documents.html">Docs</a>' : ""}
        </div>
        <div class="cards-list" id="activityList"></div>
      </section>
    </div>
    <div class="grid-2" style="margin-top:18px;">
      <section class="panel">
        <div class="section-head">
          <div>
            <div class="eyebrow">Navigation rapide</div>
            <h3>Vos pages disponibles</h3>
          </div>
        </div>
        <div class="quick-grid">
          ${navItems
            .filter((item) => item.key !== "dashboard" && canAccessPage(sessionRole, item.key))
            .map(
              (item) => `
                <a class="quick-link" href="${item.href}">
                  <strong>${escapeHtml(item.label)}</strong>
                  <span>Ouvrir la page separee</span>
                </a>
              `
            )
            .join("")}
        </div>
      </section>
      <section class="panel">
        <div class="section-head">
          <div>
            <div class="eyebrow">Seances</div>
            <h3>Seances a venir</h3>
          </div>
        </div>
        <div class="timeline-list" id="upcomingSessions"></div>
      </section>
    </div>
  `;
}

function renderEntityPage(config, sessionRole) {
  getCommonRefs().pageContent.innerHTML = buildToolbar(config, sessionRole);
  document.getElementById("filtersRow").innerHTML = `
    <div class="filter-box">
      <label>Recherche</label>
      <input id="searchInput" type="text" placeholder="${escapeHtml(config.searchPlaceholder)}" />
    </div>
    ${(config.filters || [])
      .map(
        (filter) => `
          <div class="filter-box">
            <label>${escapeHtml(filter.label)}</label>
            <select data-filter="${filter.name}">
              ${filter.options.map((option) => `<option value="${escapeHtml(option)}">${escapeHtml(option)}</option>`).join("")}
            </select>
          </div>
        `
      )
      .join("")}
  `;
}

function renderDossiersPage(sessionRole) {
  const canCreateContract = canDo(sessionRole, "contracts", "create");
  const canCreateDiploma = canDo(sessionRole, "diplomas", "create");

  getCommonRefs().pageContent.innerHTML = `
    <div class="grid-2">
      <section class="panel">
        <div class="section-head">
          <div>
            <div class="eyebrow">Contrats</div>
            <h3>Contrats du personnel</h3>
          </div>
          <div class="toolbar-actions">
            <button class="btn-soft" id="refreshContracts">Actualiser</button>
            <button class="btn ${canCreateContract ? "" : "btn-disabled"}" id="addContractButton">Ajouter contrat</button>
          </div>
        </div>
        <div class="table-wrap">
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Prenom et nom</th>
                  <th>Type de contrat</th>
                  <th>Date de debut</th>
                  <th>Date de fin</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody id="contractsTableBody"></tbody>
            </table>
          </div>
        </div>
      </section>

      <section class="panel">
        <div class="section-head">
          <div>
            <div class="eyebrow">Diplomes</div>
            <h3>Diplomes verifies</h3>
          </div>
          <div class="toolbar-actions">
            <button class="btn-soft" id="refreshDiplomas">Actualiser</button>
            <button class="btn ${canCreateDiploma ? "" : "btn-disabled"}" id="addDiplomaButton">Ajouter diplome</button>
          </div>
        </div>
        <div class="table-wrap">
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Prenom et nom</th>
                  <th>Diplome</th>
                  <th>Etablissement</th>
                  <th>Nbr d'annees</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody id="diplomasTableBody"></tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  `;
}

function renderAdminPanelPage() {
  getCommonRefs().pageContent.innerHTML = `
    <div class="grid-2">
      <section class="panel">
        <div class="section-head">
          <div>
            <div class="eyebrow">Comptes prives</div>
            <h3>Admins et utilisateurs</h3>
          </div>
        </div>
        <form id="accountForm" class="modal-form">
          <div class="field">
            <label>Nom affiche</label>
            <input name="displayName" type="text" placeholder="Nom complet" required />
          </div>
          <div class="field">
            <label>Nom de connexion</label>
            <input name="username" type="text" placeholder="ex: samira" required />
          </div>
          <div class="field">
            <label>Mot de passe</label>
            <input name="password" type="password" placeholder="Mot de passe" required />
          </div>
          <div class="field">
            <label>Role</label>
            <select name="role">
              <option value="user">Utilisateur</option>
              <option value="prof">Professeur</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div class="form-actions span-2">
            <button class="btn" type="submit">Ajouter compte</button>
          </div>
        </form>
        <div class="table-wrap admin-table-wrap">
          <div class="table-scroll">
            <table class="data-table compact-table">
              <thead>
                <tr>
                  <th>Nom</th>
                  <th>Connexion</th>
                  <th>Role</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody id="accountsTableBody"></tbody>
            </table>
          </div>
        </div>
      </section>

      <section class="panel">
        <div class="section-head">
          <div>
            <div class="eyebrow">Demandes</div>
            <h3>Suppressions et modifications</h3>
          </div>
          <button class="btn-soft" id="refreshAdminButton">Actualiser</button>
        </div>
        <div class="cards-list" id="requestsList"></div>
      </section>
    </div>

    <section class="panel admin-everything-panel">
      <div class="section-head">
        <div>
          <div class="eyebrow">Vue globale</div>
          <h3>Tout le site</h3>
        </div>
      </div>
      <div class="grid-3" id="everythingGrid"></div>
    </section>
  `;
}

function summarizeRecord(record = {}) {
  const entries = Object.entries(record)
    .filter(([key, value]) => !["_id", "createdAt", "updatedAt", "remarksFileData"].includes(key) && value !== undefined && value !== "")
    .slice(0, 4);
  return entries.length ? entries.map(([key, value]) => `${key}: ${String(value)}`).join(" | ") : "-";
}

function renderAccounts() {
  const current = getSession();
  const body = document.getElementById("accountsTableBody");
  body.innerHTML =
    state.adminAccounts.length === 0
      ? `<tr><td colspan="4" class="empty-state">Aucun compte.</td></tr>`
      : state.adminAccounts
          .map(
            (account) => `
              <tr>
                <td><div class="cell-title">${escapeHtml(account.displayName || "-")}</div></td>
                <td>${escapeHtml(account.username || "-")}</td>
                <td>${badge(roleLabels[account.role] || account.role)}</td>
                <td>
                  <button class="btn-danger ${account.username === current?.username ? "btn-disabled" : ""}" data-account-delete="${escapeHtml(account._id)}">
                    Supprimer
                  </button>
                </td>
              </tr>
            `
          )
          .join("");
}

function renderApprovalRequests() {
  const list = document.getElementById("requestsList");
  const pending = state.approvalRequests.filter((request) => request.status === "pending");
  list.innerHTML =
    pending.length === 0
      ? `<article class="list-card"><h4>Aucune demande en attente</h4><p>Les modifications et suppressions des utilisateurs apparaitront ici.</p></article>`
      : pending
          .map(
            (request) => `
              <article class="list-card request-card">
                <div class="request-head">
                  <div>
                    <h4>${escapeHtml(request.action === "delete" ? "Suppression" : "Modification")} - ${escapeHtml(request.entity)}</h4>
                    <p>${escapeHtml(request.requestedByName || "Utilisateur")} | ${escapeHtml(formatDate(request.createdAt, true))}</p>
                  </div>
                  ${badge("pending")}
                </div>
                <div class="request-diff">
                  <div>
                    <small>Avant</small>
                    <p>${escapeHtml(summarizeRecord(request.before))}</p>
                  </div>
                  <div>
                    <small>Demande</small>
                    <p>${escapeHtml(request.action === "delete" ? "Supprimer cet element" : summarizeRecord(request.payload))}</p>
                  </div>
                </div>
                <div class="table-actions">
                  <button class="btn" data-request-action="approve" data-request-id="${escapeHtml(request._id)}">Accepter</button>
                  <button class="btn-danger" data-request-action="reject" data-request-id="${escapeHtml(request._id)}">Refuser</button>
                </div>
              </article>
            `
          )
          .join("");
}

function renderEverything() {
  const grid = document.getElementById("everythingGrid");
  const entities = state.everything?.entities || {};
  grid.innerHTML = Object.entries(entities)
    .map(([name, items]) => {
      const preview = items
        .slice(0, 3)
        .map((item) => summarizeRecord(item))
        .join(" / ");
      return `
        <article class="list-card">
          <h4>${escapeHtml(name)} (${items.length})</h4>
          <p>${escapeHtml(preview || "Aucune donnee")}</p>
        </article>
      `;
    })
    .join("");
}

function renderActionButtons(entityKey, item, sessionRole) {
  const labels = {
    view: { label: "Afficher", className: "btn-ghost" },
    edit: { label: "Modifier", className: "btn-soft" },
    delete: { label: "Supprimer", className: "btn-danger" },
    "mark-done": { label: "Terminer", className: "btn" },
    "session-notes": { label: "Remarques", className: "btn-soft" },
    "mark-paid": { label: "Marquer paye", className: "btn" },
    publish: { label: "Publier", className: "btn" },
    print: { label: "Imprimer", className: "btn-ghost" }
  };

  const baseActions = {
    users: ["view", "edit", "delete"],
    beneficiaries: ["view", "edit", "delete"],
    tutors: ["view", "edit", "delete"],
    sessions: isFinishedSession(item) ? ["view", "session-notes", "edit", "delete"] : ["view", "edit", "mark-done", "delete"],
    payments: item.status === "paye" ? ["view", "edit", "delete"] : ["view", "edit", "mark-paid", "delete"],
    documents: item.status === "publie" ? ["view", "edit", "print", "delete"] : ["view", "edit", "publish", "print", "delete"],
    contracts: ["view", "edit", "delete"],
    diplomas: ["view", "edit", "print", "delete"]
  };

  return baseActions[entityKey]
    .filter((action) => canDo(sessionRole, entityKey, action))
    .map(
      (action) => `<button class="${labels[action].className}" data-entity="${entityKey}" data-action="${action}" data-id="${item._id}">${labels[action].label}</button>`
    )
    .join("");
}

function renderEntityTable(config, sessionRole) {
  const tableBody = document.getElementById("tableBody");
  tableBody.innerHTML =
    state.items.length === 0
      ? `<tr><td colspan="${config.columns.length + 1}" class="empty-state">Aucune donnee disponible.</td></tr>`
      : state.items
          .map(
            (item) => `
              <tr>
                ${config.columns.map((column) => `<td>${column.render(item)}</td>`).join("")}
                <td><div class="table-actions">${renderActionButtons(config.endpoint, item, sessionRole)}</div></td>
              </tr>
            `
          )
          .join("");
}

function renderDossiersTables(sessionRole) {
  const contractsBody = document.getElementById("contractsTableBody");
  const diplomasBody = document.getElementById("diplomasTableBody");

  contractsBody.innerHTML =
    state.contracts.length === 0
      ? `<tr><td colspan="5" class="empty-state">Aucun contrat.</td></tr>`
      : state.contracts
          .map(
            (item) => `
              <tr>
                <td><div class="cell-title">${escapeHtml(item.fullName)}</div></td>
                <td>${badge(item.contractType)}</td>
                <td>${escapeHtml(formatDate(item.startDate))}</td>
                <td>${escapeHtml(formatDate(item.endDate))}</td>
                <td><div class="table-actions">${renderActionButtons("contracts", item, sessionRole)}</div></td>
              </tr>
            `
          )
          .join("");

  diplomasBody.innerHTML =
    state.diplomas.length === 0
      ? `<tr><td colspan="5" class="empty-state">Aucun diplome.</td></tr>`
      : state.diplomas
          .map(
            (item) => `
              <tr>
                <td><div class="cell-title">${escapeHtml(item.fullName)}</div></td>
                <td>${escapeHtml(item.diploma)}</td>
                <td>${escapeHtml(item.institution || "-")}</td>
                <td>${escapeHtml(item.years || "-")}</td>
                <td><div class="table-actions">${renderActionButtons("diplomas", item, sessionRole)}</div></td>
              </tr>
            `
          )
          .join("");
}

function openDetailModal(config, item) {
  const modal = document.getElementById("detailModal");
  modal.innerHTML = `
    <div class="modal-box">
      <div class="modal-head">
        <div>
          <div class="eyebrow">Detail ${escapeHtml(config.label)}</div>
          <h3>${escapeHtml(config.title(item))}</h3>
        </div>
        <button class="btn-soft" data-close-modal>Fermer</button>
      </div>
      <div class="detail-grid">
        ${config.detailFields
          .map((field) => {
            const raw = item[field];
            const value =
              field === "amount"
                ? formatMoney(raw)
                : ["date", "birthDate", "updatedAt", "lastAccess", "startDate", "endDate", "completedAt"].includes(field)
                  ? formatDate(raw, field === "updatedAt" || field === "lastAccess" || field === "completedAt")
                  : raw || "-";
            const renderedValue = config.detailRender?.[field] ? config.detailRender[field](item) : escapeHtml(value);
            return `
              <div class="detail-item">
                <small>${escapeHtml(config.detailLabels[field] || field)}</small>
                <div>${renderedValue}</div>
              </div>
            `;
          })
          .join("")}
      </div>
    </div>
  `;
  modal.classList.add("open");
  bindModalClose(modal);
}

function fieldControl(field, value = "") {
  if (field.type === "select") {
    return `
      <select name="${field.name}" ${field.required ? "required" : ""}>
        ${field.options
          .map((option) => `<option value="${escapeHtml(option)}" ${String(value) === String(option) ? "selected" : ""}>${escapeHtml(option)}</option>`)
          .join("")}
      </select>
    `;
  }

  if (field.type === "textarea") {
    return `<textarea name="${field.name}" placeholder="${escapeHtml(field.placeholder || "")}" ${field.required ? "required" : ""}>${escapeHtml(value)}</textarea>`;
  }

  return `<input name="${field.name}" type="${field.type || "text"}" value="${escapeHtml(value)}" placeholder="${escapeHtml(field.placeholder || "")}" ${field.required ? "required" : ""} />`;
}

function openFormModal(config, item = null) {
  const modal = document.getElementById("formModal");
  modal.innerHTML = `
    <div class="modal-box">
      <div class="modal-head">
        <div>
          <div class="eyebrow">${item ? "Modifier" : "Ajouter"}</div>
          <h3>${item ? `Modifier ${escapeHtml(config.label)}` : escapeHtml(config.createLabel)}</h3>
        </div>
        <button class="btn-soft" data-close-modal>Fermer</button>
      </div>
      <form id="entityForm" class="modal-form">
        <input type="hidden" name="_id" value="${escapeHtml(item?._id || "")}" />
        ${config.fields
          .map(
            (field) => `
              <div class="field ${field.span === 2 ? "span-2" : ""}">
                <label>${escapeHtml(field.label)}</label>
                ${fieldControl(field, item?.[field.name] ?? "")}
              </div>
            `
          )
          .join("")}
        <div class="form-actions span-2">
          <button type="button" class="btn-soft" data-close-modal>Annuler</button>
          <button type="submit" class="btn">Enregistrer</button>
        </div>
      </form>
    </div>
  `;
  modal.classList.add("open");
  bindModalClose(modal);

  document.getElementById("entityForm").addEventListener("submit", (event) => {
    handleFormSubmit(event, config).catch((error) => showToast(error.message));
  });
}

function bindModalClose(modal) {
  modal.addEventListener("click", (event) => {
    if (event.target === modal || event.target.hasAttribute("data-close-modal")) {
      modal.classList.remove("open");
    }
  });
}

async function handleFormSubmit(event, config) {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(event.currentTarget).entries());
  const id = values._id;
  delete values._id;

  const result = await api(`/api/${config.endpoint}${id ? `/${id}` : ""}`, {
    method: id ? "PUT" : "POST",
    body: JSON.stringify(config.buildPayload(values))
  });

  document.getElementById("formModal").classList.remove("open");
  showToast(result.pendingApproval ? result.message : id ? "Modification enregistree." : "Element ajoute.");

  if (page === "dossiers") {
    await loadDossiersData(getSession().role);
  } else {
    await loadEntityData(config, getSession().role);
  }
}

function exportItems(name, items) {
  const blob = new Blob([JSON.stringify(items, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${name}.json`;
  link.click();
  URL.revokeObjectURL(url);
  showToast("Export termine.");
}

function printSimpleItem(title, fields) {
  const win = window.open("", "_blank", "width=900,height=700");
  if (!win) return;
  win.document.write(`
    <html>
      <head><title>${escapeHtml(title)}</title></head>
      <body style="font-family:Segoe UI, sans-serif; padding:40px;">
        <h1>${escapeHtml(title)}</h1>
        ${fields.map((field) => `<p><strong>${escapeHtml(field.label)}:</strong> ${escapeHtml(field.value)}</p>`).join("")}
      </body>
    </html>
  `);
  win.document.close();
  win.print();
}

function openSessionCompletionModal(config, item, sessionRole) {
  const modal = document.getElementById("formModal");
  modal.innerHTML = `
    <div class="modal-box">
      <div class="modal-head">
        <div>
          <div class="eyebrow">Fin de seance</div>
          <h3>${escapeHtml(item.beneficiary || "Seance")}</h3>
        </div>
        <button class="btn-soft" data-close-modal>Fermer</button>
      </div>
      <form id="sessionFinishForm" class="modal-form">
        <div class="detail-grid span-2 session-context">
          <div class="detail-item">
            <small>Therapeute</small>
            <div>${escapeHtml(item.therapist || "-")}</div>
          </div>
          <div class="detail-item">
            <small>Date et horaire</small>
            <div>${escapeHtml(formatDate(item.date))} &middot; ${escapeHtml(item.startTime || "-")} - ${escapeHtml(item.endTime || "-")}</div>
          </div>
        </div>
        <div class="field span-2">
          <label>Remarques du professeur</label>
          <textarea name="remarks" placeholder="Ecrire les observations, exercices a refaire, progression...">${escapeHtml(item.remarks || "")}</textarea>
        </div>
        <div class="field span-2">
          <label>Fichier Word</label>
          <input name="remarksFile" type="file" accept=".doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" />
          <div class="field-help">
            ${buildWordDownload(item) || "Ajoutez un fichier .doc ou .docx si les remarques sont dans Word."}
          </div>
        </div>
        <div class="form-actions span-2">
          <button type="button" class="btn-soft" data-close-modal>Annuler</button>
          <button type="submit" class="btn">${isFinishedSession(item) ? "Enregistrer les remarques" : "Terminer la seance"}</button>
        </div>
      </form>
    </div>
  `;
  modal.classList.add("open");
  bindModalClose(modal);

  document.getElementById("sessionFinishForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const file = formData.get("remarksFile");
    const payload = {
      ...item,
      status: "terminee",
      remarks: String(formData.get("remarks") || "").trim(),
      completedAt: item.completedAt || new Date().toISOString()
    };

    if (file && file.name) {
      if (!isWordFile(file)) {
        showToast("Ajoutez un fichier Word .doc ou .docx.");
        return;
      }

      if (file.size > 8 * 1024 * 1024) {
        showToast("Le fichier Word doit faire moins de 8 Mo.");
        return;
      }

      payload.remarksFileName = file.name;
      payload.remarksFileType = file.type || "application/octet-stream";
      payload.remarksFileData = await fileToDataUrl(file);
    }

    await api(`/api/${config.endpoint}/${item._id}`, {
      method: "PUT",
      body: JSON.stringify(payload)
    });

    modal.classList.remove("open");
    showToast("Seance terminee avec remarques.");
    await loadEntityData(config, sessionRole);
  });
}

async function handleAction(entityKey, itemId, action, sessionRole) {
  const config = entityConfigs[entityKey];
  const itemsSource = page === "dossiers" ? (entityKey === "contracts" ? state.contracts : state.diplomas) : state.items;
  const item = itemsSource.find((entry) => entry._id === itemId);
  if (!item) return;

  if (action === "view") {
    openDetailModal(config, item);
    return;
  }

  if (action === "edit") {
    openFormModal(config, item);
    return;
  }

  if (action === "delete") {
    const ok = window.confirm(`Supprimer cet ${config.label} ?`);
    if (!ok) return;
    const result = await api(`/api/${config.endpoint}/${item._id}`, { method: "DELETE" });
    showToast(result.pendingApproval ? result.message : "Suppression terminee.");
    if (page === "dossiers") {
      await loadDossiersData(sessionRole);
    } else {
      await loadEntityData(config, sessionRole);
    }
    return;
  }

  if (action === "mark-done") {
    openSessionCompletionModal(config, item, sessionRole);
    return;
  }

  if (action === "session-notes") {
    openSessionCompletionModal(config, item, sessionRole);
    return;
  }

  if (action === "mark-paid") {
    await api(`/api/${config.endpoint}/${item._id}`, {
      method: "PUT",
      body: JSON.stringify({ ...item, status: "paye" })
    });
    showToast("Paiement marque paye.");
    await loadEntityData(config, sessionRole);
    return;
  }

  if (action === "publish") {
    await api(`/api/${config.endpoint}/${item._id}`, {
      method: "PUT",
      body: JSON.stringify({ ...item, status: "publie" })
    });
    showToast("Document publie.");
    await loadEntityData(config, sessionRole);
    return;
  }

  if (action === "print") {
    const fields =
      entityKey === "documents"
        ? [
            { label: "Type", value: item.type || "-" },
            { label: "Beneficiaire", value: item.beneficiary || "-" },
            { label: "Therapeute", value: item.therapist || "-" },
            { label: "Statut", value: item.status || "-" }
          ]
        : [
            { label: "Diplome", value: item.diploma || "-" },
            { label: "Etablissement", value: item.institution || "-" },
            { label: "Annees", value: String(item.years || "-") },
            { label: "Statut", value: item.status || "-" }
          ];
    printSimpleItem(config.title(item), fields);
  }
}

async function loadHealth() {
  state.health = await api("/api/health");
  applyStorageChip();
}

async function loadDashboardData(sessionRole) {
  state.overview = await api("/api/overview");

  document.getElementById("statsGrid").innerHTML = [
    { label: "Utilisateurs", value: state.overview.stats.totalUsers, note: `${state.overview.stats.activeUsers} actifs` },
    { label: "Beneficiaires", value: state.overview.stats.totalBeneficiaries, note: "Suivi centralise" },
    { label: "Dossiers", value: state.overview.stats.totalContracts + state.overview.stats.totalDiplomas, note: `${state.overview.stats.totalContracts} contrats · ${state.overview.stats.totalDiplomas} diplomes` },
    { label: "Revenus", value: formatMoney(state.overview.stats.monthlyRevenue), note: `${state.overview.stats.pendingDocs} documents en attente` }
  ]
    .map(
      (item) => `
        <article class="stat-card">
          <small>${escapeHtml(item.label)}</small>
          <strong>${escapeHtml(item.value)}</strong>
          <div class="card-text">${escapeHtml(item.note)}</div>
        </article>
      `
    )
    .join("");

  const max = Math.max(...state.overview.monthlyPayments.map((item) => item.total), 1);
  document.getElementById("monthlyBars").innerHTML = state.overview.monthlyPayments
    .map(
      (item) => `
        <div class="bar-row">
          <strong>${escapeHtml(item.label)}</strong>
          <div class="bar-track"><div class="bar-fill" style="width:${Math.max(10, (item.total / max) * 100)}%"></div></div>
          <span>${escapeHtml(formatMoney(item.total))}</span>
        </div>
      `
    )
    .join("");

  document.getElementById("activityList").innerHTML = state.overview.activity
    .map(
      (item) => `
        <article class="list-card">
          <h4>${escapeHtml(item.title)}</h4>
          <p>${escapeHtml(item.subtitle)}</p>
          <div class="cell-subtitle">${escapeHtml(formatDate(item.date, true))}</div>
        </article>
      `
    )
    .join("");

  document.getElementById("upcomingSessions").innerHTML = state.overview.upcomingSessions
    .map(
      (item) => `
        <article class="list-card">
          <h4>${escapeHtml(item.beneficiary)}</h4>
          <p>${escapeHtml(item.therapist)} · ${escapeHtml(item.room || "-")}</p>
          <div class="table-actions">
            ${badge(item.status)}
            <span class="cell-subtitle">${escapeHtml(formatDate(item.date))} · ${escapeHtml(item.startTime)} - ${escapeHtml(item.endTime)}</span>
          </div>
        </article>
      `
    )
    .join("");
}

function buildQueryString(config) {
  const params = new URLSearchParams();
  if (state.query.search) params.set("search", state.query.search);
  (config.filters || []).forEach((filter) => {
    if (state.query[filter.name] && state.query[filter.name] !== "all") {
      params.set(filter.name, state.query[filter.name]);
    }
  });
  return params.toString() ? `?${params.toString()}` : "";
}

async function loadEntityData(config, sessionRole) {
  state.items = await api(`/api/${config.endpoint}${buildQueryString(config)}`);
  renderEntityTable(config, sessionRole);
}

async function loadDossiersData(sessionRole) {
  const [contracts, diplomas] = await Promise.all([api("/api/contracts"), api("/api/diplomas")]);
  state.contracts = contracts;
  state.diplomas = diplomas;
  renderDossiersTables(sessionRole);
}

async function loadAdminPanelData() {
  const [accounts, requests, everything] = await Promise.all([
    api("/api/admin/accounts"),
    api("/api/admin/requests?status=all"),
    api("/api/admin/everything")
  ]);
  state.adminAccounts = accounts;
  state.approvalRequests = requests;
  state.everything = everything;
  renderAccounts();
  renderApprovalRequests();
  renderEverything();
}

function bindEntityEvents(config, sessionRole) {
  document.getElementById("searchInput").addEventListener("input", (event) => {
    state.query.search = event.target.value.trim();
    loadEntityData(config, sessionRole).catch((error) => showToast(error.message));
  });

  document.querySelectorAll("[data-filter]").forEach((select) => {
    select.addEventListener("change", (event) => {
      state.query[event.target.dataset.filter] = event.target.value;
      loadEntityData(config, sessionRole).catch((error) => showToast(error.message));
    });
  });

  document.getElementById("refreshButton").addEventListener("click", () => {
    loadEntityData(config, sessionRole)
      .then(() => showToast("Donnees actualisees."))
      .catch((error) => showToast(error.message));
  });

  document.getElementById("exportButton").addEventListener("click", () => exportItems(config.endpoint, state.items));

  if (canDo(sessionRole, config.endpoint, "create")) {
    document.getElementById("createButton").addEventListener("click", () => openFormModal(config));
  }

  document.getElementById("tableBody").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    handleAction(button.dataset.entity, button.dataset.id, button.dataset.action, sessionRole).catch((error) => showToast(error.message));
  });
}

function bindDossiersEvents(sessionRole) {
  document.getElementById("refreshContracts").addEventListener("click", () => {
    loadDossiersData(sessionRole)
      .then(() => showToast("Dossiers actualises."))
      .catch((error) => showToast(error.message));
  });

  document.getElementById("refreshDiplomas").addEventListener("click", () => {
    loadDossiersData(sessionRole)
      .then(() => showToast("Diplomes actualises."))
      .catch((error) => showToast(error.message));
  });

  if (canDo(sessionRole, "contracts", "create")) {
    document.getElementById("addContractButton").addEventListener("click", () => openFormModal(entityConfigs.contracts));
  }

  if (canDo(sessionRole, "diplomas", "create")) {
    document.getElementById("addDiplomaButton").addEventListener("click", () => openFormModal(entityConfigs.diplomas));
  }

  document.getElementById("contractsTableBody").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    handleAction(button.dataset.entity, button.dataset.id, button.dataset.action, sessionRole).catch((error) => showToast(error.message));
  });

  document.getElementById("diplomasTableBody").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    handleAction(button.dataset.entity, button.dataset.id, button.dataset.action, sessionRole).catch((error) => showToast(error.message));
  });
}

function bindAdminPanelEvents() {
  document.getElementById("refreshAdminButton").addEventListener("click", () => {
    loadAdminPanelData()
      .then(() => showToast("Administration actualisee."))
      .catch((error) => showToast(error.message));
  });

  document.getElementById("accountForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    try {
      await api("/api/admin/accounts", {
        method: "POST",
        body: JSON.stringify(values)
      });
      form.reset();
      showToast("Compte ajoute.");
      await loadAdminPanelData();
    } catch (error) {
      showToast(error.message);
    }
  });

  document.getElementById("accountsTableBody").addEventListener("click", async (event) => {
    const button = event.target.closest("[data-account-delete]");
    if (!button) return;
    const ok = window.confirm("Supprimer ce compte ?");
    if (!ok) return;
    try {
      await api(`/api/admin/accounts/${button.dataset.accountDelete}`, { method: "DELETE" });
      showToast("Compte supprime.");
      await loadAdminPanelData();
    } catch (error) {
      showToast(error.message);
    }
  });

  document.getElementById("requestsList").addEventListener("click", async (event) => {
    const button = event.target.closest("[data-request-action]");
    if (!button) return;
    const action = button.dataset.requestAction;
    try {
      await api(`/api/admin/requests/${button.dataset.requestId}/${action}`, {
        method: "POST",
        body: JSON.stringify({})
      });
      showToast(action === "approve" ? "Demande acceptee." : "Demande refusee.");
      await loadAdminPanelData();
    } catch (error) {
      showToast(error.message);
    }
  });
}

async function init() {
  const session = await refreshSession();
  if (!session) {
    window.location.href = "./index.html";
    return;
  }

  if (!canAccessPage(session.role, page)) {
    window.location.href = "./dashboard.html";
    return;
  }

  renderShell(session);
  await loadHealth();

  if (page === "dashboard") {
    renderDashboardPage(session.role);
    await loadDashboardData(session.role);
    return;
  }

  if (page === "dossiers") {
    renderDossiersPage(session.role);
    await loadDossiersData(session.role);
    bindDossiersEvents(session.role);
    return;
  }

  if (page === "admin-panel") {
    renderAdminPanelPage();
    await loadAdminPanelData();
    bindAdminPanelEvents();
    return;
  }

  const config = entityConfigs[page];
  renderEntityPage(config, session.role);
  await loadEntityData(config, session.role);
  bindEntityEvents(config, session.role);
}

init().catch((error) => {
  console.error(error);
  showToast(error.message || "Erreur inattendue.");
});
