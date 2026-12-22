export type AppMode = 'demo' | 'personal';

export type NavTab = 'resumen' | 'controles' | 'examenes' | 'medicacion';

export type ConsultationStatus = 'realizada' | 'programada' | 'cancelada';
export type ConsultationType = 'control' | 'especialista' | 'urgencia' | 'telemedicina';

export type ExamCategory = 'laboratorio' | 'imagen' | 'funcional' | 'otro';
export type ExamStatus = 'normal' | 'atencion' | 'pendiente';

export interface DemoAccountInfo {
  ownerId: string;
  name: string;
  email: string;
  note: string;
}

export interface Patient {
  id: string;
  ownerId: string;
  name: string;
  relationship: string;
  birthDate: string;
  mainCondition: string;
  bloodType?: string;
  allergies?: string;
  primaryDoctor?: string;
  emergencyContact?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Consultation {
  id: string;
  ownerId: string;
  patientId: string;
  date: string;
  time?: string;
  status: ConsultationStatus;
  type: ConsultationType;
  specialty: string;
  doctorName: string;
  facility?: string;
  reason: string;
  diagnosis?: string;
  indications?: string;
  nextControlDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Exam {
  id: string;
  ownerId: string;
  patientId: string;
  date: string;
  name: string;
  category: ExamCategory;
  status: ExamStatus;
  facility?: string;
  resultSummary?: string;
  doctorNotes?: string;
  referenceLink?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Medication {
  id: string;
  ownerId: string;
  patientId: string;
  name: string;
  dosage: string;
  frequency: string;
  active: boolean;
  schedule?: string;
  purpose?: string;
  prescribedBy?: string;
  startDate?: string;
  endDate?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type PatientInput = Omit<Patient, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;
export type ConsultationInput = Omit<Consultation, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;
export type ExamInput = Omit<Exam, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;
export type MedicationInput = Omit<Medication, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;

export interface DemoPayload {
  demoAccount: DemoAccountInfo;
  patients: Patient[];
  consultations: Consultation[];
  exams: Exam[];
  medications: Medication[];
}

export type ModalState =
  | { kind: 'closed' }
  | { kind: 'patient'; editing?: Patient }
  | { kind: 'consultation'; editing?: Consultation; defaultPatientId?: string }
  | { kind: 'exam'; editing?: Exam; defaultPatientId?: string }
  | { kind: 'medication'; editing?: Medication; defaultPatientId?: string }
  | { kind: 'brief'; patient: Patient };
