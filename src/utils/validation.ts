import type {
  ConsultationInput,
  ExamInput,
  MedicationInput,
  PatientInput,
} from '../types';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;
const HTTPS_URL_RE = /^https:\/\/.+$/;

export function sanitizePatientInput(raw: PatientInput): PatientInput {
  return {
    name: raw.name.trim(),
    relationship: raw.relationship.trim(),
    birthDate: raw.birthDate.trim(),
    mainCondition: raw.mainCondition.trim(),
    bloodType: (raw.bloodType ?? '').trim(),
    allergies: (raw.allergies ?? '').trim(),
    primaryDoctor: (raw.primaryDoctor ?? '').trim(),
    emergencyContact: (raw.emergencyContact ?? '').trim(),
    notes: (raw.notes ?? '').trim(),
  };
}

export function validatePatientInput(data: PatientInput): string | null {
  if (!data.name || data.name.length > 100) return 'Ingresa un nombre válido (máx. 100 caracteres).';
  if (!data.relationship || data.relationship.length > 50) return 'Indica el parentesco o relación (máx. 50 caracteres).';
  if (!ISO_DATE_RE.test(data.birthDate)) return 'Selecciona una fecha de nacimiento válida.';
  if (!data.mainCondition || data.mainCondition.length > 200) return 'Describe la condición principal en seguimiento (máx. 200 caracteres).';
  if ((data.bloodType ?? '').length > 10) return 'El grupo sanguíneo es demasiado largo.';
  if ((data.allergies ?? '').length > 300) return 'El campo de alergias supera los 300 caracteres.';
  if ((data.primaryDoctor ?? '').length > 120) return 'El médico tratante supera los 120 caracteres.';
  if ((data.emergencyContact ?? '').length > 150) return 'El contacto de emergencia supera los 150 caracteres.';
  if ((data.notes ?? '').length > 1000) return 'Las notas superan los 1.000 caracteres.';
  return null;
}

export function sanitizeConsultationInput(raw: ConsultationInput): ConsultationInput {
  return {
    patientId: raw.patientId.trim(),
    date: raw.date.trim(),
    time: (raw.time ?? '').trim(),
    status: raw.status,
    type: raw.type,
    specialty: raw.specialty.trim(),
    doctorName: raw.doctorName.trim(),
    facility: (raw.facility ?? '').trim(),
    reason: raw.reason.trim(),
    diagnosis: (raw.diagnosis ?? '').trim(),
    indications: (raw.indications ?? '').trim(),
    nextControlDate: (raw.nextControlDate ?? '').trim(),
  };
}

export function validateConsultationInput(data: ConsultationInput): string | null {
  if (!data.patientId || data.patientId.length > 128) return 'Selecciona un familiar.';
  if (!ISO_DATE_RE.test(data.date)) return 'Selecciona una fecha válida para la consulta.';
  if (data.time && !TIME_RE.test(data.time)) return 'Ingresa una hora válida (HH:mm).';
  if (!['realizada', 'programada', 'cancelada'].includes(data.status)) return 'Estado inválido.';
  if (!['control', 'especialista', 'urgencia', 'telemedicina'].includes(data.type)) return 'Tipo de atención inválido.';
  if (!data.specialty || data.specialty.length > 100) return 'Ingresa la especialidad (máx. 100 caracteres).';
  if (!data.doctorName || data.doctorName.length > 120) return 'Ingresa el nombre del profesional (máx. 120 caracteres).';
  if ((data.facility ?? '').length > 150) return 'El centro médico supera los 150 caracteres.';
  if (!data.reason || data.reason.length > 300) return 'Describe el motivo de consulta (máx. 300 caracteres).';
  if ((data.diagnosis ?? '').length > 1000) return 'El diagnóstico supera los 1.000 caracteres.';
  if ((data.indications ?? '').length > 1500) return 'Las indicaciones superan los 1.500 caracteres.';
  if (data.nextControlDate && !ISO_DATE_RE.test(data.nextControlDate)) return 'La fecha de próximo control no es válida.';
  return null;
}

export function sanitizeExamInput(raw: ExamInput): ExamInput {
  return {
    patientId: raw.patientId.trim(),
    date: raw.date.trim(),
    name: raw.name.trim(),
    category: raw.category,
    status: raw.status,
    facility: (raw.facility ?? '').trim(),
    resultSummary: (raw.resultSummary ?? '').trim(),
    doctorNotes: (raw.doctorNotes ?? '').trim(),
    referenceLink: (raw.referenceLink ?? '').trim(),
  };
}

export function validateExamInput(data: ExamInput): string | null {
  if (!data.patientId || data.patientId.length > 128) return 'Selecciona un familiar.';
  if (!ISO_DATE_RE.test(data.date)) return 'Selecciona una fecha válida para el examen.';
  if (!data.name || data.name.length > 150) return 'Ingresa el nombre del examen (máx. 150 caracteres).';
  if (!['laboratorio', 'imagen', 'funcional', 'otro'].includes(data.category)) return 'Categoría inválida.';
  if (!['normal', 'atencion', 'pendiente'].includes(data.status)) return 'Estado inválido.';
  if ((data.facility ?? '').length > 150) return 'El laboratorio o centro supera los 150 caracteres.';
  if ((data.resultSummary ?? '').length > 1000) return 'El resumen de resultado supera los 1.000 caracteres.';
  if ((data.doctorNotes ?? '').length > 1000) return 'Las observaciones superan los 1.000 caracteres.';
  if (data.referenceLink) {
    if (data.referenceLink.length > 500 || !HTTPS_URL_RE.test(data.referenceLink)) {
      return 'El enlace del resultado debe comenzar con https:// (máx. 500 caracteres).';
    }
  }
  return null;
}

export function sanitizeMedicationInput(raw: MedicationInput): MedicationInput {
  return {
    patientId: raw.patientId.trim(),
    name: raw.name.trim(),
    dosage: raw.dosage.trim(),
    frequency: raw.frequency.trim(),
    active: Boolean(raw.active),
    schedule: (raw.schedule ?? '').trim(),
    purpose: (raw.purpose ?? '').trim(),
    prescribedBy: (raw.prescribedBy ?? '').trim(),
    startDate: (raw.startDate ?? '').trim(),
    endDate: (raw.endDate ?? '').trim(),
    notes: (raw.notes ?? '').trim(),
  };
}

export function validateMedicationInput(data: MedicationInput): string | null {
  if (!data.patientId || data.patientId.length > 128) return 'Selecciona un familiar.';
  if (!data.name || data.name.length > 120) return 'Ingresa el nombre del medicamento (máx. 120 caracteres).';
  if (!data.dosage || data.dosage.length > 100) return 'Indica la dosis (máx. 100 caracteres).';
  if (!data.frequency || data.frequency.length > 100) return 'Indica la frecuencia (máx. 100 caracteres).';
  if ((data.schedule ?? '').length > 100) return 'El horario supera los 100 caracteres.';
  if ((data.purpose ?? '').length > 200) return 'El propósito supera los 200 caracteres.';
  if ((data.prescribedBy ?? '').length > 120) return 'El profesional supera los 120 caracteres.';
  if (data.startDate && !ISO_DATE_RE.test(data.startDate)) return 'La fecha de inicio no es válida.';
  if (data.endDate && !ISO_DATE_RE.test(data.endDate)) return 'La fecha de término no es válida.';
  if ((data.notes ?? '').length > 500) return 'Las notas superan los 500 caracteres.';
  return null;
}
