import type {
  Consultation,
  ConsultationStatus,
  ConsultationType,
  Exam,
  ExamCategory,
  ExamStatus,
  Medication,
  Patient,
} from '../types';

const MONTHS_SHORT = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

export function formatShortDate(isoDate?: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '—';
  const [y, m, d] = isoDate.split('-').map(Number);
  const monthLabel = MONTHS_SHORT[(m || 1) - 1] ?? '';
  return `${d} ${monthLabel} ${y}`;
}

export function formatLongDate(isoDate?: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '—';
  const [y, m, d] = isoDate.split('-').map(Number);
  const dateObj = new Date(y, (m || 1) - 1, d);
  return new Intl.DateTimeFormat('es-CL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(dateObj);
}

export function formatDateTime(iso?: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('es-CL', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatRelativeTime(iso?: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'Hace un momento';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Hace ${diffHours} h`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Ayer';
  if (diffDays < 30) return `Hace ${diffDays} días`;
  return formatShortDate(date.toISOString().slice(0, 10));
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDaysFromToday(isoDate?: string): number | null {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const [y, m, d] = isoDate.split('-').map(Number);
  const target = new Date(y, (m || 1) - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / 86_400_000);
}

export function describeRelativeDays(isoDate?: string): string {
  const diff = getDaysFromToday(isoDate);
  if (diff === null) return '';
  if (diff === 0) return 'Hoy';
  if (diff === 1) return 'Mañana';
  if (diff > 1) return `En ${diff} días`;
  if (diff === -1) return 'Ayer';
  return `Hace ${Math.abs(diff)} días`;
}

export function calculateAgeLabel(birthDate?: string): string {
  if (!birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return '';
  const [by, bm, bd] = birthDate.split('-').map(Number);
  const today = new Date();
  let years = today.getFullYear() - by;
  let months = today.getMonth() + 1 - bm;
  if (today.getDate() < bd) months -= 1;
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  if (years < 0) return '';
  if (years === 0) {
    return months <= 1 ? `${Math.max(0, months)} mes` : `${months} meses`;
  }
  return years === 1 ? '1 año' : `${years} años`;
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const CONSULTATION_STATUS_LABELS: Record<ConsultationStatus, string> = {
  programada: 'Programada',
  realizada: 'Realizada',
  cancelada: 'Cancelada',
};

export const CONSULTATION_TYPE_LABELS: Record<ConsultationType, string> = {
  control: 'Control',
  especialista: 'Especialista',
  urgencia: 'Urgencia',
  telemedicina: 'Telemedicina',
};

export const EXAM_CATEGORY_LABELS: Record<ExamCategory, string> = {
  laboratorio: 'Laboratorio',
  imagen: 'Imagen',
  funcional: 'Funcional',
  otro: 'Otro',
};

export const EXAM_STATUS_LABELS: Record<ExamStatus, string> = {
  normal: 'Normal',
  atencion: 'Atención',
  pendiente: 'Pendiente',
};

export function hasRealAllergies(allergies?: string): boolean {
  if (!allergies) return false;
  const cleaned = allergies.trim().toLowerCase();
  if (!cleaned) return false;
  return !['ninguna', 'ninguna conocida', 'no', 'no conocida', 'sin alergias', 'n/a', '-'].includes(cleaned);
}

export function buildClinicalBriefText(
  patient: Patient,
  consultations: Consultation[],
  exams: Exam[],
  medications: Medication[]
): string {
  const age = calculateAgeLabel(patient.birthDate);
  const activeMeds = medications.filter((m) => m.active);
  const upcoming = consultations
    .filter((c) => c.status === 'programada')
    .sort((a, b) => a.date.localeCompare(b.date));
  const recentConsults = consultations
    .filter((c) => c.status === 'realizada')
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);
  const recentExams = [...exams]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6);

  const lines: string[] = [
    `FICHA RESUMEN PARA CONSULTA — ${patient.name.toUpperCase()}`,
    `Relación: ${patient.relationship}${age ? ` · Edad: ${age}` : ''} · Nacimiento: ${formatShortDate(patient.birthDate)}`,
    `Condición principal: ${patient.mainCondition}`,
  ];
  if (patient.bloodType) lines.push(`Grupo sanguíneo: ${patient.bloodType}`);
  lines.push(`Alergias: ${patient.allergies || 'No registradas'}`);
  if (patient.primaryDoctor) lines.push(`Médico tratante: ${patient.primaryDoctor}`);
  if (patient.emergencyContact) lines.push(`Contacto de emergencia: ${patient.emergencyContact}`);
  if (patient.notes) lines.push(`Antecedentes / Notas: ${patient.notes}`);

  lines.push('', 'MEDICACIÓN ACTIVA');
  if (activeMeds.length === 0) {
    lines.push('- Sin medicamentos activos registrados.');
  } else {
    for (const m of activeMeds) {
      const extras = [m.dosage, m.frequency, m.schedule].filter(Boolean).join(' · ');
      lines.push(`- ${m.name}: ${extras}${m.purpose ? ` (${m.purpose})` : ''}`);
    }
  }

  if (upcoming.length > 0) {
    lines.push('', 'PRÓXIMOS CONTROLES');
    for (const c of upcoming.slice(0, 3)) {
      lines.push(
        `- ${formatShortDate(c.date)}${c.time ? ` ${c.time}` : ''} · ${c.specialty} (${c.doctorName}): ${c.reason}`
      );
    }
  }

  lines.push('', 'ÚLTIMAS CONSULTAS REALIZADAS');
  if (recentConsults.length === 0) {
    lines.push('- Sin consultas realizadas registradas.');
  } else {
    for (const c of recentConsults) {
      lines.push(
        `- ${formatShortDate(c.date)} · ${c.specialty} (${c.doctorName}): ${c.diagnosis || c.reason}`
      );
      if (c.indications) lines.push(`  Indicaciones: ${c.indications}`);
    }
  }

  lines.push('', 'EXÁMENES RECIENTES');
  if (recentExams.length === 0) {
    lines.push('- Sin exámenes registrados.');
  } else {
    for (const e of recentExams) {
      lines.push(
        `- ${formatShortDate(e.date)} · ${e.name} [${EXAM_STATUS_LABELS[e.status]}]${
          e.resultSummary ? `: ${e.resultSummary}` : ''
        }`
      );
    }
  }

  return lines.join('\n');
}
