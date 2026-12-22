import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  Check,
  FileText,
  FlaskConical,
  Pencil,
  Pill,
  Plus,
} from 'lucide-react';
import type { Consultation, Exam, Medication, NavTab, Patient } from '../types';
import {
  calculateAgeLabel,
  describeRelativeDays,
  EXAM_STATUS_LABELS,
  formatShortDate,
  getInitials,
  hasRealAllergies,
} from '../utils/format';

interface PatientSummaryViewProps {
  isDemo: boolean;
  patients: Patient[];
  selectedPatient: Patient | null;
  consultations: Consultation[];
  exams: Exam[];
  medications: Medication[];
  onSelectPatient: (id: string) => void;
  onNavigateTab: (tab: NavTab) => void;
  onEditPatient: (patient: Patient) => void;
  onOpenBrief: (patient: Patient) => void;
  onAddPatient: () => void;
  onAddConsultation: () => void;
  onMarkConsultationDone: (id: string) => void;
}

function getExamBadgeClass(status: Exam['status']): string {
  if (status === 'normal') return 'badge-green';
  if (status === 'atencion') return 'badge-amber';
  return 'badge-neutral';
}

export function PatientSummaryView({
  isDemo,
  patients,
  selectedPatient,
  consultations,
  exams,
  medications,
  onSelectPatient,
  onNavigateTab,
  onEditPatient,
  onOpenBrief,
  onAddPatient,
  onAddConsultation,
  onMarkConsultationDone,
}: PatientSummaryViewProps) {
  const patientMap = new Map(patients.map((p) => [p.id, p]));

  const upcoming = consultations
    .filter((c) => c.status === 'programada')
    .sort((a, b) => a.date.localeCompare(b.date));

  const recentDone = consultations
    .filter((c) => c.status === 'realizada')
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 3);

  const recentExams = [...exams]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 3);

  const activeMeds = medications.filter((m) => m.active);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>{selectedPatient ? selectedPatient.name : 'Resumen familiar'}</h1>
          <p className="page-subtitle">
            {selectedPatient
              ? `${selectedPatient.relationship}${
                  calculateAgeLabel(selectedPatient.birthDate)
                    ? ` · ${calculateAgeLabel(selectedPatient.birthDate)}`
                    : ''
                }`
              : 'Vista general de controles, exámenes y medicación de tus familiares.'}
          </p>
        </div>

        <div className="header-actions">
          {selectedPatient && (
            <button
              type="button"
              id="btn-summary-brief"
              className="btn btn-secondary"
              onClick={() => onOpenBrief(selectedPatient)}
            >
              <FileText size={15} />
              Ficha para consulta
            </button>
          )}
          <button
            type="button"
            id="btn-summary-add-consultation"
            className="btn btn-primary"
            onClick={onAddConsultation}
          >
            <Plus size={15} />
            Nueva consulta
          </button>
        </div>
      </div>

      {selectedPatient ? (
        <section className="card patient-hero" aria-label="Perfil del paciente">
          <div className="patient-hero-top">
            <div className="patient-hero-id">
              <div className="hero-avatar" aria-hidden="true">
                {getInitials(selectedPatient.name)}
              </div>
              <div>
                <h2>{selectedPatient.name}</h2>
                <p className="patient-hero-sub">
                  Nacimiento: {formatShortDate(selectedPatient.birthDate)}
                  {selectedPatient.bloodType ? ` · Grupo ${selectedPatient.bloodType}` : ''}
                </p>
              </div>
            </div>

            {!isDemo && (
              <button
                type="button"
                id="btn-edit-patient"
                className="btn btn-secondary btn-sm"
                onClick={() => onEditPatient(selectedPatient)}
              >
                <Pencil size={13} />
                Editar perfil
              </button>
            )}
          </div>

          <div className="patient-condition">
            <span className="detail-label" style={{ display: 'block', marginBottom: 2 }}>
              Condición principal en seguimiento
            </span>
            <strong>{selectedPatient.mainCondition}</strong>
          </div>

          <div className="patient-details-grid">
            <div className="detail-item">
              <span className="detail-label">Alergias</span>
              <span
                className={`detail-value ${
                  hasRealAllergies(selectedPatient.allergies) ? 'allergy-alert' : ''
                }`}
              >
                {hasRealAllergies(selectedPatient.allergies) && (
                  <AlertCircle
                    size={13}
                    style={{ display: 'inline', verticalAlign: '-2px', marginRight: 4 }}
                  />
                )}
                {selectedPatient.allergies || 'No registradas'}
              </span>
            </div>

            <div className="detail-item">
              <span className="detail-label">Médico tratante</span>
              <span className="detail-value">
                {selectedPatient.primaryDoctor || 'No especificado'}
              </span>
            </div>

            <div className="detail-item">
              <span className="detail-label">Contacto de emergencia</span>
              <span className="detail-value">
                {selectedPatient.emergencyContact || 'No registrado'}
              </span>
            </div>
          </div>

          {selectedPatient.notes && (
            <div
              style={{
                borderTop: '1px solid var(--border)',
                paddingTop: 12,
                fontSize: 13.5,
                color: 'var(--ink-secondary)',
              }}
            >
              {selectedPatient.notes}
            </div>
          )}
        </section>
      ) : (
        <section className="patient-cards-grid" aria-label="Familiares en seguimiento">
          {patients.map((p) => {
            const age = calculateAgeLabel(p.birthDate);
            const pUpcoming = consultations.filter(
              (c) => c.patientId === p.id && c.status === 'programada'
            ).length;
            const pMeds = medications.filter((m) => m.patientId === p.id && m.active).length;
            return (
              <button
                key={p.id}
                type="button"
                className="patient-overview-card"
                onClick={() => onSelectPatient(p.id)}
              >
                <div className="patient-overview-head">
                  <div className="patient-avatar" style={{ width: 42, height: 42, fontSize: 14 }}>
                    {getInitials(p.name)}
                  </div>
                  <div className="patient-meta">
                    <strong style={{ fontSize: 15.5 }}>{p.name}</strong>
                    <span>
                      {p.relationship}
                      {age ? ` · ${age}` : ''}
                    </span>
                  </div>
                </div>
                <p style={{ fontSize: 13.5, color: 'var(--ink-secondary)' }}>{p.mainCondition}</p>
                <div className="patient-overview-stats">
                  <span>{pUpcoming} próx. control{pUpcoming === 1 ? '' : 'es'}</span>
                  <span>{pMeds} med. activo{pMeds === 1 ? '' : 's'}</span>
                  {hasRealAllergies(p.allergies) && (
                    <span className="badge badge-red">Alergias</span>
                  )}
                </div>
              </button>
            );
          })}
          {!isDemo && (
            <button
              type="button"
              className="patient-overview-card"
              style={{
                borderStyle: 'dashed',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--accent)',
                minHeight: 136,
              }}
              onClick={onAddPatient}
            >
              <Plus size={20} />
              <strong style={{ fontSize: 14 }}>Agregar otro familiar</strong>
            </button>
          )}
        </section>
      )}

      <div className="summary-grid">
        <section className="card" aria-label="Próximos controles">
          <div className="card-header">
            <h3 className="card-title">
              <CalendarClock size={17} color="var(--accent)" />
              Próximos controles
            </h3>
            <button
              type="button"
              className="btn-link-inline"
              onClick={() => onNavigateTab('controles')}
            >
              Ver todos <ArrowRight size={13} />
            </button>
          </div>

          {upcoming.length === 0 ? (
            <p style={{ fontSize: 13.5, color: 'var(--ink-muted)' }}>
              No hay controles programados pendientes.
            </p>
          ) : (
            <div className="row-list">
              {upcoming.slice(0, 4).map((c) => {
                const owner = patientMap.get(c.patientId);
                return (
                  <div key={c.id} className="row-item">
                    <div className="row-main">
                      <strong>{c.specialty}</strong>
                      <span>
                        {!selectedPatient && owner ? `${owner.name} · ` : ''}
                        {c.doctorName}
                      </span>
                      <span style={{ color: 'var(--ink-muted)' }}>{c.reason}</span>
                    </div>
                    <div className="row-side">
                      <span className="date-chip">{formatShortDate(c.date)}</span>
                      <span className="date-sub">
                        {describeRelativeDays(c.date)}
                        {c.time ? ` · ${c.time}` : ''}
                      </span>
                      {!isDemo && (
                        <button
                          type="button"
                          className="btn-link-inline"
                          style={{ fontSize: 12, marginTop: 2 }}
                          onClick={() => onMarkConsultationDone(c.id)}
                        >
                          <Check size={12} />
                          Marcar realizada
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="card" aria-label="Medicación activa">
          <div className="card-header">
            <h3 className="card-title">
              <Pill size={17} color="var(--accent)" />
              Medicación activa
            </h3>
            <button
              type="button"
              className="btn-link-inline"
              onClick={() => onNavigateTab('medicacion')}
            >
              Ver todo <ArrowRight size={13} />
            </button>
          </div>

          {activeMeds.length === 0 ? (
            <p style={{ fontSize: 13.5, color: 'var(--ink-muted)' }}>
              Sin medicamentos activos registrados.
            </p>
          ) : (
            <div className="row-list">
              {activeMeds.slice(0, 5).map((m) => {
                const owner = patientMap.get(m.patientId);
                return (
                  <div key={m.id} className="row-item">
                    <div className="row-main">
                      <strong>{m.name}</strong>
                      <span>
                        {!selectedPatient && owner ? `${owner.name} · ` : ''}
                        {m.dosage} · {m.frequency}
                      </span>
                      {m.schedule && (
                        <span style={{ color: 'var(--ink-muted)' }}>Horario: {m.schedule}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <div className="summary-grid">
        <section className="card" aria-label="Últimas consultas realizadas">
          <div className="card-header">
            <h3 className="card-title">Consultas recientes</h3>
            <button
              type="button"
              className="btn-link-inline"
              onClick={() => onNavigateTab('controles')}
            >
              Historial <ArrowRight size={13} />
            </button>
          </div>
          {recentDone.length === 0 ? (
            <p style={{ fontSize: 13.5, color: 'var(--ink-muted)' }}>
              Aún no hay consultas realizadas registradas.
            </p>
          ) : (
            <div className="row-list">
              {recentDone.map((c) => {
                const owner = patientMap.get(c.patientId);
                return (
                  <div key={c.id} className="row-item">
                    <div className="row-main">
                      <strong>{c.specialty}</strong>
                      <span>
                        {!selectedPatient && owner ? `${owner.name} · ` : ''}
                        {c.diagnosis || c.reason}
                      </span>
                    </div>
                    <div className="row-side">
                      <span className="date-chip">{formatShortDate(c.date)}</span>
                      <span className="date-sub">{c.doctorName}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="card" aria-label="Exámenes recientes">
          <div className="card-header">
            <h3 className="card-title">
              <FlaskConical size={17} color="var(--accent)" />
              Exámenes recientes
            </h3>
            <button
              type="button"
              className="btn-link-inline"
              onClick={() => onNavigateTab('examenes')}
            >
              Ver todos <ArrowRight size={13} />
            </button>
          </div>
          {recentExams.length === 0 ? (
            <p style={{ fontSize: 13.5, color: 'var(--ink-muted)' }}>
              Aún no hay exámenes registrados.
            </p>
          ) : (
            <div className="row-list">
              {recentExams.map((e) => {
                const owner = patientMap.get(e.patientId);
                return (
                  <div key={e.id} className="row-item">
                    <div className="row-main">
                      <strong>{e.name}</strong>
                      <span>
                        {!selectedPatient && owner ? `${owner.name} · ` : ''}
                        {formatShortDate(e.date)}
                      </span>
                    </div>
                    <div className="row-side">
                      <span className={`badge ${getExamBadgeClass(e.status)}`}>
                        {EXAM_STATUS_LABELS[e.status]}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
