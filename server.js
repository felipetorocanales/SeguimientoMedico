import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import {
  DEMO_ACCOUNT,
  DEMO_PATIENTS,
  DEMO_CONSULTATIONS,
  DEMO_EXAMS,
  DEMO_MEDICATIONS,
} from './demo-seed-data.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const configPath = path.join(__dirname, 'firebase-applet-config.json');
if (!fs.existsSync(configPath)) {
  console.error('Missing firebase-applet-config.json in', __dirname);
  process.exit(1);
}

const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const databaseId = firebaseConfig.firestoreDatabaseId;
if (!firebaseConfig.projectId || !databaseId) {
  console.error('firebase-applet-config.json must contain projectId and firestoreDatabaseId.');
  process.exit(1);
}

const adminApp =
  getApps().length > 0
    ? getApps()[0]
    : initializeApp({ projectId: firebaseConfig.projectId });

const adminDb = getFirestore(adminApp, databaseId);
const adminAuth = getAuth(adminApp);

const ADMIN_EMAIL = 'felipetoro.c@gmail.com';
const LOGIN_DEBOUNCE_MS = 30 * 60 * 1000;
const UID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;

const DEFAULT_SPECIALTIES = [
  'Pediatría',
  'Broncopulmonar Infantil',
  'Medicina Interna',
  'Cardiología',
  'Alergología e Inmunología',
  'Neurología',
  'Endocrinología',
  'Dermatología',
  'Oftalmología',
  'Kinesiología',
];

const DEMO_COLLECTIONS = [
  { name: 'demo_patients', items: DEMO_PATIENTS, sentinelId: 'demo-pat-1' },
  { name: 'demo_consultations', items: DEMO_CONSULTATIONS, sentinelId: 'demo-con-1' },
  { name: 'demo_exams', items: DEMO_EXAMS, sentinelId: 'demo-ex-1' },
  { name: 'demo_medications', items: DEMO_MEDICATIONS, sentinelId: 'demo-med-1' },
];

let seedPromise = null;
let seededOnce = false;

async function runDemoSeed() {
  const checks = await Promise.all(
    DEMO_COLLECTIONS.map(({ name, sentinelId }) =>
      adminDb.collection(name).doc(sentinelId).get()
    )
  );

  const missing = DEMO_COLLECTIONS.filter((_, idx) => !checks[idx].exists);
  if (missing.length === 0) {
    seededOnce = true;
    return;
  }

  const batch = adminDb.batch();
  for (const collectionSpec of missing) {
    for (const item of collectionSpec.items) {
      const ref = adminDb.collection(collectionSpec.name).doc(item.id);
      batch.set(ref, item.data, { merge: false });
    }
  }
  await batch.commit();
  seededOnce = true;
}

async function ensureDemoSeeded() {
  if (seededOnce) return;
  if (!seedPromise) {
    seedPromise = runDemoSeed().finally(() => {
      seedPromise = null;
    });
  }
  await seedPromise;
}

function isVerifiedAdmin(decoded) {
  return Boolean(
    decoded?.email &&
      String(decoded.email).toLowerCase() === ADMIN_EMAIL &&
      decoded.email_verified === true
  );
}

function extractBearerToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

function parseDeviceSummary(userAgentRaw) {
  const ua = String(userAgentRaw || '');
  if (!ua) return 'Navegador web';

  let browser = 'Navegador';
  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/OPR\//i.test(ua) || /Opera/i.test(ua)) browser = 'Opera';
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = 'Chrome';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = 'Safari';

  let os = 'Web';
  if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
  else if (/Linux/i.test(ua)) os = 'Linux';

  return `${browser} · ${os}`.slice(0, 120);
}

function toSafeIso(value, fallbackIso) {
  if (!value) return fallbackIso;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return fallbackIso;
  return parsed.toISOString();
}

async function ensureSystemSettings() {
  const ref = adminDb.collection('system_settings').doc('general');
  const snap = await ref.get();
  if (snap.exists) {
    const data = snap.data() || {};
    return {
      demoEnabled: typeof data.demoEnabled === 'boolean' ? data.demoEnabled : true,
      announcementEnabled:
        typeof data.announcementEnabled === 'boolean' ? data.announcementEnabled : false,
      announcementText: typeof data.announcementText === 'string' ? data.announcementText : '',
      specialties: Array.isArray(data.specialties) && data.specialties.length > 0
        ? data.specialties.map((s) => String(s)).filter(Boolean)
        : DEFAULT_SPECIALTIES,
      updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : new Date().toISOString(),
      updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : 'sistema',
    };
  }

  const nowIso = new Date().toISOString();
  const defaults = {
    demoEnabled: true,
    announcementEnabled: false,
    announcementText: '',
    specialties: DEFAULT_SPECIALTIES,
    updatedAt: nowIso,
    updatedBy: 'sistema',
  };
  await ref.set(defaults);
  return defaults;
}

async function requireAuth(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Se requiere iniciar sesión.' });
    return;
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.authUser = decoded;
    next();
  } catch (err) {
    console.error('Token verification failed:', err?.code || err?.message || err);
    res.status(401).json({ error: 'Sesión inválida o expirada.' });
  }
}

async function requireAdmin(req, res, next) {
  await requireAuth(req, res, () => {
    if (!isVerifiedAdmin(req.authUser)) {
      res.status(403).json({ error: 'Acceso restringido a administradores.' });
      return;
    }
    next();
  });
}

function mapSnapshot(snapshot) {
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
}

function countByOwner(snapshot) {
  const counts = new Map();
  for (const doc of snapshot.docs) {
    const ownerId = doc.data()?.ownerId;
    if (!ownerId) continue;
    counts.set(ownerId, (counts.get(ownerId) || 0) + 1);
  }
  return counts;
}

async function syncMissingAuthUsers() {
  try {
    const listRes = await adminAuth.listUsers(1000);
    if (!listRes.users || listRes.users.length === 0) return;

    const existingSnap = await adminDb.collection('user_accounts').select('uid').get();
    const existingIds = new Set(existingSnap.docs.map((d) => d.id));
    const missingUsers = listRes.users.filter((u) => !existingIds.has(u.uid));
    if (missingUsers.length === 0) return;

    const nowIso = new Date().toISOString();
    const chunks = [];
    for (let i = 0; i < missingUsers.length; i += 400) {
      chunks.push(missingUsers.slice(i, i + 400));
    }

    for (const chunk of chunks) {
      const batch = adminDb.batch();
      for (const u of chunk) {
        const email = String(u.email || '').toLowerCase();
        const isAdmin = email === ADMIN_EMAIL && u.emailVerified === true;
        const createdIso = toSafeIso(u.metadata?.creationTime, nowIso);
        const lastSignInIso = toSafeIso(u.metadata?.lastSignInTime, createdIso);
        const ref = adminDb.collection('user_accounts').doc(u.uid);
        batch.set(ref, {
          uid: u.uid,
          email,
          displayName: String(u.displayName || email || 'Usuario').slice(0, 120),
          photoURL: String(u.photoURL || '').slice(0, 500),
          role: isAdmin ? 'admin' : 'user',
          status: !isAdmin && u.disabled ? 'disabled' : 'active',
          firstLoginAt: createdIso,
          lastLoginAt: lastSignInIso,
          lastSeenAt: lastSignInIso,
          loginCount: 1,
          adminNotes: '',
          createdAt: createdIso,
          updatedAt: nowIso,
        });
      }
      await batch.commit();
    }
  } catch (err) {
    console.warn('Best-effort auth user sync skipped:', err?.code || err?.message || err);
  }
}

const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ ok: true, status: 'healthy' });
});

app.get('/api/settings/public', async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const settings = await ensureSystemSettings();
    res.status(200).json({
      demoEnabled: settings.demoEnabled,
      announcementEnabled: settings.announcementEnabled,
      announcementText: settings.announcementText,
      specialties: settings.specialties,
    });
  } catch (err) {
    console.error('Failed to serve /api/settings/public:', err);
    res.status(503).json({
      error: 'No pudimos cargar la configuración del sistema.',
    });
  }
});

app.get('/api/demo', async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    await ensureDemoSeeded();
    const [patientsSnap, consultationsSnap, examsSnap, medicationsSnap] = await Promise.all([
      adminDb.collection('demo_patients').get(),
      adminDb.collection('demo_consultations').get(),
      adminDb.collection('demo_exams').get(),
      adminDb.collection('demo_medications').get(),
    ]);

    const patients = mapSnapshot(patientsSnap).sort((a, b) =>
      String(a.name || '').localeCompare(String(b.name || ''), 'es')
    );

    const consultations = mapSnapshot(consultationsSnap).sort((a, b) => {
      const keyA = `${a.date || ''} ${a.time || '00:00'}`;
      const keyB = `${b.date || ''} ${b.time || '00:00'}`;
      return keyB.localeCompare(keyA);
    });

    const exams = mapSnapshot(examsSnap).sort((a, b) =>
      String(b.date || '').localeCompare(String(a.date || ''))
    );

    const medications = mapSnapshot(medicationsSnap).sort((a, b) => {
      if (Boolean(a.active) !== Boolean(b.active)) return a.active ? -1 : 1;
      return String(a.name || '').localeCompare(String(b.name || ''), 'es');
    });

    res.status(200).json({
      demoAccount: DEMO_ACCOUNT,
      patients,
      consultations,
      exams,
      medications,
    });
  } catch (err) {
    console.error('Failed to serve /api/demo:', err);
    res.status(503).json({
      error: 'No pudimos cargar los datos de demostración en este momento.',
    });
  }
});

app.post('/api/session/track', requireAuth, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const decoded = req.authUser;
    const requestedType = req.body?.eventType === 'login' ? 'login' : 'session';
    const isAdmin = isVerifiedAdmin(decoded);
    const nowIso = new Date().toISOString();
    const nowMs = Date.now();
    const deviceSummary = parseDeviceSummary(req.headers['user-agent']);

    const email = String(decoded.email || '').toLowerCase().slice(0, 320);
    const displayName = String(decoded.name || email || 'Usuario').slice(0, 120);
    const photoURL = String(decoded.picture || '').slice(0, 500);

    const userRef = adminDb.collection('user_accounts').doc(decoded.uid);
    let shouldLogLogin = false;
    let userAccount = null;

    await adminDb.runTransaction(async (tx) => {
      const snap = await tx.get(userRef);
      if (!snap.exists) {
        shouldLogLogin = true;
        userAccount = {
          uid: decoded.uid,
          email,
          displayName,
          photoURL,
          role: isAdmin ? 'admin' : 'user',
          status: 'active',
          firstLoginAt: nowIso,
          lastLoginAt: nowIso,
          lastSeenAt: nowIso,
          loginCount: 1,
          adminNotes: '',
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        tx.set(userRef, userAccount);
        return;
      }

      const existing = snap.data() || {};
      const lastLoginMs = existing.lastLoginAt ? new Date(existing.lastLoginAt).getTime() : 0;
      const elapsedSinceLogin = Number.isNaN(lastLoginMs) ? Infinity : nowMs - lastLoginMs;
      shouldLogLogin = requestedType === 'login' || elapsedSinceLogin > LOGIN_DEBOUNCE_MS;

      const nextStatus = isAdmin
        ? 'active'
        : existing.status === 'disabled'
        ? 'disabled'
        : 'active';

      const nextLoginCount = shouldLogLogin
        ? (Number(existing.loginCount) || 0) + 1
        : Number(existing.loginCount) || 1;

      const nextLastLoginAt = shouldLogLogin
        ? nowIso
        : String(existing.lastLoginAt || nowIso);

      userAccount = {
        uid: decoded.uid,
        email: email || String(existing.email || ''),
        displayName: displayName || String(existing.displayName || 'Usuario'),
        photoURL: photoURL || String(existing.photoURL || ''),
        role: isAdmin ? 'admin' : 'user',
        status: nextStatus,
        firstLoginAt: String(existing.firstLoginAt || existing.createdAt || nowIso),
        lastLoginAt: nextLastLoginAt,
        lastSeenAt: nowIso,
        loginCount: nextLoginCount,
        adminNotes: String(existing.adminNotes || ''),
        createdAt: String(existing.createdAt || nowIso),
        updatedAt: nowIso,
      };
      tx.set(userRef, userAccount);
    });

    if (shouldLogLogin) {
      await adminDb.collection('login_logs').add({
        uid: decoded.uid,
        email,
        displayName,
        eventType: 'login',
        details: 'Inicio de sesión con Google',
        deviceSummary,
        createdAt: nowIso,
      });
    }

    res.status(200).json({ isAdmin, userAccount });
  } catch (err) {
    console.error('Failed to track session:', err);
    res.status(503).json({ error: 'No pudimos registrar la sesión en este momento.' });
  }
});

app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    await syncMissingAuthUsers();

    const [
      usersSnap,
      logsSnap,
      settings,
      patientsSnap,
      consultationsSnap,
      examsSnap,
      medicationsSnap,
    ] = await Promise.all([
      adminDb.collection('user_accounts').get(),
      adminDb.collection('login_logs').orderBy('createdAt', 'desc').limit(100).get(),
      ensureSystemSettings(),
      adminDb.collection('patients').select('ownerId').get(),
      adminDb.collection('consultations').select('ownerId').get(),
      adminDb.collection('exams').select('ownerId').get(),
      adminDb.collection('medications').select('ownerId').get(),
    ]);

    const patientCounts = countByOwner(patientsSnap);
    const consultationCounts = countByOwner(consultationsSnap);
    const examCounts = countByOwner(examsSnap);
    const medicationCounts = countByOwner(medicationsSnap);

    const nowMs = Date.now();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;

    let activeUsers = 0;
    let disabledUsers = 0;
    let activeLast7d = 0;
    let activeLast30d = 0;
    let totalLogins = 0;

    const users = usersSnap.docs
      .map((doc) => {
        const d = doc.data() || {};
        const uid = String(d.uid || doc.id);
        const status = d.status === 'disabled' ? 'disabled' : 'active';
        const loginCount = Number(d.loginCount) || 0;
        const lastSeenMs = d.lastSeenAt ? new Date(d.lastSeenAt).getTime() : 0;
        const ageMs = Number.isNaN(lastSeenMs) ? Infinity : nowMs - lastSeenMs;

        if (status === 'disabled') disabledUsers += 1;
        else activeUsers += 1;

        if (ageMs <= sevenDaysMs) activeLast7d += 1;
        if (ageMs <= thirtyDaysMs) activeLast30d += 1;
        totalLogins += loginCount;

        return {
          uid,
          email: String(d.email || ''),
          displayName: String(d.displayName || d.email || 'Usuario'),
          photoURL: String(d.photoURL || ''),
          role: d.role === 'admin' ? 'admin' : 'user',
          status,
          firstLoginAt: String(d.firstLoginAt || d.createdAt || ''),
          lastLoginAt: String(d.lastLoginAt || d.lastSeenAt || ''),
          lastSeenAt: String(d.lastSeenAt || d.lastLoginAt || ''),
          loginCount,
          adminNotes: String(d.adminNotes || ''),
          createdAt: String(d.createdAt || ''),
          updatedAt: String(d.updatedAt || ''),
          activity: {
            patients: patientCounts.get(uid) || 0,
            consultations: consultationCounts.get(uid) || 0,
            exams: examCounts.get(uid) || 0,
            medications: medicationCounts.get(uid) || 0,
          },
        };
      })
      .sort((a, b) => String(b.lastSeenAt || '').localeCompare(String(a.lastSeenAt || '')));

    const loginLogs = logsSnap.docs.map((doc) => {
      const d = doc.data() || {};
      return {
        id: doc.id,
        uid: String(d.uid || ''),
        email: String(d.email || ''),
        displayName: String(d.displayName || d.email || 'Usuario'),
        eventType:
          d.eventType === 'admin_action' || d.eventType === 'session'
            ? d.eventType
            : 'login',
        details: String(d.details || ''),
        deviceSummary: String(d.deviceSummary || ''),
        createdAt: String(d.createdAt || ''),
      };
    });

    const stats = {
      totalUsers: users.length,
      activeUsers,
      disabledUsers,
      activeLast7d,
      activeLast30d,
      totalLogins,
      totalPatients: patientsSnap.size,
      totalConsultations: consultationsSnap.size,
      totalExams: examsSnap.size,
      totalMedications: medicationsSnap.size,
    };

    res.status(200).json({ stats, users, loginLogs, settings });
  } catch (err) {
    console.error('Failed to serve /api/admin/overview:', err);
    res.status(503).json({
      error: 'No pudimos cargar los datos de administración en este momento.',
    });
  }
});

app.patch('/api/admin/users/:uid', requireAdmin, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const targetUid = String(req.params.uid || '').trim();
  if (!UID_PATTERN.test(targetUid)) {
    res.status(400).json({ error: 'Identificador de usuario inválido.' });
    return;
  }

  try {
    const userRef = adminDb.collection('user_accounts').doc(targetUid);
    const snap = await userRef.get();
    if (!snap.exists) {
      res.status(404).json({ error: 'Usuario no encontrado.' });
      return;
    }

    const existing = snap.data() || {};
    const targetEmail = String(existing.email || '').toLowerCase();
    const updates = {};
    const changeDescriptions = [];

    if (req.body && Object.prototype.hasOwnProperty.call(req.body, 'status')) {
      const nextStatus = req.body.status;
      if (nextStatus !== 'active' && nextStatus !== 'disabled') {
        res.status(400).json({ error: 'Estado de cuenta inválido.' });
        return;
      }
      if (targetEmail === ADMIN_EMAIL && nextStatus === 'disabled') {
        res.status(400).json({
          error: 'No es posible deshabilitar la cuenta del administrador principal.',
        });
        return;
      }
      if (nextStatus !== existing.status) {
        updates.status = nextStatus;
        changeDescriptions.push(
          nextStatus === 'disabled'
            ? `Cuenta deshabilitada (${targetEmail || targetUid})`
            : `Cuenta reactivada (${targetEmail || targetUid})`
        );
      }
    }

    if (req.body && Object.prototype.hasOwnProperty.call(req.body, 'adminNotes')) {
      if (typeof req.body.adminNotes !== 'string') {
        res.status(400).json({ error: 'Las notas internas deben ser texto.' });
        return;
      }
      const trimmedNotes = req.body.adminNotes.trim();
      if (trimmedNotes.length > 500) {
        res.status(400).json({ error: 'Las notas internas superan los 500 caracteres.' });
        return;
      }
      if (trimmedNotes !== String(existing.adminNotes || '')) {
        updates.adminNotes = trimmedNotes;
        changeDescriptions.push(`Nota actualizada (${targetEmail || targetUid})`);
      }
    }

    if (Object.keys(updates).length === 0) {
      res.status(200).json({ user: { uid: targetUid, ...existing } });
      return;
    }

    const nowIso = new Date().toISOString();
    updates.updatedAt = nowIso;
    await userRef.update(updates);

    const logEntry = {
      uid: req.authUser.uid,
      email: String(req.authUser.email || ADMIN_EMAIL).toLowerCase(),
      displayName: String(req.authUser.name || 'Administrador').slice(0, 120),
      eventType: 'admin_action',
      details: changeDescriptions.join(' · ').slice(0, 300),
      deviceSummary: parseDeviceSummary(req.headers['user-agent']),
      createdAt: nowIso,
    };
    const logRef = await adminDb.collection('login_logs').add(logEntry);

    const updatedSnap = await userRef.get();
    res.status(200).json({
      user: { uid: targetUid, ...updatedSnap.data() },
      logEntry: { id: logRef.id, ...logEntry },
    });
  } catch (err) {
    console.error('Failed to update user in /api/admin/users:', err);
    res.status(503).json({ error: 'No pudimos actualizar el usuario en este momento.' });
  }
});

app.put('/api/admin/settings', requireAdmin, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const body = req.body || {};
    if (typeof body.demoEnabled !== 'boolean') {
      res.status(400).json({ error: 'Valor inválido para modo demostración.' });
      return;
    }
    if (typeof body.announcementEnabled !== 'boolean') {
      res.status(400).json({ error: 'Valor inválido para aviso global.' });
      return;
    }
    if (typeof body.announcementText !== 'string' || body.announcementText.trim().length > 300) {
      res.status(400).json({ error: 'El aviso global debe tener hasta 300 caracteres.' });
      return;
    }
    if (!Array.isArray(body.specialties)) {
      res.status(400).json({ error: 'El catálogo de especialidades debe ser una lista.' });
      return;
    }

    const seen = new Set();
    const cleanedSpecialties = [];
    for (const raw of body.specialties) {
      if (typeof raw !== 'string') continue;
      const val = raw.trim();
      if (!val || val.length > 80) continue;
      const key = val.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      cleanedSpecialties.push(val);
    }

    if (cleanedSpecialties.length < 1 || cleanedSpecialties.length > 40) {
      res.status(400).json({
        error: 'El catálogo debe contener entre 1 y 40 especialidades válidas (máx. 80 caracteres cada una).',
      });
      return;
    }

    const nowIso = new Date().toISOString();
    const adminEmail = String(req.authUser.email || ADMIN_EMAIL).toLowerCase();
    const settings = {
      demoEnabled: body.demoEnabled,
      announcementEnabled: body.announcementEnabled,
      announcementText: body.announcementText.trim(),
      specialties: cleanedSpecialties,
      updatedAt: nowIso,
      updatedBy: adminEmail,
    };

    await adminDb.collection('system_settings').doc('general').set(settings);

    const logEntry = {
      uid: req.authUser.uid,
      email: adminEmail,
      displayName: String(req.authUser.name || 'Administrador').slice(0, 120),
      eventType: 'admin_action',
      details: `Configuración actualizada (Demo: ${settings.demoEnabled ? 'activa' : 'oculta'}, Aviso: ${settings.announcementEnabled ? 'visible' : 'oculto'}, ${cleanedSpecialties.length} especialidades)`,
      deviceSummary: parseDeviceSummary(req.headers['user-agent']),
      createdAt: nowIso,
    };
    const logRef = await adminDb.collection('login_logs').add(logEntry);

    res.status(200).json({
      settings,
      logEntry: { id: logRef.id, ...logEntry },
    });
  } catch (err) {
    console.error('Failed to save settings in /api/admin/settings:', err);
    res.status(503).json({ error: 'No pudimos guardar la configuración en este momento.' });
  }
});

const distPath = path.join(__dirname, 'dist');
app.use(express.static(distPath));

app.use((req, res, next) => {
  if (req.path.startsWith('/api/')) {
    res.status(404).json({ error: 'Ruta no encontrada' });
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    next();
    return;
  }
  const indexFile = path.join(distPath, 'index.html');
  if (fs.existsSync(indexFile)) {
    res.sendFile(indexFile);
    return;
  }
  res.status(404).send('Aplicación no compilada. Ejecuta npm run build.');
});

const port = Number(process.env.PORT || 8080);
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.listen(port, host, () => {
  console.log(`Bitácora Salud escuchando en http://localhost:${port}`);
});
