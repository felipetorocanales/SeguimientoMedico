import {
  Activity,
  CalendarClock,
  Eye,
  FileText,
  FlaskConical,
  HeartPulse,
  LogIn,
  LogOut,
  Pill,
  Plus,
  Shield,
  UserCheck,
  Users,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AppMode, DemoAccountInfo, NavTab, Patient } from '../types';
import { calculateAgeLabel, getInitials } from '../utils/format';

interface SidebarProps {
  mode: AppMode;
  user: User | null;
  isAdmin: boolean;
  demoEnabled: boolean;
  demoAccount: DemoAccountInfo | null;
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  patients: Patient[];
  selectedPatientId: string | 'all';
  onSelectPatient: (id: string | 'all') => void;
  counts: {
    upcoming: number;
    exams: number;
    activeMeds: number;
  };
  onAddPatient: () => void;
  onOpenBrief: () => void;
  onOpenAdmin: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onSwitchMode: (mode: AppMode) => void;
}

export function Sidebar({
  mode,
  user,
  isAdmin,
  demoEnabled,
  demoAccount,
  activeTab,
  onSelectTab,
  patients,
  selectedPatientId,
  onSelectPatient,
  counts,
  onAddPatient,
  onOpenBrief,
  onOpenAdmin,
  onSignIn,
  onSignOut,
  onSwitchMode,
}: SidebarProps) {
  const isDemo = mode === 'demo';
  const canToggleDemo = demoEnabled || isAdmin;
  const activePatient =
    selectedPatientId === 'all' ? null : patients.find((p) => p.id === selectedPatientId) || null;

  return (
    <aside className="sidebar" aria-label="Navegación principal">
      <div className="brand">
        <div className="brand-mark" aria-hidden="true">
          <HeartPulse size={18} />
        </div>
        <div className="brand-text">
          <span className="brand-name">Bitácora Salud</span>
          <span className="brand-sub">Seguimiento familiar</span>
        </div>
      </div>

      <div className="sidebar-section">
        <div className="sidebar-label">
          <span>Familiares</span>
          <button
            type="button"
            id="btn-sidebar-add-patient"
            className="btn-link-inline"
            onClick={onAddPatient}
            aria-label="Agregar familiar"
          >
            <Plus size={14} />
            Agregar
          </button>
        </div>

        <div className="nav-list">
          {patients.length > 1 && (
            <button
              type="button"
              id="btn-patient-all"
              className={`patient-item ${selectedPatientId === 'all' ? 'active' : ''}`}
              onClick={() => onSelectPatient('all')}
            >
              <div className="patient-avatar" aria-hidden="true">
                <Users size={15} />
              </div>
              <div className="patient-meta">
                <strong>Todos los familiares</strong>
                <span>{patients.length} perfiles registrados</span>
              </div>
            </button>
          )}

          {patients.map((patient) => {
            const age = calculateAgeLabel(patient.birthDate);
            return (
              <button
                key={patient.id}
                type="button"
                id={`btn-patient-${patient.id}`}
                className={`patient-item ${selectedPatientId === patient.id ? 'active' : ''}`}
                onClick={() => onSelectPatient(patient.id)}
              >
                <div className="patient-avatar" aria-hidden="true">
                  {getInitials(patient.name)}
                </div>
                <div className="patient-meta">
                  <strong>{patient.name}</strong>
                  <span>
                    {patient.relationship}
                    {age ? ` · ${age}` : ''}
                  </span>
                </div>
              </button>
            );
          })}

          {patients.length === 0 && (
            <div style={{ padding: '6px 8px', fontSize: 12.5, color: 'var(--ink-muted)' }}>
              Aún no agregas familiares.
            </div>
          )}
        </div>
      </div>

      <div className="sidebar-section">
        <div className="sidebar-label">Historial</div>
        <nav className="nav-list" aria-label="Secciones del historial">
          <button
            type="button"
            id="nav-resumen"
            className={`nav-item ${activeTab === 'resumen' ? 'active' : ''}`}
            onClick={() => onSelectTab('resumen')}
          >
            <span className="nav-item-left">
              <Activity size={16} />
              Resumen
            </span>
          </button>
          <button
            type="button"
            id="nav-controles"
            className={`nav-item ${activeTab === 'controles' ? 'active' : ''}`}
            onClick={() => onSelectTab('controles')}
          >
            <span className="nav-item-left">
              <CalendarClock size={16} />
              Controles
            </span>
            {counts.upcoming > 0 && <span className="nav-count">{counts.upcoming}</span>}
          </button>
          <button
            type="button"
            id="nav-examenes"
            className={`nav-item ${activeTab === 'examenes' ? 'active' : ''}`}
            onClick={() => onSelectTab('examenes')}
          >
            <span className="nav-item-left">
              <FlaskConical size={16} />
              Exámenes
            </span>
            {counts.exams > 0 && <span className="nav-count">{counts.exams}</span>}
          </button>
          <button
            type="button"
            id="nav-medicacion"
            className={`nav-item ${activeTab === 'medicacion' ? 'active' : ''}`}
            onClick={() => onSelectTab('medicacion')}
          >
            <span className="nav-item-left">
              <Pill size={16} />
              Medicación
            </span>
            {counts.activeMeds > 0 && <span className="nav-count">{counts.activeMeds}</span>}
          </button>
        </nav>

        {activePatient && (
          <div style={{ marginTop: 12 }}>
            <button
              type="button"
              id="btn-sidebar-brief"
              className="btn btn-secondary btn-sm"
              style={{ width: '100%' }}
              onClick={onOpenBrief}
            >
              <FileText size={14} />
              Ficha para consulta
            </button>
          </div>
        )}
      </div>

      <div className="sidebar-footer">
        {isAdmin && (
          <button
            type="button"
            id="btn-sidebar-admin"
            className="btn btn-secondary btn-sm"
            style={{ width: '100%', justifyContent: 'flex-start' }}
            onClick={onOpenAdmin}
          >
            <Shield size={14} color="var(--accent)" />
            Intranet Admin
          </button>
        )}

        <div className="account-card">
          <div className="account-identity">
            <strong>
              {isDemo
                ? `Demo · ${demoAccount?.name || 'María Morales'}`
                : user?.displayName || 'Mi cuenta'}
            </strong>
            <span>
              {isDemo
                ? 'Datos ficticios de ejemplo'
                : user?.email || 'Cuenta privada'}
            </span>
          </div>

          <div className="account-actions">
            {user ? (
              <>
                {canToggleDemo && (
                  <button
                    type="button"
                    id="btn-sidebar-toggle-mode"
                    className="btn btn-secondary btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => onSwitchMode(isDemo ? 'personal' : 'demo')}
                  >
                    {isDemo ? <UserCheck size={13} /> : <Eye size={13} />}
                    {isDemo ? 'Mi cuenta' : 'Ver Demo'}
                  </button>
                )}
                <button
                  type="button"
                  id="btn-sidebar-signout"
                  className="btn btn-ghost btn-sm"
                  style={canToggleDemo ? undefined : { flex: 1 }}
                  onClick={onSignOut}
                  aria-label="Cerrar sesión"
                  title="Cerrar sesión"
                >
                  <LogOut size={14} />
                  {!canToggleDemo && 'Salir'}
                </button>
              </>
            ) : (
              <button
                type="button"
                id="btn-sidebar-signin"
                className="btn btn-primary btn-sm"
                style={{ width: '100%' }}
                onClick={onSignIn}
              >
                <LogIn size={14} />
                Iniciar sesión con Google
              </button>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
