import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, HeartPulse, LogIn, LogOut, ShieldAlert } from 'lucide-react';
import { useMedicalData } from './hooks/useMedicalData';
import type { AppMode, ModalState, NavTab } from './types';
import { DemoBanner } from './components/DemoBanner';
import { Sidebar } from './components/Sidebar';
import { BottomNav, MobileHeader } from './components/MobileNav';
import { EmptyAccountState } from './components/EmptyAccountState';
import { PatientSummaryView } from './components/PatientSummaryView';
import { ConsultationsView } from './components/ConsultationsView';
import { ExamsView } from './components/ExamsView';
import { MedicationsView } from './components/MedicationsView';
import { ClinicalBriefModal } from './components/ClinicalBriefModal';
import { AdminIntranetView } from './components/AdminIntranetView';
import {
  ConsultationFormModal,
  ExamFormModal,
  MedicationFormModal,
  PatientFormModal,
} from './components/FormsModal';

export default function App() {
  const data = useMedicalData();
  const [activeTab, setActiveTab] = useState<NavTab>('resumen');
  const [selectedPatientId, setSelectedPatientId] = useState<string | 'all'>('all');
  const [modal, setModal] = useState<ModalState>({ kind: 'closed' });
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3000);
  };

  // Sync /admin URL navigation with browser back/forward buttons
  useEffect(() => {
    const onPopState = () => {
      if (window.location.pathname === '/admin') {
        data.setMode('admin');
      } else if (data.user && data.accountStatus !== 'disabled') {
        data.setMode('personal');
      } else {
        data.setMode('demo');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [data.accountStatus, data.setMode, data.user]);

  const openAdmin = () => {
    if (window.location.pathname !== '/admin') {
      window.history.pushState({}, '', '/admin');
    }
    data.setMode('admin');
  };

  const exitAdmin = () => {
    if (window.location.pathname === '/admin') {
      window.history.pushState({}, '', '/');
    }
    data.setMode(data.user ? 'personal' : 'demo');
  };

  const handleSwitchMode = (next: AppMode) => {
    if (next === 'admin') {
      openAdmin();
      return;
    }
    if (window.location.pathname === '/admin') {
      window.history.pushState({}, '', '/');
    }
    data.setMode(next);
  };

  // Keep selected patient valid when switching modes or deleting a profile
  useEffect(() => {
    if (data.patients.length === 0) {
      setSelectedPatientId('all');
      return;
    }
    if (data.patients.length === 1) {
      setSelectedPatientId(data.patients[0].id);
      return;
    }
    if (
      selectedPatientId !== 'all' &&
      !data.patients.some((p) => p.id === selectedPatientId)
    ) {
      setSelectedPatientId('all');
    }
  }, [data.patients, selectedPatientId]);

  const selectedPatient = useMemo(() => {
    if (selectedPatientId === 'all') return null;
    return data.patients.find((p) => p.id === selectedPatientId) || null;
  }, [data.patients, selectedPatientId]);

  const scopedConsultations = useMemo(() => {
    if (!selectedPatient) return data.consultations;
    return data.consultations.filter((c) => c.patientId === selectedPatient.id);
  }, [data.consultations, selectedPatient]);

  const scopedExams = useMemo(() => {
    if (!selectedPatient) return data.exams;
    return data.exams.filter((e) => e.patientId === selectedPatient.id);
  }, [data.exams, selectedPatient]);

  const scopedMedications = useMemo(() => {
    if (!selectedPatient) return data.medications;
    return data.medications.filter((m) => m.patientId === selectedPatient.id);
  }, [data.medications, selectedPatient]);

  const counts = useMemo(
    () => ({
      upcoming: scopedConsultations.filter((c) => c.status === 'programada').length,
      exams: scopedExams.length,
      activeMeds: scopedMedications.filter((m) => m.active).length,
    }),
    [scopedConsultations, scopedExams, scopedMedications]
  );

  const openAddRecord = (kind: 'consultation' | 'exam' | 'medication') => {
    if (data.isDemo) {
      setModal({ kind: 'patient' });
      showToast('Inicia tu cuenta privada agregando tu primer familiar.');
      return;
    }
    if (data.patients.length === 0) {
      setModal({ kind: 'patient' });
      showToast('Primero agrega un familiar para asociar este registro.');
      return;
    }
    setModal({
      kind,
      defaultPatientId: selectedPatient?.id || data.patients[0].id,
    });
  };

  const handleOpenBrief = () => {
    const target = selectedPatient || data.patients[0];
    if (target) {
      setModal({ kind: 'brief', patient: target });
    }
  };

  // Disabled account screen
  if (data.user && data.sessionChecked && data.accountStatus === 'disabled') {
    return (
      <div className="admin-shell" style={{ justifyContent: 'center', padding: 24 }}>
        <div className="card" style={{ maxWidth: 460, margin: '0 auto', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center' }}>
          <div className="empty-icon" style={{ background: 'var(--red-bg)', color: 'var(--red-ink)' }}>
            <ShieldAlert size={24} />
          </div>
          <h2>Cuenta deshabilitada</h2>
          <p style={{ color: 'var(--ink-secondary)', fontSize: 14 }}>
            El acceso para <strong>{data.user.email}</strong> se encuentra temporalmente
            deshabilitado por el administrador del sistema.
          </p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => void data.signOut()}
          >
            <LogOut size={15} />
            Cerrar sesión
          </button>
        </div>
      </div>
    );
  }

  // Admin intranet route/mode
  if (data.mode === 'admin') {
    if (!data.authReady || (data.user && !data.sessionChecked)) {
      return (
        <div className="loading-state" role="status" style={{ minHeight: '100vh' }}>
          <div className="spinner" aria-hidden="true" />
          <span>Verificando acceso de administrador...</span>
        </div>
      );
    }

    if (!data.user) {
      return (
        <div className="admin-shell" style={{ justifyContent: 'center', padding: 24 }}>
          <div className="card" style={{ maxWidth: 460, margin: '0 auto', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center' }}>
            <div className="empty-icon">
              <HeartPulse size={24} />
            </div>
            <h2>Intranet Administradora</h2>
            <p style={{ color: 'var(--ink-secondary)', fontSize: 14 }}>
              Inicia sesión con tu cuenta de administrador para acceder al mantenedor del sistema.
            </p>
            {data.authNotice && (
              <div className="error-box" role="alert" style={{ width: '100%' }}>
                {data.authNotice}
              </div>
            )}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={exitAdmin}
              >
                <ArrowLeft size={15} />
                Volver
              </button>
              <button
                type="button"
                id="btn-admin-signin"
                className="btn btn-primary"
                onClick={() => void data.signIn()}
              >
                <LogIn size={15} />
                Iniciar sesión con Google
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (!data.isAdmin) {
      return (
        <div className="admin-shell" style={{ justifyContent: 'center', padding: 24 }}>
          <div className="card" style={{ maxWidth: 460, margin: '0 auto', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center' }}>
            <div className="empty-icon" style={{ background: 'var(--amber-bg)', color: 'var(--amber-ink)' }}>
              <ShieldAlert size={24} />
            </div>
            <h2>Acceso restringido</h2>
            <p style={{ color: 'var(--ink-secondary)', fontSize: 14 }}>
              Tu sesión ({data.user.email}) no tiene permisos para ingresar a la intranet
              administradora.
            </p>
            <button type="button" className="btn btn-primary" onClick={exitAdmin}>
              <ArrowLeft size={15} />
              Volver a mi cuenta
            </button>
          </div>
        </div>
      );
    }

    return (
      <>
        <AdminIntranetView
          onBack={exitAdmin}
          onSettingsUpdated={data.reloadPublicSettings}
          onNotify={showToast}
        />
        {toast && (
          <div className="toast" role="status" aria-live="polite">
            {toast}
          </div>
        )}
      </>
    );
  }

  // If unauthenticated and demo mode was disabled by admin settings
  if (!data.user && data.authReady && !data.publicSettings.demoEnabled) {
    return (
      <div className="admin-shell" style={{ justifyContent: 'center', padding: 24 }}>
        <div className="card" style={{ maxWidth: 480, margin: '0 auto', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center' }}>
          <div className="empty-icon">
            <HeartPulse size={24} />
          </div>
          <h2>Bitácora Salud</h2>
          <p style={{ color: 'var(--ink-secondary)', fontSize: 14 }}>
            Inicia sesión con tu cuenta de Google para acceder al seguimiento médico privado de
            tu familia.
          </p>
          {data.publicSettings.announcementEnabled && data.publicSettings.announcementText && (
            <div className="notice-box" style={{ width: '100%' }}>
              {data.publicSettings.announcementText}
            </div>
          )}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void data.signIn()}
          >
            <LogIn size={15} />
            Iniciar sesión con Google
          </button>
        </div>
      </div>
    );
  }

  const showBanner =
    data.isDemo ||
    Boolean(data.authNotice) ||
    Boolean(data.publicSettings.announcementEnabled && data.publicSettings.announcementText);

  return (
    <div className={`app-shell ${showBanner ? 'has-banner' : ''}`}>
      <DemoBanner
        isDemo={data.isDemo}
        isSignedIn={Boolean(data.user)}
        demoAccount={data.demoAccount}
        authNotice={data.authNotice}
        showOpenInBrowser={data.showOpenInBrowser}
        announcementEnabled={data.publicSettings.announcementEnabled}
        announcementText={data.publicSettings.announcementText}
        onSignIn={() => void data.signIn()}
        onSwitchToPersonal={() => handleSwitchMode('personal')}
      />

      <MobileHeader
        mode={data.mode}
        user={data.user}
        isAdmin={data.isAdmin}
        demoEnabled={data.publicSettings.demoEnabled}
        patients={data.patients}
        selectedPatientId={selectedPatientId}
        onSelectPatient={setSelectedPatientId}
        onAddPatient={() => setModal({ kind: 'patient' })}
        onOpenAdmin={openAdmin}
        onSignIn={() => void data.signIn()}
        onSignOut={() => void data.signOut()}
        onSwitchMode={handleSwitchMode}
      />

      <div className="workspace">
        <Sidebar
          mode={data.mode}
          user={data.user}
          isAdmin={data.isAdmin}
          demoEnabled={data.publicSettings.demoEnabled}
          demoAccount={data.demoAccount}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          patients={data.patients}
          selectedPatientId={selectedPatientId}
          onSelectPatient={setSelectedPatientId}
          counts={counts}
          onAddPatient={() => setModal({ kind: 'patient' })}
          onOpenBrief={handleOpenBrief}
          onOpenAdmin={openAdmin}
          onSignIn={() => void data.signIn()}
          onSignOut={() => void data.signOut()}
          onSwitchMode={handleSwitchMode}
        />

        <main className="main-area">
          <div className="content-container">
            {data.error && (
              <div className="notice-box" role="alert">
                <span>{data.error}</span>
                {data.isDemo && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => void data.reloadDemo()}
                  >
                    Reintentar
                  </button>
                )}
              </div>
            )}

            {data.loading ? (
              <div className="loading-state" role="status">
                <div className="spinner" aria-hidden="true" />
                <span>
                  {data.isDemo
                    ? 'Cargando ejemplo de demostración...'
                    : 'Cargando tu historial privado...'}
                </span>
              </div>
            ) : !data.isDemo && data.patients.length === 0 ? (
              <EmptyAccountState
                onAddPatient={() => setModal({ kind: 'patient' })}
                onViewDemo={() => handleSwitchMode('demo')}
              />
            ) : activeTab === 'resumen' ? (
              <PatientSummaryView
                isDemo={data.isDemo}
                patients={data.patients}
                selectedPatient={selectedPatient}
                consultations={scopedConsultations}
                exams={scopedExams}
                medications={scopedMedications}
                onSelectPatient={setSelectedPatientId}
                onNavigateTab={setActiveTab}
                onEditPatient={(patient) => setModal({ kind: 'patient', editing: patient })}
                onOpenBrief={(patient) => setModal({ kind: 'brief', patient })}
                onAddPatient={() => setModal({ kind: 'patient' })}
                onAddConsultation={() => openAddRecord('consultation')}
                onMarkConsultationDone={(id) => {
                  void data
                    .markConsultationDone(id)
                    .then(() => showToast('Consulta marcada como realizada.'))
                    .catch((err) =>
                      showToast(err instanceof Error ? err.message : 'No se pudo actualizar.')
                    );
                }}
              />
            ) : activeTab === 'controles' ? (
              <ConsultationsView
                isDemo={data.isDemo}
                patients={data.patients}
                showPatientName={!selectedPatient}
                consultations={scopedConsultations}
                onAdd={() => openAddRecord('consultation')}
                onEdit={(editing) => setModal({ kind: 'consultation', editing })}
                onMarkDone={(id) => {
                  void data
                    .markConsultationDone(id)
                    .then(() => showToast('Consulta marcada como realizada.'))
                    .catch((err) =>
                      showToast(err instanceof Error ? err.message : 'No se pudo actualizar.')
                    );
                }}
                onDelete={(id) => {
                  if (!window.confirm('¿Eliminar esta consulta del historial?')) return;
                  void data
                    .deleteConsultation(id)
                    .then(() => showToast('Consulta eliminada.'))
                    .catch((err) =>
                      showToast(err instanceof Error ? err.message : 'No se pudo eliminar.')
                    );
                }}
              />
            ) : activeTab === 'examenes' ? (
              <ExamsView
                isDemo={data.isDemo}
                patients={data.patients}
                showPatientName={!selectedPatient}
                exams={scopedExams}
                onAdd={() => openAddRecord('exam')}
                onEdit={(editing) => setModal({ kind: 'exam', editing })}
                onDelete={(id) => {
                  if (!window.confirm('¿Eliminar este examen del historial?')) return;
                  void data
                    .deleteExam(id)
                    .then(() => showToast('Examen eliminado.'))
                    .catch((err) =>
                      showToast(err instanceof Error ? err.message : 'No se pudo eliminar.')
                    );
                }}
              />
            ) : (
              <MedicationsView
                isDemo={data.isDemo}
                patients={data.patients}
                showPatientName={!selectedPatient}
                medications={scopedMedications}
                onAdd={() => openAddRecord('medication')}
                onEdit={(editing) => setModal({ kind: 'medication', editing })}
                onToggleActive={(id, nextActive) => {
                  void data
                    .toggleMedicationActive(id, nextActive)
                    .then(() =>
                      showToast(
                        nextActive ? 'Medicamento reactivado.' : 'Medicamento marcado como finalizado.'
                      )
                    )
                    .catch((err) =>
                      showToast(err instanceof Error ? err.message : 'No se pudo actualizar.')
                    );
                }}
                onDelete={(id) => {
                  if (!window.confirm('¿Eliminar este medicamento del historial?')) return;
                  void data
                    .deleteMedication(id)
                    .then(() => showToast('Medicamento eliminado.'))
                    .catch((err) =>
                      showToast(err instanceof Error ? err.message : 'No se pudo eliminar.')
                    );
                }}
              />
            )}
          </div>
        </main>
      </div>

      <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />

      {modal.kind === 'patient' && (
        <PatientFormModal
          editing={modal.editing}
          isDemoPrompt={!data.user && !modal.editing}
          onClose={() => setModal({ kind: 'closed' })}
          onSubmit={async (payload, editingId) => {
            const id = await data.savePatient(payload, editingId);
            setSelectedPatientId(id);
            showToast(editingId ? 'Perfil actualizado.' : 'Familiar guardado en tu cuenta.');
          }}
          onDelete={
            modal.editing
              ? async (patientId) => {
                  await data.deletePatientCascade(patientId);
                  setSelectedPatientId('all');
                  showToast('Perfil y registros asociados eliminados.');
                }
              : undefined
          }
        />
      )}

      {modal.kind === 'consultation' && (
        <ConsultationFormModal
          patients={data.patients}
          defaultPatientId={modal.defaultPatientId}
          editing={modal.editing}
          suggestedSpecialties={data.publicSettings.specialties}
          onClose={() => setModal({ kind: 'closed' })}
          onSubmit={async (payload, editingId) => {
            await data.saveConsultation(payload, editingId);
            showToast(editingId ? 'Consulta actualizada.' : 'Consulta guardada.');
          }}
        />
      )}

      {modal.kind === 'exam' && (
        <ExamFormModal
          patients={data.patients}
          defaultPatientId={modal.defaultPatientId}
          editing={modal.editing}
          onClose={() => setModal({ kind: 'closed' })}
          onSubmit={async (payload, editingId) => {
            await data.saveExam(payload, editingId);
            showToast(editingId ? 'Examen actualizado.' : 'Examen guardado.');
          }}
        />
      )}

      {modal.kind === 'medication' && (
        <MedicationFormModal
          patients={data.patients}
          defaultPatientId={modal.defaultPatientId}
          editing={modal.editing}
          onClose={() => setModal({ kind: 'closed' })}
          onSubmit={async (payload, editingId) => {
            await data.saveMedication(payload, editingId);
            showToast(editingId ? 'Medicamento actualizado.' : 'Medicamento guardado.');
          }}
        />
      )}

      {modal.kind === 'brief' && (
        <ClinicalBriefModal
          patient={modal.patient}
          consultations={data.consultations.filter((c) => c.patientId === modal.patient.id)}
          exams={data.exams.filter((e) => e.patientId === modal.patient.id)}
          medications={data.medications.filter((m) => m.patientId === modal.patient.id)}
          onClose={() => setModal({ kind: 'closed' })}
        />
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
