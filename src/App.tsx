import { useEffect, useMemo, useState } from 'react';
import { useMedicalData } from './hooks/useMedicalData';
import type { ModalState, NavTab } from './types';
import { DemoBanner } from './components/DemoBanner';
import { Sidebar } from './components/Sidebar';
import { BottomNav, MobileHeader } from './components/MobileNav';
import { EmptyAccountState } from './components/EmptyAccountState';
import { PatientSummaryView } from './components/PatientSummaryView';
import { ConsultationsView } from './components/ConsultationsView';
import { ExamsView } from './components/ExamsView';
import { MedicationsView } from './components/MedicationsView';
import { ClinicalBriefModal } from './components/ClinicalBriefModal';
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

  const showBanner = data.isDemo || Boolean(data.authNotice);

  return (
    <div className={`app-shell ${showBanner ? 'has-banner' : ''}`}>
      <DemoBanner
        isDemo={data.isDemo}
        isSignedIn={Boolean(data.user)}
        demoAccount={data.demoAccount}
        authNotice={data.authNotice}
        showOpenInBrowser={data.showOpenInBrowser}
        onSignIn={() => void data.signIn()}
        onSwitchToPersonal={() => data.setMode('personal')}
      />

      <MobileHeader
        mode={data.mode}
        user={data.user}
        patients={data.patients}
        selectedPatientId={selectedPatientId}
        onSelectPatient={setSelectedPatientId}
        onAddPatient={() => setModal({ kind: 'patient' })}
        onSignIn={() => void data.signIn()}
        onSignOut={() => void data.signOut()}
        onSwitchMode={(next) => data.setMode(next)}
      />

      <div className="workspace">
        <Sidebar
          mode={data.mode}
          user={data.user}
          demoAccount={data.demoAccount}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          patients={data.patients}
          selectedPatientId={selectedPatientId}
          onSelectPatient={setSelectedPatientId}
          counts={counts}
          onAddPatient={() => setModal({ kind: 'patient' })}
          onOpenBrief={handleOpenBrief}
          onSignIn={() => void data.signIn()}
          onSignOut={() => void data.signOut()}
          onSwitchMode={(next) => data.setMode(next)}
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
                onViewDemo={() => data.setMode('demo')}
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
