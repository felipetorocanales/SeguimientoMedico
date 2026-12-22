import { useEffect, useState, type FormEvent } from 'react';
import { Trash2, X } from 'lucide-react';
import type {
  Consultation,
  ConsultationInput,
  ConsultationStatus,
  ConsultationType,
  Exam,
  ExamCategory,
  ExamInput,
  ExamStatus,
  Medication,
  MedicationInput,
  Patient,
  PatientInput,
} from '../types';
import { getTodayIso } from '../utils/format';

interface BaseModalProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}

function ModalFrame({ title, subtitle, onClose, children }: BaseModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel">
        <div className="modal-header">
          <div>
            <h2>{title}</h2>
            {subtitle && (
              <p style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginTop: 2 }}>{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Cerrar ventana"
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ==================== Patient Form ==================== */

interface PatientFormModalProps {
  editing?: Patient;
  isDemoPrompt?: boolean;
  onClose: () => void;
  onSubmit: (data: PatientInput, editingId?: string) => Promise<void>;
  onDelete?: (patientId: string) => Promise<void>;
}

export function PatientFormModal({
  editing,
  isDemoPrompt,
  onClose,
  onSubmit,
  onDelete,
}: PatientFormModalProps) {
  const [name, setName] = useState(editing?.name || '');
  const [relationship, setRelationship] = useState(editing?.relationship || 'Hijo');
  const [birthDate, setBirthDate] = useState(editing?.birthDate || '');
  const [mainCondition, setMainCondition] = useState(editing?.mainCondition || '');
  const [bloodType, setBloodType] = useState(editing?.bloodType || '');
  const [allergies, setAllergies] = useState(editing?.allergies || '');
  const [primaryDoctor, setPrimaryDoctor] = useState(editing?.primaryDoctor || '');
  const [emergencyContact, setEmergencyContact] = useState(editing?.emergencyContact || '');
  const [notes, setNotes] = useState(editing?.notes || '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onSubmit(
        {
          name,
          relationship,
          birthDate,
          mainCondition,
          bloodType,
          allergies,
          primaryDoctor,
          emergencyContact,
          notes,
        },
        editing?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos guardar el perfil.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editing || !onDelete) return;
    const confirmed = window.confirm(
      `¿Eliminar a ${editing.name} y todo su historial de consultas, exámenes y medicamentos? Esta acción no se puede deshacer.`
    );
    if (!confirmed) return;
    setSaving(true);
    setError(null);
    try {
      await onDelete(editing.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos eliminar el perfil.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalFrame
      title={editing ? 'Editar familiar' : 'Agregar familiar'}
      subtitle={
        isDemoPrompt
          ? 'Al guardar iniciarás tu cuenta privada desde cero con Google, sin mezclar datos de la demo.'
          : undefined
      }
      onClose={onClose}
    >
      <form onSubmit={(e) => void handleSubmit(e)} style={{ display: 'contents' }}>
        <div className="modal-body">
          {error && <div className="error-box" role="alert">{error}</div>}

          <div className="form-grid two">
            <div className="field">
              <label htmlFor="pat-name">Nombre completo *</label>
              <input
                id="pat-name"
                required
                maxLength={100}
                placeholder="Ej. Sofía Pérez"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="pat-rel">Relación / parentesco *</label>
              <input
                id="pat-rel"
                required
                maxLength={50}
                placeholder="Ej. Hija, Hijo, Madre"
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
              />
            </div>
          </div>

          <div className="form-grid two">
            <div className="field">
              <label htmlFor="pat-birth">Fecha de nacimiento *</label>
              <input
                id="pat-birth"
                type="date"
                required
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="pat-blood">Grupo sanguíneo</label>
              <input
                id="pat-blood"
                maxLength={10}
                placeholder="Ej. O+, A-, no sé"
                value={bloodType}
                onChange={(e) => setBloodType(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="pat-condition">Condición o seguimiento principal *</label>
            <input
              id="pat-condition"
              required
              maxLength={200}
              placeholder="Ej. Asma infantil, Diabetes tipo 1, Hipertensión"
              value={mainCondition}
              onChange={(e) => setMainCondition(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="pat-allergies">Alergias conocidas</label>
            <input
              id="pat-allergies"
              maxLength={300}
              placeholder="Ej. Penicilina, frutos secos, o 'Ninguna conocida'"
              value={allergies}
              onChange={(e) => setAllergies(e.target.value)}
            />
          </div>

          <div className="form-grid two">
            <div className="field">
              <label htmlFor="pat-doctor">Médico tratante</label>
              <input
                id="pat-doctor"
                maxLength={120}
                placeholder="Ej. Dra. Camila Valdivia"
                value={primaryDoctor}
                onChange={(e) => setPrimaryDoctor(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="pat-emergency">Contacto de emergencia</label>
              <input
                id="pat-emergency"
                maxLength={150}
                placeholder="Ej. Papá · +56 9 1234 5678"
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="pat-notes">Notas generales</label>
            <textarea
              id="pat-notes"
              maxLength={1000}
              placeholder="Cuidados especiales, antecedentes importantes o recordatorios."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>

        <div className="modal-footer" style={{ justifyContent: editing && onDelete ? 'space-between' : 'flex-end' }}>
          {editing && onDelete && (
            <button
              type="button"
              className="btn btn-danger-ghost btn-sm"
              disabled={saving}
              onClick={() => void handleDelete()}
            >
              <Trash2 size={14} /> Eliminar perfil
            </button>
          )}
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
              Cancelar
            </button>
            <button type="submit" id="btn-save-patient" className="btn btn-primary" disabled={saving}>
              {saving ? 'Guardando...' : editing ? 'Guardar cambios' : 'Guardar familiar'}
            </button>
          </div>
        </div>
      </form>
    </ModalFrame>
  );
}

/* ==================== Consultation Form ==================== */

interface ConsultationFormModalProps {
  patients: Patient[];
  defaultPatientId?: string;
  editing?: Consultation;
  suggestedSpecialties?: string[];
  onClose: () => void;
  onSubmit: (data: ConsultationInput, editingId?: string) => Promise<void>;
}

export function ConsultationFormModal({
  patients,
  defaultPatientId,
  editing,
  suggestedSpecialties,
  onClose,
  onSubmit,
}: ConsultationFormModalProps) {
  const [patientId, setPatientId] = useState(
    editing?.patientId || defaultPatientId || patients[0]?.id || ''
  );
  const [date, setDate] = useState(editing?.date || getTodayIso());
  const [time, setTime] = useState(editing?.time || '');
  const [status, setStatus] = useState<ConsultationStatus>(editing?.status || 'programada');
  const [type, setType] = useState<ConsultationType>(editing?.type || 'control');
  const [specialty, setSpecialty] = useState(editing?.specialty || '');
  const [doctorName, setDoctorName] = useState(editing?.doctorName || '');
  const [facility, setFacility] = useState(editing?.facility || '');
  const [reason, setReason] = useState(editing?.reason || '');
  const [diagnosis, setDiagnosis] = useState(editing?.diagnosis || '');
  const [indications, setIndications] = useState(editing?.indications || '');
  const [nextControlDate, setNextControlDate] = useState(editing?.nextControlDate || '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onSubmit(
        {
          patientId,
          date,
          time,
          status,
          type,
          specialty,
          doctorName,
          facility,
          reason,
          diagnosis,
          indications,
          nextControlDate,
        },
        editing?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos guardar la consulta.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalFrame
      title={editing ? 'Editar consulta' : 'Nueva consulta o control'}
      onClose={onClose}
    >
      <form onSubmit={(e) => void handleSubmit(e)} style={{ display: 'contents' }}>
        <div className="modal-body">
          {error && <div className="error-box" role="alert">{error}</div>}

          <div className="field">
            <label htmlFor="con-patient">Familiar *</label>
            <select
              id="con-patient"
              required
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.relationship})
                </option>
              ))}
            </select>
          </div>

          <div className="form-grid two">
            <div className="field">
              <label htmlFor="con-date">Fecha *</label>
              <input
                id="con-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="con-time">Hora (opcional)</label>
              <input
                id="con-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>
          </div>

          <div className="form-grid two">
            <div className="field">
              <label htmlFor="con-status">Estado *</label>
              <select
                id="con-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ConsultationStatus)}
              >
                <option value="programada">Programada</option>
                <option value="realizada">Realizada</option>
                <option value="cancelada">Cancelada</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="con-type">Tipo de atención *</label>
              <select
                id="con-type"
                value={type}
                onChange={(e) => setType(e.target.value as ConsultationType)}
              >
                <option value="control">Control</option>
                <option value="especialista">Especialista</option>
                <option value="urgencia">Urgencia</option>
                <option value="telemedicina">Telemedicina</option>
              </select>
            </div>
          </div>

          <div className="form-grid two">
            <div className="field">
              <label htmlFor="con-specialty">Especialidad *</label>
              <input
                id="con-specialty"
                required
                maxLength={100}
                list={suggestedSpecialties && suggestedSpecialties.length > 0 ? 'specialties-datalist' : undefined}
                placeholder="Ej. Pediatría, Cardiología"
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
              />
              {suggestedSpecialties && suggestedSpecialties.length > 0 && (
                <datalist id="specialties-datalist">
                  {suggestedSpecialties.map((spec) => (
                    <option key={spec} value={spec} />
                  ))}
                </datalist>
              )}
            </div>
            <div className="field">
              <label htmlFor="con-doctor">Profesional *</label>
              <input
                id="con-doctor"
                required
                maxLength={120}
                placeholder="Ej. Dra. Camila Valdivia"
                value={doctorName}
                onChange={(e) => setDoctorName(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="con-facility">Centro médico o clínica</label>
            <input
              id="con-facility"
              maxLength={150}
              placeholder="Ej. Clínica Andes Salud"
              value={facility}
              onChange={(e) => setFacility(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="con-reason">Motivo de consulta *</label>
            <input
              id="con-reason"
              required
              maxLength={300}
              placeholder="Ej. Control trimestral de seguimiento"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="con-diagnosis">Diagnóstico o conclusión</label>
            <textarea
              id="con-diagnosis"
              maxLength={1000}
              placeholder="Qué indicó o concluyó el médico en la atención."
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="con-indications">Indicaciones, recetas y cuidados</label>
            <textarea
              id="con-indications"
              maxLength={1500}
              placeholder="Cambios de dosis, exámenes solicitados o pasos a seguir."
              value={indications}
              onChange={(e) => setIndications(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="con-next">Próximo control sugerido</label>
            <input
              id="con-next"
              type="date"
              value={nextControlDate}
              onChange={(e) => setNextControlDate(e.target.value)}
            />
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button type="submit" id="btn-save-consultation" className="btn btn-primary" disabled={saving}>
            {saving ? 'Guardando...' : editing ? 'Guardar cambios' : 'Guardar consulta'}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

/* ==================== Exam Form ==================== */

interface ExamFormModalProps {
  patients: Patient[];
  defaultPatientId?: string;
  editing?: Exam;
  onClose: () => void;
  onSubmit: (data: ExamInput, editingId?: string) => Promise<void>;
}

export function ExamFormModal({
  patients,
  defaultPatientId,
  editing,
  onClose,
  onSubmit,
}: ExamFormModalProps) {
  const [patientId, setPatientId] = useState(
    editing?.patientId || defaultPatientId || patients[0]?.id || ''
  );
  const [date, setDate] = useState(editing?.date || getTodayIso());
  const [name, setName] = useState(editing?.name || '');
  const [category, setCategory] = useState<ExamCategory>(editing?.category || 'laboratorio');
  const [status, setStatus] = useState<ExamStatus>(editing?.status || 'pendiente');
  const [facility, setFacility] = useState(editing?.facility || '');
  const [resultSummary, setResultSummary] = useState(editing?.resultSummary || '');
  const [doctorNotes, setDoctorNotes] = useState(editing?.doctorNotes || '');
  const [referenceLink, setReferenceLink] = useState(editing?.referenceLink || '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onSubmit(
        {
          patientId,
          date,
          name,
          category,
          status,
          facility,
          resultSummary,
          doctorNotes,
          referenceLink,
        },
        editing?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos guardar el examen.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalFrame title={editing ? 'Editar examen' : 'Registrar examen'} onClose={onClose}>
      <form onSubmit={(e) => void handleSubmit(e)} style={{ display: 'contents' }}>
        <div className="modal-body">
          {error && <div className="error-box" role="alert">{error}</div>}

          <div className="field">
            <label htmlFor="ex-patient">Familiar *</label>
            <select
              id="ex-patient"
              required
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.relationship})
                </option>
              ))}
            </select>
          </div>

          <div className="form-grid two">
            <div className="field">
              <label htmlFor="ex-date">Fecha *</label>
              <input
                id="ex-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="ex-category">Categoría *</label>
              <select
                id="ex-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ExamCategory)}
              >
                <option value="laboratorio">Laboratorio</option>
                <option value="imagen">Imagen</option>
                <option value="funcional">Funcional</option>
                <option value="otro">Otro</option>
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="ex-name">Nombre del examen *</label>
            <input
              id="ex-name"
              required
              maxLength={150}
              placeholder="Ej. Hemograma completo, Radiografía de tórax"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="form-grid two">
            <div className="field">
              <label htmlFor="ex-status">Estado / resultado *</label>
              <select
                id="ex-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ExamStatus)}
              >
                <option value="normal">Normal</option>
                <option value="atencion">Requiere atención</option>
                <option value="pendiente">Pendiente</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="ex-facility">Laboratorio o centro</label>
              <input
                id="ex-facility"
                maxLength={150}
                placeholder="Ej. Laboratorio Clínico Bionet"
                value={facility}
                onChange={(e) => setFacility(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="ex-summary">Resumen de resultados</label>
            <textarea
              id="ex-summary"
              maxLength={1000}
              placeholder="Valores principales o conclusión del informe."
              value={resultSummary}
              onChange={(e) => setResultSummary(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="ex-notes">Observaciones médicas</label>
            <textarea
              id="ex-notes"
              maxLength={1000}
              placeholder="Comentarios de tu médico sobre este resultado."
              value={doctorNotes}
              onChange={(e) => setDoctorNotes(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="ex-link">Enlace seguro al portal del laboratorio (opcional)</label>
            <input
              id="ex-link"
              type="url"
              maxLength={500}
              placeholder="https://portal.ejemplo.cl/resultado"
              value={referenceLink}
              onChange={(e) => setReferenceLink(e.target.value)}
            />
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button type="submit" id="btn-save-exam" className="btn btn-primary" disabled={saving}>
            {saving ? 'Guardando...' : editing ? 'Guardar cambios' : 'Guardar examen'}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

/* ==================== Medication Form ==================== */

interface MedicationFormModalProps {
  patients: Patient[];
  defaultPatientId?: string;
  editing?: Medication;
  onClose: () => void;
  onSubmit: (data: MedicationInput, editingId?: string) => Promise<void>;
}

export function MedicationFormModal({
  patients,
  defaultPatientId,
  editing,
  onClose,
  onSubmit,
}: MedicationFormModalProps) {
  const [patientId, setPatientId] = useState(
    editing?.patientId || defaultPatientId || patients[0]?.id || ''
  );
  const [name, setName] = useState(editing?.name || '');
  const [dosage, setDosage] = useState(editing?.dosage || '');
  const [frequency, setFrequency] = useState(editing?.frequency || '');
  const [schedule, setSchedule] = useState(editing?.schedule || '');
  const [purpose, setPurpose] = useState(editing?.purpose || '');
  const [prescribedBy, setPrescribedBy] = useState(editing?.prescribedBy || '');
  const [startDate, setStartDate] = useState(editing?.startDate || '');
  const [endDate, setEndDate] = useState(editing?.endDate || '');
  const [notes, setNotes] = useState(editing?.notes || '');
  const [active, setActive] = useState(editing ? editing.active : true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onSubmit(
        {
          patientId,
          name,
          dosage,
          frequency,
          schedule,
          purpose,
          prescribedBy,
          startDate,
          endDate,
          notes,
          active,
        },
        editing?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos guardar el medicamento.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalFrame
      title={editing ? 'Editar medicamento' : 'Nuevo medicamento'}
      onClose={onClose}
    >
      <form onSubmit={(e) => void handleSubmit(e)} style={{ display: 'contents' }}>
        <div className="modal-body">
          {error && <div className="error-box" role="alert">{error}</div>}

          <div className="field">
            <label htmlFor="med-patient">Familiar *</label>
            <select
              id="med-patient"
              required
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.relationship})
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="med-name">Nombre y presentación *</label>
            <input
              id="med-name"
              required
              maxLength={120}
              placeholder="Ej. Budesonida inhalador 200 mcg"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="form-grid two">
            <div className="field">
              <label htmlFor="med-dosage">Dosis *</label>
              <input
                id="med-dosage"
                required
                maxLength={100}
                placeholder="Ej. 1 puff, 5 ml, 1 comprimido"
                value={dosage}
                onChange={(e) => setDosage(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="med-frequency">Frecuencia *</label>
              <input
                id="med-frequency"
                required
                maxLength={100}
                placeholder="Ej. Cada 12 horas, SOS"
                value={frequency}
                onChange={(e) => setFrequency(e.target.value)}
              />
            </div>
          </div>

          <div className="form-grid two">
            <div className="field">
              <label htmlFor="med-schedule">Horarios sugeridos</label>
              <input
                id="med-schedule"
                maxLength={100}
                placeholder="Ej. 08:00 y 20:00"
                value={schedule}
                onChange={(e) => setSchedule(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="med-doctor">Indicado por</label>
              <input
                id="med-doctor"
                maxLength={120}
                placeholder="Ej. Dra. Camila Valdivia"
                value={prescribedBy}
                onChange={(e) => setPrescribedBy(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="med-purpose">Para qué se utiliza</label>
            <input
              id="med-purpose"
              maxLength={200}
              placeholder="Ej. Control preventivo de asma"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
            />
          </div>

          <div className="form-grid two">
            <div className="field">
              <label htmlFor="med-start">Fecha de inicio</label>
              <input
                id="med-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="med-end">Fecha de término</label>
              <input
                id="med-end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="med-notes">Notas de administración</label>
            <textarea
              id="med-notes"
              maxLength={500}
              placeholder="Ej. Enjuagar boca después de usar, tomar en ayunas."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <label className="checkbox-row" htmlFor="med-active">
            <input
              id="med-active"
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
            />
            Tratamiento actualmente activo
          </label>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button type="submit" id="btn-save-medication" className="btn btn-primary" disabled={saving}>
            {saving ? 'Guardando...' : editing ? 'Guardar cambios' : 'Guardar medicamento'}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}
