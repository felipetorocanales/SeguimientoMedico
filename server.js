import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp, getApps } from 'firebase-admin/app';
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

function mapSnapshot(snapshot) {
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
}

const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ ok: true, status: 'healthy' });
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
