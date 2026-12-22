import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  isEmbeddedPreview,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from '../firebase';
import type {
  AppMode,
  Consultation,
  ConsultationInput,
  DemoAccountInfo,
  DemoPayload,
  Exam,
  ExamInput,
  Medication,
  MedicationInput,
  Patient,
  PatientInput,
} from '../types';
import {
  sanitizeConsultationInput,
  sanitizeExamInput,
  sanitizeMedicationInput,
  sanitizePatientInput,
  validateConsultationInput,
  validateExamInput,
  validateMedicationInput,
  validatePatientInput,
} from '../utils/validation';

function sortPatients(items: Patient[]): Patient[] {
  return [...items].sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

function sortConsultations(items: Consultation[]): Consultation[] {
  return [...items].sort((a, b) => {
    const keyA = `${a.date} ${a.time || '00:00'}`;
    const keyB = `${b.date} ${b.time || '00:00'}`;
    return keyB.localeCompare(keyA);
  });
}

function sortExams(items: Exam[]): Exam[] {
  return [...items].sort((a, b) => b.date.localeCompare(a.date));
}

function sortMedications(items: Medication[]): Medication[] {
  return [...items].sort((a, b) => {
    if (a.active !== b.active) return a.active ? -1 : 1;
    return a.name.localeCompare(b.name, 'es');
  });
}

export function useMedicalData() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [mode, setMode] = useState<AppMode>('demo');
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [showOpenInBrowser, setShowOpenInBrowser] = useState<boolean>(() => isEmbeddedPreview());

  const [demoAccount, setDemoAccount] = useState<DemoAccountInfo | null>(null);
  const [demoPatients, setDemoPatients] = useState<Patient[]>([]);
  const [demoConsultations, setDemoConsultations] = useState<Consultation[]>([]);
  const [demoExams, setDemoExams] = useState<Exam[]>([]);
  const [demoMedications, setDemoMedications] = useState<Medication[]>([]);
  const [demoLoading, setDemoLoading] = useState(true);
  const [demoError, setDemoError] = useState<string | null>(null);

  const [personalPatients, setPersonalPatients] = useState<Patient[]>([]);
  const [personalConsultations, setPersonalConsultations] = useState<Consultation[]>([]);
  const [personalExams, setPersonalExams] = useState<Exam[]>([]);
  const [personalMedications, setPersonalMedications] = useState<Medication[]>([]);
  const [personalLoading, setPersonalLoading] = useState(false);
  const [personalError, setPersonalError] = useState<string | null>(null);

  const loadDemoData = useCallback(async () => {
    setDemoLoading(true);
    setDemoError(null);
    try {
      const response = await fetch('/api/demo', { cache: 'no-store' });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const payload = (await response.json()) as DemoPayload;
      setDemoAccount(payload.demoAccount);
      setDemoPatients(sortPatients(payload.patients || []));
      setDemoConsultations(sortConsultations(payload.consultations || []));
      setDemoExams(sortExams(payload.exams || []));
      setDemoMedications(sortMedications(payload.medications || []));
    } catch (err) {
      console.error('Error loading demo data:', err);
      setDemoError('No pudimos cargar los datos de ejemplo en este momento.');
    } finally {
      setDemoLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDemoData();
  }, [loadDemoData]);

  useEffect(() => {
    const unsubs: Unsubscribe[] = [];
    const clearListeners = () => {
      while (unsubs.length > 0) {
        const fn = unsubs.pop();
        fn?.();
      }
    };

    const unsubAuth = onAuthStateChanged(auth, (nextUser) => {
      clearListeners();
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setPersonalPatients([]);
        setPersonalConsultations([]);
        setPersonalExams([]);
        setPersonalMedications([]);
        setPersonalLoading(false);
        setPersonalError(null);
        setMode('demo');
        return;
      }

      setAuthNotice(null);
      setMode('personal');
      setPersonalLoading(true);
      setPersonalError(null);

      const loaded = {
        patients: false,
        consultations: false,
        exams: false,
        medications: false,
      };
      const markLoaded = (key: keyof typeof loaded) => {
        loaded[key] = true;
        if (
          loaded.patients &&
          loaded.consultations &&
          loaded.exams &&
          loaded.medications
        ) {
          setPersonalLoading(false);
        }
      };

      const uid = nextUser.uid;

      const onListenerError = (colName: string) => (err: unknown) => {
        setPersonalLoading(false);
        setPersonalError('No pudimos sincronizar tus registros en este momento.');
        try {
          handleFirestoreError(err, OperationType.LIST, colName);
        } catch {
          // Logged structurally inside handleFirestoreError
        }
      };

      unsubs.push(
        onSnapshot(
          query(collection(db, 'patients'), where('ownerId', '==', uid)),
          (snap) => {
            const rows = snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<Patient, 'id'>),
            }));
            setPersonalPatients(sortPatients(rows));
            markLoaded('patients');
          },
          onListenerError('patients')
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'consultations'), where('ownerId', '==', uid)),
          (snap) => {
            const rows = snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<Consultation, 'id'>),
            }));
            setPersonalConsultations(sortConsultations(rows));
            markLoaded('consultations');
          },
          onListenerError('consultations')
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'exams'), where('ownerId', '==', uid)),
          (snap) => {
            const rows = snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<Exam, 'id'>),
            }));
            setPersonalExams(sortExams(rows));
            markLoaded('exams');
          },
          onListenerError('exams')
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'medications'), where('ownerId', '==', uid)),
          (snap) => {
            const rows = snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<Medication, 'id'>),
            }));
            setPersonalMedications(sortMedications(rows));
            markLoaded('medications');
          },
          onListenerError('medications')
        )
      );
    });

    return () => {
      unsubAuth();
      clearListeners();
    };
  }, []);

  const handleSignIn = useCallback(async (): Promise<User | null> => {
    setAuthNotice(null);
    const res = await signInWithGoogle();
    if (res.needsExternalBrowser) {
      setShowOpenInBrowser(true);
    }
    if (res.errorMessage) {
      setAuthNotice(res.errorMessage);
    }
    if (res.user) {
      setMode('personal');
    }
    return res.user;
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOutUser();
    setMode('demo');
  }, []);

  const ensureAuthenticatedUser = useCallback(async (): Promise<User> => {
    if (auth.currentUser) return auth.currentUser;
    const signedIn = await handleSignIn();
    if (!signedIn) {
      throw new Error('Inicia sesión con Google para guardar en tu cuenta personal.');
    }
    return signedIn;
  }, [handleSignIn]);

  const savePatient = useCallback(
    async (raw: PatientInput, editingId?: string): Promise<string> => {
      const data = sanitizePatientInput(raw);
      const validationError = validatePatientInput(data);
      if (validationError) throw new Error(validationError);

      const currentUser = await ensureAuthenticatedUser();
      const nowIso = new Date().toISOString();

      try {
        if (editingId) {
          await updateDoc(doc(db, 'patients', editingId), {
            ...data,
            updatedAt: nowIso,
          });
          setMode('personal');
          return editingId;
        }
        const ref = await addDoc(collection(db, 'patients'), {
          ...data,
          ownerId: currentUser.uid,
          createdAt: nowIso,
          updatedAt: nowIso,
        });
        setMode('personal');
        return ref.id;
      } catch (err) {
        handleFirestoreError(
          err,
          editingId ? OperationType.UPDATE : OperationType.CREATE,
          editingId ? `patients/${editingId}` : 'patients'
        );
      }
    },
    [ensureAuthenticatedUser]
  );

  const deletePatientCascade = useCallback(
    async (patientId: string): Promise<void> => {
      const currentUser = await ensureAuthenticatedUser();
      try {
        const batch = writeBatch(db);
        batch.delete(doc(db, 'patients', patientId));

        for (const c of personalConsultations) {
          if (c.patientId === patientId && c.ownerId === currentUser.uid) {
            batch.delete(doc(db, 'consultations', c.id));
          }
        }
        for (const e of personalExams) {
          if (e.patientId === patientId && e.ownerId === currentUser.uid) {
            batch.delete(doc(db, 'exams', e.id));
          }
        }
        for (const m of personalMedications) {
          if (m.patientId === patientId && m.ownerId === currentUser.uid) {
            batch.delete(doc(db, 'medications', m.id));
          }
        }
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `patients/${patientId}`);
      }
    },
    [ensureAuthenticatedUser, personalConsultations, personalExams, personalMedications]
  );

  const saveConsultation = useCallback(
    async (raw: ConsultationInput, editingId?: string): Promise<string> => {
      const data = sanitizeConsultationInput(raw);
      const validationError = validateConsultationInput(data);
      if (validationError) throw new Error(validationError);

      const currentUser = await ensureAuthenticatedUser();
      const nowIso = new Date().toISOString();

      try {
        if (editingId) {
          await updateDoc(doc(db, 'consultations', editingId), {
            ...data,
            updatedAt: nowIso,
          });
          setMode('personal');
          return editingId;
        }
        const ref = await addDoc(collection(db, 'consultations'), {
          ...data,
          ownerId: currentUser.uid,
          createdAt: nowIso,
          updatedAt: nowIso,
        });
        setMode('personal');
        return ref.id;
      } catch (err) {
        handleFirestoreError(
          err,
          editingId ? OperationType.UPDATE : OperationType.CREATE,
          editingId ? `consultations/${editingId}` : 'consultations'
        );
      }
    },
    [ensureAuthenticatedUser]
  );

  const markConsultationDone = useCallback(
    async (consultationId: string): Promise<void> => {
      await ensureAuthenticatedUser();
      const nowIso = new Date().toISOString();
      try {
        await updateDoc(doc(db, 'consultations', consultationId), {
          status: 'realizada',
          updatedAt: nowIso,
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `consultations/${consultationId}`);
      }
    },
    [ensureAuthenticatedUser]
  );

  const deleteConsultation = useCallback(
    async (consultationId: string): Promise<void> => {
      await ensureAuthenticatedUser();
      try {
        await deleteDoc(doc(db, 'consultations', consultationId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `consultations/${consultationId}`);
      }
    },
    [ensureAuthenticatedUser]
  );

  const saveExam = useCallback(
    async (raw: ExamInput, editingId?: string): Promise<string> => {
      const data = sanitizeExamInput(raw);
      const validationError = validateExamInput(data);
      if (validationError) throw new Error(validationError);

      const currentUser = await ensureAuthenticatedUser();
      const nowIso = new Date().toISOString();

      try {
        if (editingId) {
          await updateDoc(doc(db, 'exams', editingId), {
            ...data,
            updatedAt: nowIso,
          });
          setMode('personal');
          return editingId;
        }
        const ref = await addDoc(collection(db, 'exams'), {
          ...data,
          ownerId: currentUser.uid,
          createdAt: nowIso,
          updatedAt: nowIso,
        });
        setMode('personal');
        return ref.id;
      } catch (err) {
        handleFirestoreError(
          err,
          editingId ? OperationType.UPDATE : OperationType.CREATE,
          editingId ? `exams/${editingId}` : 'exams'
        );
      }
    },
    [ensureAuthenticatedUser]
  );

  const deleteExam = useCallback(
    async (examId: string): Promise<void> => {
      await ensureAuthenticatedUser();
      try {
        await deleteDoc(doc(db, 'exams', examId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `exams/${examId}`);
      }
    },
    [ensureAuthenticatedUser]
  );

  const saveMedication = useCallback(
    async (raw: MedicationInput, editingId?: string): Promise<string> => {
      const data = sanitizeMedicationInput(raw);
      const validationError = validateMedicationInput(data);
      if (validationError) throw new Error(validationError);

      const currentUser = await ensureAuthenticatedUser();
      const nowIso = new Date().toISOString();

      try {
        if (editingId) {
          await updateDoc(doc(db, 'medications', editingId), {
            ...data,
            updatedAt: nowIso,
          });
          setMode('personal');
          return editingId;
        }
        const ref = await addDoc(collection(db, 'medications'), {
          ...data,
          ownerId: currentUser.uid,
          createdAt: nowIso,
          updatedAt: nowIso,
        });
        setMode('personal');
        return ref.id;
      } catch (err) {
        handleFirestoreError(
          err,
          editingId ? OperationType.UPDATE : OperationType.CREATE,
          editingId ? `medications/${editingId}` : 'medications'
        );
      }
    },
    [ensureAuthenticatedUser]
  );

  const toggleMedicationActive = useCallback(
    async (medicationId: string, nextActive: boolean): Promise<void> => {
      await ensureAuthenticatedUser();
      const nowIso = new Date().toISOString();
      try {
        await updateDoc(doc(db, 'medications', medicationId), {
          active: nextActive,
          updatedAt: nowIso,
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `medications/${medicationId}`);
      }
    },
    [ensureAuthenticatedUser]
  );

  const deleteMedication = useCallback(
    async (medicationId: string): Promise<void> => {
      await ensureAuthenticatedUser();
      try {
        await deleteDoc(doc(db, 'medications', medicationId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `medications/${medicationId}`);
      }
    },
    [ensureAuthenticatedUser]
  );

  const isDemo = mode === 'demo';
  const patients = isDemo ? demoPatients : personalPatients;
  const consultations = isDemo ? demoConsultations : personalConsultations;
  const exams = isDemo ? demoExams : personalExams;
  const medications = isDemo ? demoMedications : personalMedications;
  const loading = isDemo ? demoLoading : personalLoading;
  const error = isDemo ? demoError : personalError;

  return {
    user,
    authReady,
    mode,
    setMode,
    isDemo,
    demoAccount,
    patients,
    consultations,
    exams,
    medications,
    loading,
    error,
    authNotice,
    setAuthNotice,
    showOpenInBrowser,
    reloadDemo: loadDemoData,
    signIn: handleSignIn,
    signOut: handleSignOut,
    savePatient,
    deletePatientCascade,
    saveConsultation,
    markConsultationDone,
    deleteConsultation,
    saveExam,
    deleteExam,
    saveMedication,
    toggleMedicationActive,
    deleteMedication,
  };
}
