export type AppMode = 'demo' | 'personal' | 'admin';

export type NavTab = 'resumen' | 'controles' | 'examenes' | 'medicacion';

export type AdminTab = 'resumen' | 'usuarios' | 'conexiones' | 'configuracion';

export type AccountStatus = 'active' | 'disabled';
export type UserRole = 'admin' | 'user';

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

export interface PublicSystemSettings {
  demoEnabled: boolean;
  announcementEnabled: boolean;
  announcementText: string;
  specialties: string[];
}

export interface SystemSettings extends PublicSystemSettings {
  updatedAt: string;
  updatedBy: string;
}

export interface UserAccount {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: UserRole;
  status: AccountStatus;
  firstLoginAt: string;
  lastLoginAt: string;
  lastSeenAt: string;
  loginCount: number;
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserAccountActivity {
  patients: number;
  consultations: number;
  exams: number;
  medications: number;
}

export interface AdminUserRecord extends UserAccount {
  activity: UserAccountActivity;
}

export interface LoginLog {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  eventType: 'login' | 'session' | 'admin_action';
  details: string;
  deviceSummary: string;
  createdAt: string;
}

export interface AdminSystemStats {
  totalUsers: number;
  activeUsers: number;
  disabledUsers: number;
  activeLast7d: number;
  activeLast30d: number;
  totalLogins: number;
  totalPatients: number;
  totalConsultations: number;
  totalExams: number;
  totalMedications: number;
}

export interface AdminOverviewPayload {
  stats: AdminSystemStats;
  users: AdminUserRecord[];
  loginLogs: LoginLog[];
  settings: SystemSettings;
}

export type ModalState =
  | { kind: 'closed' }
  | { kind: 'patient'; editing?: Patient }
  | { kind: 'consultation'; editing?: Consultation; defaultPatientId?: string }
  | { kind: 'exam'; editing?: Exam; defaultPatientId?: string }
  | { kind: 'medication'; editing?: Medication; defaultPatientId?: string }
  | { kind: 'brief'; patient: Patient };
