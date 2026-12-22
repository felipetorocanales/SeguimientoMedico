import {
  Activity,
  CalendarClock,
  Eye,
  FlaskConical,
  HeartPulse,
  LogIn,
  LogOut,
  Pill,
  Plus,
  Shield,
  UserCheck,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AppMode, NavTab, Patient } from '../types';

interface MobileHeaderProps {
  mode: AppMode;
  user: User | null;
  isAdmin: boolean;
  demoEnabled: boolean;
  patients: Patient[];
  selectedPatientId: string | 'all';
  onSelectPatient: (id: string | 'all') => void;
  onAddPatient: () => void;
  onOpenAdmin: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onSwitchMode: (mode: AppMode) => void;
}

export function MobileHeader({
  mode,
  user,
  isAdmin,
  demoEnabled,
  patients,
  selectedPatientId,
  onSelectPatient,
  onAddPatient,
  onOpenAdmin,
  onSignIn,
  onSignOut,
  onSwitchMode,
}: MobileHeaderProps) {
  const isDemo = mode === 'demo';
  const canToggleDemo = demoEnabled || isAdmin;

  return (
    <header className="mobile-header">
      <div className="mobile-header-top">
        <div className="brand" style={{ padding: 0 }}>
          <div className="brand-mark" aria-hidden="true" style={{ width: 30, height: 30 }}>
            <HeartPulse size={16} />
          </div>
          <div className="brand-text">
            <span className="brand-name" style={{ fontSize: 15 }}>Bitácora Salud</span>
            <span className="brand-sub">{isDemo ? 'Modo Demo' : 'Mi cuenta'}</span>
          </div>
        </div>

        <div className="mobile-header-actions">
          {isAdmin && (
            <button
              type="button"
              id="btn-mobile-admin"
              className="btn btn-secondary btn-sm"
              onClick={onOpenAdmin}
              aria-label="Intranet Admin"
              title="Intranet Admin"
            >
              <Shield size={14} color="var(--accent)" />
              Admin
            </button>
          )}
          {user ? (
            <>
              {canToggleDemo && (
                <button
                  type="button"
                  id="btn-mobile-toggle-mode"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onSwitchMode(isDemo ? 'personal' : 'demo')}
                >
                  {isDemo ? <UserCheck size={13} /> : <Eye size={13} />}
                  {isDemo ? 'Mi cuenta' : 'Demo'}
                </button>
              )}
              <button
                type="button"
                id="btn-mobile-signout"
                className="btn btn-ghost btn-sm"
                onClick={onSignOut}
                aria-label="Cerrar sesión"
              >
                <LogOut size={15} />
              </button>
            </>
          ) : (
            <button
              type="button"
              id="btn-mobile-signin"
              className="btn btn-primary btn-sm"
              onClick={onSignIn}
            >
              <LogIn size={14} />
              Entrar
            </button>
          )}
        </div>
      </div>

      <div className="mobile-patient-strip" role="tablist" aria-label="Seleccionar familiar">
        {patients.length > 1 && (
          <button
            type="button"
            id="mobile-pill-all"
            className={`patient-pill ${selectedPatientId === 'all' ? 'active' : ''}`}
            onClick={() => onSelectPatient('all')}
          >
            Todos
          </button>
        )}
        {patients.map((patient) => (
          <button
            key={patient.id}
            type="button"
            id={`mobile-pill-${patient.id}`}
            className={`patient-pill ${selectedPatientId === patient.id ? 'active' : ''}`}
            onClick={() => onSelectPatient(patient.id)}
          >
            {patient.name.split(' ')[0]}
          </button>
        ))}
        <button
          type="button"
          id="mobile-pill-add"
          className="patient-pill"
          onClick={onAddPatient}
        >
          <Plus size={13} />
          Familiar
        </button>
      </div>
    </header>
  );
}

interface BottomNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
}

export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  return (
    <nav className="bottom-nav" aria-label="Navegación inferior">
      <button
        type="button"
        id="bottom-nav-resumen"
        className={`bottom-nav-item ${activeTab === 'resumen' ? 'active' : ''}`}
        onClick={() => onSelectTab('resumen')}
      >
        <Activity size={19} />
        <span>Resumen</span>
      </button>
      <button
        type="button"
        id="bottom-nav-controles"
        className={`bottom-nav-item ${activeTab === 'controles' ? 'active' : ''}`}
        onClick={() => onSelectTab('controles')}
      >
        <CalendarClock size={19} />
        <span>Controles</span>
      </button>
      <button
        type="button"
        id="bottom-nav-examenes"
        className={`bottom-nav-item ${activeTab === 'examenes' ? 'active' : ''}`}
        onClick={() => onSelectTab('examenes')}
      >
        <FlaskConical size={19} />
        <span>Exámenes</span>
      </button>
      <button
        type="button"
        id="bottom-nav-medicacion"
        className={`bottom-nav-item ${activeTab === 'medicacion' ? 'active' : ''}`}
        onClick={() => onSelectTab('medicacion')}
      >
        <Pill size={19} />
        <span>Medicación</span>
      </button>
    </nav>
  );
}
