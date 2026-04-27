import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const port = Number(process.env.PORT || 5000);
const sessionFilePath = path.join(__dirname, ".sessions.json");

app.use(cors());
app.use(express.json({ limit: "16mb" }));
app.use(express.static(path.join(__dirname, "public")));

const nowIso = () => new Date().toISOString();
const stringId = () => crypto.randomUUID();
const sessionStore = new Map();
const sessionDurationMs = 1000 * 60 * 60 * 8;
let sessionSaveTimer = null;
const defaultAdmin = {
  displayName: "Mme Samira",
  username: "samira",
  password: "samira@2026",
  role: "admin"
};

function withMeta(item) {
  const createdAt = item.createdAt || nowIso();
  const updatedAt = item.updatedAt || createdAt;

  return {
    _id: item._id || stringId(),
    createdAt,
    updatedAt,
    ...item
  };
}

function clean(value) {
  return String(value ?? "").trim();
}

function hasOwn(payload, key) {
  return Object.prototype.hasOwnProperty.call(payload, key);
}

function normalizeUsername(value) {
  return clean(value).toLowerCase();
}

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.pbkdf2Sync(String(password), salt, 100000, 64, "sha512").toString("hex");
  return { salt, hash };
}

function verifyPassword(password, account) {
  if (!account?.passwordHash || !account?.passwordSalt) return false;
  return hashPassword(password, account.passwordSalt).hash === account.passwordHash;
}

function publicAccount(account) {
  if (!account) return null;
  const source = account.toObject ? account.toObject() : account;
  const { passwordHash, passwordSalt, ...safe } = source;
  return safe;
}

function activeSessions() {
  const now = Date.now();
  return [...sessionStore.values()].filter(
    (session) => session?.token && session?.account && Number(session.expiresAt) > now
  );
}

function persistSessions() {
  try {
    const sessions = activeSessions();
    if (!sessions.length) {
      if (fs.existsSync(sessionFilePath)) {
        fs.rmSync(sessionFilePath, { force: true });
      }
      return;
    }

    fs.writeFileSync(sessionFilePath, JSON.stringify(sessions, null, 2), "utf8");
  } catch (error) {
    console.error("Could not save sessions.", error.message);
  }
}

function persistSessionsSoon() {
  if (sessionSaveTimer) return;
  sessionSaveTimer = setTimeout(() => {
    sessionSaveTimer = null;
    persistSessions();
  }, 500);
}

function loadPersistedSessions() {
  if (!fs.existsSync(sessionFilePath)) return;

  try {
    const sessions = JSON.parse(fs.readFileSync(sessionFilePath, "utf8"));
    if (!Array.isArray(sessions)) return;

    const now = Date.now();
    for (const session of sessions) {
      if (session?.token && session?.account && Number(session.expiresAt) > now) {
        sessionStore.set(session.token, session);
      }
    }

    if (sessionStore.size !== sessions.length) {
      persistSessions();
    }
  } catch (error) {
    console.error("Could not restore saved sessions.", error.message);
  }
}

function createSession(account) {
  const safeAccount = publicAccount(account);
  const token = crypto.randomBytes(32).toString("hex");
  sessionStore.set(token, {
    token,
    account: safeAccount,
    expiresAt: Date.now() + sessionDurationMs
  });
  persistSessions();
  return { ...safeAccount, token };
}

function readBearerToken(req) {
  const header = req.get("authorization") || "";
  if (!header.toLowerCase().startsWith("bearer ")) return "";
  return header.slice(7).trim();
}

function buildSeed() {
  return {
    users: [
      {
        fullName: "FATIMA ZAHRAE EL MACKOURI",
        email: "fatima.manager@amd.ma",
        phone: "0700180933",
        city: "Sale",
        department: "Administration",
        role: "manager",
        status: "active",
        lastAccess: "2026-04-24T08:25:00.000Z"
      },
      {
        fullName: "Ikram EL HADDADI",
        email: "ikram.therapeute@amd.ma",
        phone: "0668251462",
        city: "Rabat",
        department: "Orthophonie",
        role: "therapeute",
        status: "active",
        lastAccess: "2026-04-24T07:42:00.000Z"
      },
      {
        fullName: "Khawla EL HERHARI",
        email: "khawla.reception@amd.ma",
        phone: "0698181266",
        city: "Rabat",
        department: "Accueil",
        role: "reception",
        status: "active",
        lastAccess: "2026-04-23T18:10:00.000Z"
      },
      {
        fullName: "Soukaina MOUFAKIR",
        email: "soukaina.educ@amd.ma",
        phone: "0600000001",
        city: "Rabat",
        department: "Education",
        role: "educatrice",
        status: "active",
        lastAccess: "2026-04-23T16:20:00.000Z"
      },
      {
        fullName: "Yassine CHAA",
        email: "yassine.info@amd.ma",
        phone: "0669462344",
        city: "Rabat",
        department: "Informatique",
        role: "admin",
        status: "active",
        lastAccess: "2026-04-24T09:05:00.000Z"
      },
      {
        fullName: "Doha ESSOYOUTI",
        email: "doha.user@amd.ma",
        phone: "0697018990",
        city: "Sale",
        department: "Suivi",
        role: "assistant",
        status: "inactive",
        lastAccess: "2026-04-19T14:11:00.000Z"
      }
    ].map(withMeta),
    beneficiaries: [
      {
        firstName: "Aya",
        lastName: "GHAFIRI",
        birthDate: "2015-05-01",
        city: "Rabat",
        tutor: "Ghizlan ZOUHAIR",
        gender: "feminin",
        schoolLevel: "CM2 5eme annee du primaire",
        type: "Privee",
        priority: "high"
      },
      {
        firstName: "Souhail",
        lastName: "AIT BAILA",
        birthDate: "2009-02-17",
        city: "Rabat",
        tutor: "Hassnae ECHAABI",
        gender: "masculin",
        schoolLevel: "Tronc commun",
        type: "Privee",
        priority: "medium"
      },
      {
        firstName: "Saad",
        lastName: "BELGHAZI",
        birthDate: "2011-11-22",
        city: "Rabat",
        tutor: "Mustapha BELRHAZI",
        gender: "masculin",
        schoolLevel: "2eme annee du college",
        type: "Privee",
        priority: "medium"
      },
      {
        firstName: "Ichoua",
        lastName: "CHAHD",
        birthDate: "2016-01-04",
        city: "Sale",
        tutor: "Zohra Hammani",
        gender: "feminin",
        schoolLevel: "CM2 5eme annee du primaire",
        type: "Privee",
        priority: "high"
      }
    ].map(withMeta),
    tutors: [
      { fullName: "Aziza EL HADANI", cin: "AB226483", phone: "0664682888", city: "Sale", job: "Femme de foyer", status: "active" },
      { fullName: "Karima EL AZOUZI", cin: "AB507522", phone: "0611909213", city: "Sale", job: "Femme de foyer", status: "active" },
      { fullName: "ANAS EL MRABET", cin: "AB201947", phone: "0604649982", city: "Sale", job: "Plombier", status: "active" },
      { fullName: "Mohammed ANNOUR", cin: "AB511096", phone: "0601897801", city: "Sale", job: "Journalier", status: "active" }
    ].map(withMeta),
    sessions: [
      {
        beneficiary: "Rhroumar Sara",
        therapist: "Ikram EL HADDADI",
        date: "2026-04-24",
        startTime: "13:00",
        endTime: "13:30",
        status: "terminee",
        room: "Salle 2",
        remarks: "Lecture fluide en progression. Continuer les exercices de syllabes a la maison.",
        completedAt: "2026-04-24T13:35:00.000Z"
      },
      {
        beneficiary: "Rhroumar Sara",
        therapist: "Ikram EL HADDADI",
        date: "2026-04-25",
        startTime: "17:00",
        endTime: "17:30",
        status: "programmee",
        room: "Salle 1"
      },
      {
        beneficiary: "Aya GHAFIRI",
        therapist: "Soukaina MOUFAKIR",
        date: "2026-04-26",
        startTime: "10:00",
        endTime: "10:45",
        status: "en attente",
        room: "Salle 3"
      }
    ].map(withMeta),
    payments: [
      { beneficiary: "Rhroumar Sara", type: "annuel", amount: 300, date: "2026-02-04", status: "paye", method: "cash" },
      { beneficiary: "Aya GHAFIRI", type: "mensuel", amount: 220, date: "2026-03-08", status: "paye", method: "virement" },
      { beneficiary: "Souhail AIT BAILA", type: "bilan", amount: 450, date: "2026-04-09", status: "partiel", method: "cash" },
      { beneficiary: "Saad BELGHAZI", type: "mensuel", amount: 220, date: "2026-04-16", status: "paye", method: "cash" },
      { beneficiary: "Ichoua CHAHD", type: "mensuel", amount: 220, date: "2026-04-22", status: "paye", method: "carte" }
    ].map(withMeta),
    contracts: [
      {
        fullName: "FATIMA ZAHRAE EL MACKOURI",
        contractType: "CDI",
        startDate: "2022-06-08",
        endDate: "2027-06-08",
        status: "actif"
      },
      {
        fullName: "Ikram EL HADDADI",
        contractType: "CDD",
        startDate: "2024-02-03",
        endDate: "2026-12-31",
        status: "actif"
      },
      {
        fullName: "Soukaina MOUFAKIR",
        contractType: "Stage",
        startDate: "2026-01-10",
        endDate: "2026-08-10",
        status: "en cours"
      }
    ].map(withMeta),
    diplomas: [
      {
        fullName: "FATIMA ZAHRAE EL MACKOURI",
        diploma: "Gestion des entreprises",
        institution: "FSJES Rabat",
        years: 2,
        status: "verifie"
      },
      {
        fullName: "Ikram EL HADDADI",
        diploma: "Diplome d'etat section orthophoniste",
        institution: "ISPITS Rabat",
        years: 2,
        status: "verifie"
      },
      {
        fullName: "Soukaina MOUFAKIR",
        diploma: "Licence professionnelle",
        institution: "Universite Mohammed V",
        years: 3,
        status: "verifie"
      },
      {
        fullName: "Khawla EL HERHARI",
        diploma: "Diplome qualification",
        institution: "Institut de formation Sale",
        years: 1,
        status: "a verifier"
      }
    ].map(withMeta),
    documents: [
      {
        number: "AMD-000001",
        beneficiary: "Rhroumar Sara",
        therapist: "Ikram EL HADDADI",
        type: "Bilan",
        status: "publie",
        updatedAt: "2026-04-24T10:18:00.000Z"
      },
      {
        number: "AMD-000002",
        beneficiary: "Aya GHAFIRI",
        therapist: "Soukaina MOUFAKIR",
        type: "Compte rendu",
        status: "brouillon",
        updatedAt: "2026-04-23T13:05:00.000Z"
      },
      {
        number: "AMD-000003",
        beneficiary: "Saad BELGHAZI",
        therapist: "Ikram EL HADDADI",
        type: "Suivi",
        status: "a valider",
        updatedAt: "2026-04-22T11:50:00.000Z"
      }
    ].map(withMeta)
  };
}

let memoryDb = {
  ...buildSeed(),
  authAccounts: [],
  approvalRequests: []
};
let useMongo = false;

const schemaOptions = { timestamps: true, versionKey: false };

const userSchema = new mongoose.Schema(
  {
    fullName: String,
    email: { type: String, unique: true },
    phone: String,
    city: String,
    department: String,
    role: String,
    status: String,
    lastAccess: String
  },
  schemaOptions
);

const beneficiarySchema = new mongoose.Schema(
  {
    firstName: String,
    lastName: String,
    birthDate: String,
    city: String,
    tutor: String,
    gender: String,
    schoolLevel: String,
    type: String,
    priority: String
  },
  schemaOptions
);

const tutorSchema = new mongoose.Schema(
  {
    fullName: String,
    cin: String,
    phone: String,
    city: String,
    job: String,
    status: String
  },
  schemaOptions
);

const sessionSchema = new mongoose.Schema(
  {
    beneficiary: String,
    therapist: String,
    date: String,
    startTime: String,
    endTime: String,
    status: String,
    room: String,
    remarks: String,
    remarksFileName: String,
    remarksFileType: String,
    remarksFileData: String,
    completedAt: String
  },
  schemaOptions
);

const paymentSchema = new mongoose.Schema(
  {
    beneficiary: String,
    type: String,
    amount: Number,
    date: String,
    status: String,
    method: String
  },
  schemaOptions
);

const contractSchema = new mongoose.Schema(
  {
    fullName: String,
    contractType: String,
    startDate: String,
    endDate: String,
    status: String
  },
  schemaOptions
);

const diplomaSchema = new mongoose.Schema(
  {
    fullName: String,
    diploma: String,
    institution: String,
    years: Number,
    status: String
  },
  schemaOptions
);

const documentSchema = new mongoose.Schema(
  {
    number: String,
    beneficiary: String,
    therapist: String,
    type: String,
    status: String
  },
  schemaOptions
);

const authAccountSchema = new mongoose.Schema(
  {
    displayName: String,
    username: { type: String, unique: true },
    role: String,
    status: String,
    passwordHash: String,
    passwordSalt: String,
    createdBy: String
  },
  schemaOptions
);

const approvalRequestSchema = new mongoose.Schema(
  {
    entity: String,
    action: String,
    recordId: String,
    status: String,
    before: mongoose.Schema.Types.Mixed,
    payload: mongoose.Schema.Types.Mixed,
    requestedBy: String,
    requestedByName: String,
    reviewedBy: String,
    reviewedByName: String,
    reviewedAt: String,
    decisionNote: String
  },
  schemaOptions
);

const AuthAccount = mongoose.models.AuthAccount || mongoose.model("AuthAccount", authAccountSchema);
const ApprovalRequest = mongoose.models.ApprovalRequest || mongoose.model("ApprovalRequest", approvalRequestSchema);

const entityConfigs = {
  users: {
    modelName: "User",
    schema: userSchema,
    searchKeys: ["fullName", "email", "department", "role", "city", "phone"],
    sortField: "lastAccess",
    normalize(payload, current = {}) {
      return {
        fullName: clean(payload.fullName || current.fullName),
        email: clean(payload.email || current.email).toLowerCase(),
        phone: clean(payload.phone || current.phone),
        city: clean(payload.city || current.city),
        department: clean(payload.department || current.department),
        role: clean(payload.role || current.role || "assistant"),
        status: clean(payload.status || current.status || "active"),
        lastAccess: payload.lastAccess || current.lastAccess || nowIso()
      };
    },
    validate(record) {
      if (!record.fullName || !record.email) {
        throw new Error("Nom complet et email sont obligatoires.");
      }
    }
  },
  beneficiaries: {
    modelName: "Beneficiary",
    schema: beneficiarySchema,
    searchKeys: ["firstName", "lastName", "city", "tutor", "schoolLevel", "type", "gender"],
    sortField: "updatedAt",
    normalize(payload, current = {}) {
      return {
        firstName: clean(payload.firstName || current.firstName),
        lastName: clean(payload.lastName || current.lastName),
        birthDate: clean(payload.birthDate || current.birthDate),
        city: clean(payload.city || current.city),
        tutor: clean(payload.tutor || current.tutor),
        gender: clean(payload.gender || current.gender),
        schoolLevel: clean(payload.schoolLevel || current.schoolLevel),
        type: clean(payload.type || current.type || "Privee"),
        priority: clean(payload.priority || current.priority || "medium")
      };
    },
    validate(record) {
      if (!record.firstName || !record.lastName) {
        throw new Error("Prenom et nom du beneficiaire sont obligatoires.");
      }
    }
  },
  tutors: {
    modelName: "Tutor",
    schema: tutorSchema,
    searchKeys: ["fullName", "city", "job", "cin", "phone"],
    sortField: "updatedAt",
    normalize(payload, current = {}) {
      return {
        fullName: clean(payload.fullName || current.fullName),
        cin: clean(payload.cin || current.cin),
        phone: clean(payload.phone || current.phone),
        city: clean(payload.city || current.city),
        job: clean(payload.job || current.job),
        status: clean(payload.status || current.status || "active")
      };
    },
    validate(record) {
      if (!record.fullName) {
        throw new Error("Nom du tuteur obligatoire.");
      }
    }
  },
  sessions: {
    modelName: "Session",
    schema: sessionSchema,
    searchKeys: ["beneficiary", "therapist", "status", "room", "date", "remarks", "remarksFileName"],
    sortField: "date",
    normalize(payload, current = {}) {
      return {
        beneficiary: clean(payload.beneficiary || current.beneficiary),
        therapist: clean(payload.therapist || current.therapist),
        date: clean(payload.date || current.date),
        startTime: clean(payload.startTime || current.startTime),
        endTime: clean(payload.endTime || current.endTime),
        status: clean(payload.status || current.status || "programmee"),
        room: clean(payload.room || current.room),
        remarks: hasOwn(payload, "remarks") ? clean(payload.remarks) : clean(current.remarks),
        remarksFileName: hasOwn(payload, "remarksFileName") ? clean(payload.remarksFileName) : clean(current.remarksFileName),
        remarksFileType: hasOwn(payload, "remarksFileType") ? clean(payload.remarksFileType) : clean(current.remarksFileType),
        remarksFileData: hasOwn(payload, "remarksFileData") ? clean(payload.remarksFileData) : clean(current.remarksFileData),
        completedAt: hasOwn(payload, "completedAt") ? clean(payload.completedAt) : clean(current.completedAt)
      };
    },
    validate(record) {
      if (!record.beneficiary || !record.therapist || !record.date) {
        throw new Error("Beneficiaire, therapeute et date sont obligatoires.");
      }
    }
  },
  payments: {
    modelName: "Payment",
    schema: paymentSchema,
    searchKeys: ["beneficiary", "type", "status", "method", "date"],
    sortField: "date",
    normalize(payload, current = {}) {
      return {
        beneficiary: clean(payload.beneficiary || current.beneficiary),
        type: clean(payload.type || current.type),
        amount: Number(payload.amount ?? current.amount ?? 0),
        date: clean(payload.date || current.date),
        status: clean(payload.status || current.status || "paye"),
        method: clean(payload.method || current.method || "cash")
      };
    },
    validate(record) {
      if (!record.beneficiary || !record.type) {
        throw new Error("Beneficiaire et type de paiement sont obligatoires.");
      }
    }
  },
  contracts: {
    modelName: "Contract",
    schema: contractSchema,
    searchKeys: ["fullName", "contractType", "status", "startDate", "endDate"],
    sortField: "startDate",
    normalize(payload, current = {}) {
      return {
        fullName: clean(payload.fullName || current.fullName),
        contractType: clean(payload.contractType || current.contractType),
        startDate: clean(payload.startDate || current.startDate),
        endDate: clean(payload.endDate || current.endDate),
        status: clean(payload.status || current.status || "actif")
      };
    },
    validate(record) {
      if (!record.fullName || !record.contractType) {
        throw new Error("Nom et type de contrat sont obligatoires.");
      }
    }
  },
  diplomas: {
    modelName: "Diploma",
    schema: diplomaSchema,
    searchKeys: ["fullName", "diploma", "institution", "status"],
    sortField: "updatedAt",
    normalize(payload, current = {}) {
      return {
        fullName: clean(payload.fullName || current.fullName),
        diploma: clean(payload.diploma || current.diploma),
        institution: clean(payload.institution || current.institution),
        years: Number(payload.years ?? current.years ?? 0),
        status: clean(payload.status || current.status || "verifie")
      };
    },
    validate(record) {
      if (!record.fullName || !record.diploma) {
        throw new Error("Nom et diplome sont obligatoires.");
      }
    }
  },
  documents: {
    modelName: "Document",
    schema: documentSchema,
    searchKeys: ["number", "beneficiary", "therapist", "type", "status"],
    sortField: "updatedAt",
    normalize(payload, current = {}) {
      return {
        number: clean(payload.number || current.number),
        beneficiary: clean(payload.beneficiary || current.beneficiary),
        therapist: clean(payload.therapist || current.therapist),
        type: clean(payload.type || current.type),
        status: clean(payload.status || current.status || "brouillon")
      };
    },
    validate(record) {
      if (!record.number || !record.beneficiary) {
        throw new Error("Numero et beneficiaire du document sont obligatoires.");
      }
    }
  }
};

const models = Object.fromEntries(
  Object.entries(entityConfigs).map(([name, config]) => {
    const model = mongoose.models[config.modelName] || mongoose.model(config.modelName, config.schema);
    return [name, model];
  })
);

async function connectMongo() {
  if (!process.env.MONGODB_URI) {
    console.log("MongoDB URI not found. Running with demo memory data.");
    return;
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI);

    const seed = buildSeed();
    await Promise.all(
      Object.entries(models).map(async ([name, model]) => {
        const count = await model.countDocuments();
        if (count === 0) {
          await model.insertMany(seed[name].map(({ _id, ...item }) => item));
        }
      })
    );

    useMongo = true;
    console.log("MongoDB connected successfully.");
  } catch (error) {
    console.error("MongoDB connection failed. Falling back to demo memory data.", error.message);
  }
}

function buildAccount({ displayName, username, password, role = "user", createdBy = "system" }) {
  const passwordData = hashPassword(password);
  return withMeta({
    displayName: clean(displayName || username),
    username: normalizeUsername(username),
    role: clean(role || "user"),
    status: "active",
    passwordHash: passwordData.hash,
    passwordSalt: passwordData.salt,
    createdBy
  });
}

async function ensureAuthSeed() {
  if (useMongo) {
    const existing = await AuthAccount.findOne({ username: defaultAdmin.username }).lean();
    if (!existing) {
      const account = buildAccount(defaultAdmin);
      const { _id, ...payload } = account;
      await AuthAccount.create(payload);
    }
    return;
  }

  const exists = memoryDb.authAccounts.some((account) => account.username === defaultAdmin.username);
  if (!exists) {
    memoryDb.authAccounts.push(buildAccount(defaultAdmin));
  }
}

async function findAccountByUsername(username) {
  const normalized = normalizeUsername(username);
  if (useMongo) {
    return AuthAccount.findOne({ username: normalized, status: "active" }).lean();
  }
  return memoryDb.authAccounts.find((account) => account.username === normalized && account.status === "active") || null;
}

async function listAuthAccounts() {
  const accounts = useMongo ? await AuthAccount.find().sort({ createdAt: -1 }).lean() : [...memoryDb.authAccounts].reverse();
  return accounts.map(publicAccount);
}

async function createAuthAccount(payload, createdBy) {
  const username = normalizeUsername(payload.username);
  if (!username || !payload.password) {
    throw new Error("Nom d'utilisateur et mot de passe sont obligatoires.");
  }

  const exists = await findAccountByUsername(username);
  if (exists) {
    throw new Error("Ce nom d'utilisateur existe deja.");
  }

  const role = ["admin", "user", "prof"].includes(clean(payload.role)) ? clean(payload.role) : "user";
  const account = buildAccount({
    displayName: payload.displayName,
    username,
    password: payload.password,
    role,
    createdBy
  });

  if (useMongo) {
    const { _id, ...savedPayload } = account;
    const created = await AuthAccount.create(savedPayload);
    return publicAccount(created);
  }

  memoryDb.authAccounts.unshift(account);
  return publicAccount(account);
}

async function deleteAuthAccount(id) {
  const accounts = useMongo ? await AuthAccount.find().lean() : memoryDb.authAccounts;
  const target = accounts.find((account) => String(account._id) === String(id));
  if (!target) return null;

  const adminCount = accounts.filter((account) => account.role === "admin" && account.status === "active").length;
  if (target.role === "admin" && adminCount <= 1) {
    throw new Error("Impossible de supprimer le dernier admin.");
  }

  if (useMongo) {
    return AuthAccount.findByIdAndDelete(id, { lean: true });
  }

  memoryDb.authAccounts = memoryDb.authAccounts.filter((account) => account._id !== id);
  return target;
}

function getSessionFromRequest(req) {
  const token = readBearerToken(req);
  const session = sessionStore.get(token);
  if (!session || session.expiresAt < Date.now()) {
    if (token && sessionStore.delete(token)) {
      persistSessions();
    }
    return null;
  }

  session.expiresAt = Date.now() + sessionDurationMs;
  persistSessionsSoon();
  return session;
}

function requireAuth(req, res, next) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return res.status(401).json({ message: "Connexion obligatoire." });
  }
  req.account = session.account;
  req.token = session.token;
  return next();
}

function requireAdmin(req, res, next) {
  if (req.account?.role !== "admin") {
    return res.status(403).json({ message: "Acces admin obligatoire." });
  }
  return next();
}

function canWriteDirectly(account, entityName, action) {
  if (account?.role === "admin") return true;
  return account?.role === "prof" && entityName === "sessions" && action === "update";
}

function canCreateDirectly(account, entityName) {
  if (account?.role === "admin") return true;
  if (account?.role === "user") return ["users", "beneficiaries"].includes(entityName);
  return false;
}

async function createApprovalRequest({ entity, action, recordId, before, payload, requestedBy }) {
  const request = withMeta({
    entity,
    action,
    recordId,
    status: "pending",
    before,
    payload,
    requestedBy: requestedBy?._id || requestedBy?.username || "",
    requestedByName: requestedBy?.displayName || requestedBy?.username || "Utilisateur"
  });

  if (useMongo) {
    const { _id, ...savedPayload } = request;
    const created = await ApprovalRequest.create(savedPayload);
    return created.toObject();
  }

  memoryDb.approvalRequests.unshift(request);
  return request;
}

async function listApprovalRequests(query = {}) {
  const status = clean(query.status || "pending");
  const filter = status && status !== "all" ? { status } : {};
  const requests = useMongo
    ? await ApprovalRequest.find(filter).sort({ createdAt: -1 }).lean()
    : memoryDb.approvalRequests.filter((item) => !filter.status || item.status === filter.status);
  return requests;
}

async function findApprovalRequest(id) {
  if (useMongo) {
    return ApprovalRequest.findById(id).lean();
  }
  return memoryDb.approvalRequests.find((item) => item._id === id) || null;
}

async function saveApprovalRequest(id, patch) {
  if (useMongo) {
    return ApprovalRequest.findByIdAndUpdate(id, patch, { new: true, lean: true });
  }

  const index = memoryDb.approvalRequests.findIndex((item) => item._id === id);
  if (index === -1) return null;
  memoryDb.approvalRequests[index] = { ...memoryDb.approvalRequests[index], ...patch, updatedAt: nowIso() };
  return memoryDb.approvalRequests[index];
}

async function getEverything() {
  const entries = await Promise.all(
    Object.keys(entityConfigs).map(async (name) => [name, await listRecords(name)])
  );
  return {
    entities: Object.fromEntries(entries),
    accounts: await listAuthAccounts(),
    requests: await listApprovalRequests({ status: "all" })
  };
}

function applySearch(items, query = {}, searchKeys = []) {
  let filtered = [...items];

  if (query.search) {
    const term = String(query.search).toLowerCase();
    filtered = filtered.filter((item) =>
      searchKeys.some((key) => String(item[key] || "").toLowerCase().includes(term))
    );
  }

  if (query.status && query.status !== "all") {
    filtered = filtered.filter((item) => item.status === query.status);
  }

  if (query.role && query.role !== "all") {
    filtered = filtered.filter((item) => item.role === query.role);
  }

  return filtered;
}

function sortItems(items, field = "updatedAt") {
  return [...items].sort((a, b) => {
    const aValue = a[field] || a.updatedAt || a.createdAt || "";
    const bValue = b[field] || b.updatedAt || b.createdAt || "";
    return new Date(bValue) - new Date(aValue);
  });
}

async function getCollection(name) {
  if (useMongo) {
    return models[name].find().lean();
  }
  return memoryDb[name];
}

async function getOne(name, id) {
  if (useMongo) {
    return models[name].findById(id).lean();
  }
  return memoryDb[name].find((item) => item._id === id) || null;
}

async function listRecords(name, query = {}) {
  const config = entityConfigs[name];
  const items = await getCollection(name);
  return sortItems(applySearch(items, query, config.searchKeys), config.sortField);
}

async function createRecord(name, payload) {
  const config = entityConfigs[name];
  const record = config.normalize(payload);
  config.validate(record);

  if (useMongo) {
    const created = await models[name].create(record);
    return created.toObject();
  }

  const saved = withMeta(record);
  memoryDb[name] = [saved, ...memoryDb[name]];
  return saved;
}

async function updateRecord(name, id, payload) {
  const config = entityConfigs[name];

  if (useMongo) {
    const current = await models[name].findById(id);
    if (!current) return null;
    const updated = config.normalize(payload, current.toObject());
    config.validate(updated);
    return models[name].findByIdAndUpdate(id, updated, { new: true, lean: true });
  }

  const index = memoryDb[name].findIndex((item) => item._id === id);
  if (index === -1) return null;

  const updated = {
    ...memoryDb[name][index],
    ...config.normalize(payload, memoryDb[name][index]),
    updatedAt: nowIso()
  };

  config.validate(updated);
  memoryDb[name][index] = updated;
  return updated;
}

async function deleteRecord(name, id) {
  if (useMongo) {
    return models[name].findByIdAndDelete(id, { lean: true });
  }

  const before = memoryDb[name].length;
  memoryDb[name] = memoryDb[name].filter((item) => item._id !== id);
  return before !== memoryDb[name].length;
}

function buildMonthlyPayments(payments) {
  const months = new Map();

  payments.forEach((payment) => {
    const key = new Date(payment.date).toLocaleDateString("fr-FR", { month: "short" });
    months.set(key, (months.get(key) || 0) + Number(payment.amount || 0));
  });

  return [...months.entries()].map(([label, total]) => ({ label, total }));
}

async function getOverview() {
  const [users, beneficiaries, tutors, sessions, payments, contracts, diplomas, documents] = await Promise.all([
    getCollection("users"),
    getCollection("beneficiaries"),
    getCollection("tutors"),
    getCollection("sessions"),
    getCollection("payments"),
    getCollection("contracts"),
    getCollection("diplomas"),
    getCollection("documents")
  ]);

  const activeUsers = users.filter((item) => item.status === "active").length;
  const managers = users.filter((item) => ["manager", "admin"].includes(item.role)).length;
  const pendingDocs = documents.filter((item) => item.status !== "publie").length;
  const revenue = payments.reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const upcomingSessions = [...sessions]
    .sort((a, b) => new Date(`${a.date}T${a.startTime}`) - new Date(`${b.date}T${b.startTime}`))
    .slice(0, 6);

  const roleDistribution = Object.entries(
    users.reduce((acc, item) => {
      acc[item.role] = (acc[item.role] || 0) + 1;
      return acc;
    }, {})
  ).map(([label, value]) => ({ label, value }));

  const activity = sortItems(
    [
      ...users.map((item) => ({
        title: `Connexion utilisateur: ${item.fullName}`,
        subtitle: `${item.role} · ${item.status}`,
        date: item.lastAccess || item.updatedAt
      })),
      ...documents.map((item) => ({
        title: `Document ${item.number}`,
        subtitle: `${item.type} · ${item.status}`,
        date: item.updatedAt
      })),
      ...payments.map((item) => ({
        title: `Paiement ${item.type}`,
        subtitle: `${item.beneficiary} · ${item.amount} DH`,
        date: item.date
      }))
    ],
    "date"
  ).slice(0, 8);

  return {
    stats: {
      totalUsers: users.length,
      activeUsers,
      totalBeneficiaries: beneficiaries.length,
      totalTutors: tutors.length,
      totalSessions: sessions.length,
      totalDocuments: documents.length,
      totalContracts: contracts.length,
      totalDiplomas: diplomas.length,
      monthlyRevenue: revenue,
      managers,
      pendingDocs
    },
    monthlyPayments: buildMonthlyPayments(payments),
    roleDistribution,
    upcomingSessions,
    activity
  };
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, storage: useMongo ? "mongo" : "memory" });
});

app.post("/api/auth/login", async (req, res) => {
  const username = normalizeUsername(req.body.username || req.body.displayName);
  const password = String(req.body.password || "");
  const requestedMode = clean(req.body.mode || req.body.role || "user");
  const account = await findAccountByUsername(username);

  if (!account || !verifyPassword(password, account)) {
    return res.status(401).json({ message: "Nom ou mot de passe invalide." });
  }

  if (requestedMode === "admin" && account.role !== "admin") {
    return res.status(403).json({ message: "Ce compte n'est pas admin." });
  }

  if (requestedMode !== "admin" && account.role === "admin") {
    return res.status(403).json({ message: "Choisissez le mode Admin pour ce compte." });
  }

  res.json(createSession(account));
});

app.use("/api", requireAuth);

app.get("/api/auth/me", (req, res) => {
  res.json(req.account);
});

app.post("/api/auth/logout", (req, res) => {
  if (req.token && sessionStore.delete(req.token)) {
    persistSessions();
  }
  res.json({ ok: true });
});

app.get("/api/admin/accounts", requireAdmin, async (_req, res) => {
  res.json(await listAuthAccounts());
});

app.post("/api/admin/accounts", requireAdmin, async (req, res) => {
  try {
    const account = await createAuthAccount(req.body, req.account.username);
    res.status(201).json(account);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.delete("/api/admin/accounts/:id", requireAdmin, async (req, res) => {
  try {
    const deleted = await deleteAuthAccount(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Compte introuvable." });
    }
    res.json({ ok: true });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.get("/api/admin/requests", requireAdmin, async (req, res) => {
  res.json(await listApprovalRequests(req.query));
});

app.get("/api/admin/everything", requireAdmin, async (_req, res) => {
  res.json(await getEverything());
});

app.post("/api/admin/requests/:id/reject", requireAdmin, async (req, res) => {
  const request = await findApprovalRequest(req.params.id);
  if (!request) {
    return res.status(404).json({ message: "Demande introuvable." });
  }
  if (request.status !== "pending") {
    return res.status(400).json({ message: "Cette demande est deja traitee." });
  }

  const updated = await saveApprovalRequest(req.params.id, {
    status: "rejected",
    reviewedBy: req.account.username,
    reviewedByName: req.account.displayName,
    reviewedAt: nowIso(),
    decisionNote: clean(req.body.note)
  });
  res.json(updated);
});

app.post("/api/admin/requests/:id/approve", requireAdmin, async (req, res) => {
  const request = await findApprovalRequest(req.params.id);
  if (!request) {
    return res.status(404).json({ message: "Demande introuvable." });
  }
  if (request.status !== "pending") {
    return res.status(400).json({ message: "Cette demande est deja traitee." });
  }
  if (!entityConfigs[request.entity]) {
    return res.status(400).json({ message: "Type de donnee invalide." });
  }

  const result =
    request.action === "delete"
      ? await deleteRecord(request.entity, request.recordId)
      : await updateRecord(request.entity, request.recordId, request.payload);

  if (!result) {
    return res.status(404).json({ message: "Element introuvable." });
  }

  const updated = await saveApprovalRequest(req.params.id, {
    status: "approved",
    reviewedBy: req.account.username,
    reviewedByName: req.account.displayName,
    reviewedAt: nowIso(),
    decisionNote: clean(req.body.note)
  });
  res.json({ request: updated, result });
});

app.get("/api/overview", async (_req, res) => {
  res.json(await getOverview());
});

for (const name of Object.keys(entityConfigs)) {
  app.get(`/api/${name}`, async (req, res) => {
    res.json(await listRecords(name, req.query));
  });

  app.get(`/api/${name}/:id`, async (req, res) => {
    const item = await getOne(name, req.params.id);
    if (!item) {
      return res.status(404).json({ message: "Element introuvable." });
    }
    res.json(item);
  });

  app.post(`/api/${name}`, async (req, res) => {
    try {
      if (!canCreateDirectly(req.account, name)) {
        return res.status(403).json({ message: "Creation non autorisee pour ce compte." });
      }
      const created = await createRecord(name, req.body);
      res.status(201).json(created);
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  });

  app.put(`/api/${name}/:id`, async (req, res) => {
    try {
      if (!canWriteDirectly(req.account, name, "update")) {
        const current = await getOne(name, req.params.id);
        if (!current) {
          return res.status(404).json({ message: "Element introuvable." });
        }
        const config = entityConfigs[name];
        const payload = config.normalize(req.body, current);
        config.validate(payload);
        const request = await createApprovalRequest({
          entity: name,
          action: "update",
          recordId: req.params.id,
          before: current,
          payload,
          requestedBy: req.account
        });
        return res.status(202).json({ pendingApproval: true, message: "Demande de modification envoyee a l'admin.", request });
      }

      const updated = await updateRecord(name, req.params.id, req.body);
      if (!updated) {
        return res.status(404).json({ message: "Element introuvable." });
      }
      res.json(updated);
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  });

  app.delete(`/api/${name}/:id`, async (req, res) => {
    if (!canWriteDirectly(req.account, name, "delete")) {
      const current = await getOne(name, req.params.id);
      if (!current) {
        return res.status(404).json({ message: "Element introuvable." });
      }
      const request = await createApprovalRequest({
        entity: name,
        action: "delete",
        recordId: req.params.id,
        before: current,
        payload: null,
        requestedBy: req.account
      });
      return res.status(202).json({ pendingApproval: true, message: "Demande de suppression envoyee a l'admin.", request });
    }

    const deleted = await deleteRecord(name, req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Element introuvable." });
    }
    res.json({ ok: true });
  });
}

app.get("/{*path}", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

loadPersistedSessions();
await connectMongo();
await ensureAuthSeed();

app.listen(port, () => {
  console.log(`Admin dashboard running on http://localhost:${port}`);
});
