import { useEffect, useState } from 'react';
import { Check, Copy, Printer, X } from 'lucide-react';
import type { Consultation, Exam, Medication, Patient } from '../types';
import {
  buildClinicalBriefText,
  calculateAgeLabel,
  EXAM_STATUS_LABELS,
  formatLongDate,
  formatShortDate,
  hasRealAllergies,
} from '../utils/format';

interface ClinicalBriefModalProps {
  patient: Patient;
  consultations: Consultation[];
  exams: Exam[];
  medications: Medication[];
  onClose: () => void;
}

export function ClinicalBriefModal({
  patient,
  consultations,
  exams,
  medications,
  onClose,
}: ClinicalBriefModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const activeMeds = medications.filter((m) => m.active);
  const recentConsults = consultations
    .filter((c) => c.status === 'realizada')
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);
  const upcoming = consultations
    .filter((c) => c.status === 'programada')
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 3);
  const recentExams = [...exams]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6);

  const handleCopy = async () => {
    const text = buildClinicalBriefText(patient, consultations, exams, medications);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="brief-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel wide">
        <div className="modal-header">
          <div>
            <h2 id="brief-modal-title">Ficha rápida para consulta</h2>
            <p style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginTop: 2 }}>
              Resumen listo para mostrar o imprimir en la atención médica.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm no-print"
            onClick={onClose}
            aria-label="Cerrar ficha"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="brief-section">
            <h3>Paciente</h3>
            <div style={{ fontSize: 18, fontWeight: 700, fontFamily: 'var(--font-display)' }}>
              {patient.name}
            </div>
            <div style={{ fontSize: 13.5, color: 'var(--ink-secondary)' }}>
              {patient.relationship}
              {calculateAgeLabel(patient.birthDate)
                ? ` · ${calculateAgeLabel(patient.birthDate)}`
                : ''}{' '}
              · Nacimiento: {formatLongDate(patient.birthDate)}
              {patient.bloodType ? ` · Grupo ${patient.bloodType}` : ''}
            </div>
            <div style={{ fontSize: 14 }}>
              <strong>Condición principal:</strong> {patient.mainCondition}
            </div>
            <div
              style={{
                fontSize: 14,
                color: hasRealAllergies(patient.allergies) ? 'var(--red-ink)' : 'inherit',
                fontWeight: hasRealAllergies(patient.allergies) ? 600 : 400,
              }}
            >
              <strong>Alergias:</strong> {patient.allergies || 'No registradas'}
            </div>
            {patient.primaryDoctor && (
              <div style={{ fontSize: 13.5 }}>
                <strong>Médico tratante:</strong> {patient.primaryDoctor}
              </div>
            )}
            {patient.emergencyContact && (
              <div style={{ fontSize: 13.5 }}>
                <strong>Contacto de emergencia:</strong> {patient.emergencyContact}
              </div>
            )}
            {patient.notes && (
              <div style={{ fontSize: 13.5, color: 'var(--ink-secondary)' }}>{patient.notes}</div>
            )}
          </div>

          <div className="brief-section">
            <h3>Medicación activa</h3>
            {activeMeds.length === 0 ? (
              <p style={{ fontSize: 13.5, color: 'var(--ink-muted)' }}>Sin medicamentos activos.</p>
            ) : (
              <ul className="brief-list">
                {activeMeds.map((m) => (
                  <li key={m.id}>
                    <strong>{m.name}</strong> — {m.dosage} · {m.frequency}
                    {m.schedule ? ` (${m.schedule})` : ''}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {upcoming.length > 0 && (
            <div className="brief-section">
              <h3>Próximos controles</h3>
              <ul className="brief-list">
                {upcoming.map((c) => (
                  <li key={c.id}>
                    <strong>{formatShortDate(c.date)}</strong>
                    {c.time ? ` ${c.time}` : ''} · {c.specialty} ({c.doctorName}) — {c.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="brief-section">
            <h3>Últimas consultas realizadas</h3>
            {recentConsults.length === 0 ? (
              <p style={{ fontSize: 13.5, color: 'var(--ink-muted)' }}>Sin consultas realizadas.</p>
            ) : (
              <ul className="brief-list">
                {recentConsults.map((c) => (
                  <li key={c.id}>
                    <strong>{formatShortDate(c.date)}</strong> · {c.specialty} ({c.doctorName}):{' '}
                    {c.diagnosis || c.reason}
                    {c.indications ? (
                      <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 2 }}>
                        Indicaciones: {c.indications}
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="brief-section">
            <h3>Exámenes recientes</h3>
            {recentExams.length === 0 ? (
              <p style={{ fontSize: 13.5, color: 'var(--ink-muted)' }}>Sin exámenes registrados.</p>
            ) : (
              <ul className="brief-list">
                {recentExams.map((e) => (
                  <li key={e.id}>
                    <strong>{formatShortDate(e.date)}</strong> · {e.name} (
                    {EXAM_STATUS_LABELS[e.status]})
                    {e.resultSummary ? `: ${e.resultSummary}` : ''}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="modal-footer">
          <button
            type="button"
            id="btn-brief-copy"
            className="btn btn-secondary"
            onClick={() => void handleCopy()}
          >
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? 'Resumen copiado' : 'Copiar resumen'}
          </button>
          <button
            type="button"
            id="btn-brief-print"
            className="btn btn-primary"
            onClick={() => window.print()}
          >
            <Printer size={15} />
            Imprimir / Guardar PDF
          </button>
        </div>
      </div>
    </div>
  );
}
