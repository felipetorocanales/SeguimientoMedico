import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Check,
  Clock,
  Download,
  HeartPulse,
  History,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { useAdminData } from '../hooks/useAdminData';
import type {
  AdminTab,
  AdminUserRecord,
  PublicSystemSettings,
} from '../types';
import { formatDateTime, formatRelativeTime, getInitials } from '../utils/format';

interface AdminIntranetViewProps {
  onBack: () => void;
  onSettingsUpdated: () => Promise<void> | void;
  onNotify: (message: string) => void;
}

type UserFilter = 'todos' | 'activos' | 'deshabilitados' | 'admins';
type LogFilter = 'todos' | 'login' | 'admin_action';

const PRIMARY_ADMIN_EMAIL = 'felipetoro.c@gmail.com';

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",;\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function AdminIntranetView({
  onBack,
  onSettingsUpdated,
  onNotify,
}: AdminIntranetViewProps) {
  const { overview, loading, saving, error, loadOverview, updateUser, saveSettings } =
    useAdminData();

  const [tab, setTab] = useState<AdminTab>('resumen');
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState<UserFilter>('todos');
  const [selectedUser, setSelectedUser] = useState<AdminUserRecord | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [detailError, setDetailError] = useState<string | null>(null);

  const [logSearch, setLogSearch] = useState('');
  const [logFilter, setLogFilter] = useState<LogFilter>('todos');

  const [demoEnabled, setDemoEnabled] = useState(true);
  const [announcementEnabled, setAnnouncementEnabled] = useState(false);
  const [announcementText, setAnnouncementText] = useState('');
  const [specialties, setSpecialties] = useState<string[]>([]);
  const [newSpecialty, setNewSpecialty] = useState('');
  const [settingsError, setSettingsError] = useState<string | null>(null);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (!overview?.settings) return;
    setDemoEnabled(overview.settings.demoEnabled);
    setAnnouncementEnabled(overview.settings.announcementEnabled);
    setAnnouncementText(overview.settings.announcementText);
    setSpecialties(overview.settings.specialties);
  }, [overview?.settings]);

  useEffect(() => {
    if (!selectedUser || !overview) return;
    const latest = overview.users.find((u) => u.uid === selectedUser.uid);
    if (latest) {
      setSelectedUser(latest);
    }
  }, [overview, selectedUser]);

  const openUserDetail = (user: AdminUserRecord) => {
    setSelectedUser(user);
    setNoteDraft(user.adminNotes || '');
    setDetailError(null);
  };

  useEffect(() => {
    if (!selectedUser) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedUser(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedUser]);

  const filteredUsers = useMemo(() => {
    const list = overview?.users || [];
    const q = userSearch.trim().toLowerCase();
    return list
      .filter((u) => {
        if (userFilter === 'activos') return u.status === 'active';
        if (userFilter === 'deshabilitados') return u.status === 'disabled';
        if (userFilter === 'admins') return u.role === 'admin';
        return true;
      })
      .filter((u) => {
        if (!q) return true;
        return [u.displayName, u.email, u.adminNotes]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(q);
      });
  }, [overview?.users, userFilter, userSearch]);

  const filteredLogs = useMemo(() => {
    const list = overview?.loginLogs || [];
    const q = logSearch.trim().toLowerCase();
    return list
      .filter((l) => (logFilter === 'todos' ? true : l.eventType === logFilter))
      .filter((l) => {
        if (!q) return true;
        return [l.displayName, l.email, l.details, l.deviceSummary]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(q);
      });
  }, [overview?.loginLogs, logFilter, logSearch]);

  const selectedUserLogs = useMemo(() => {
    if (!selectedUser || !overview) return [];
    return overview.loginLogs.filter((l) => l.uid === selectedUser.uid).slice(0, 20);
  }, [overview, selectedUser]);

  const handleExportCsv = () => {
    if (filteredUsers.length === 0) {
      onNotify('No hay usuarios para exportar.');
      return;
    }
    const headers = [
      'Nombre',
      'Correo',
      'Rol',
      'Estado',
      'Primer ingreso',
      'Último inicio de sesión',
      'Última conexión',
      'Total ingresos',
      'Familiares',
      'Consultas',
      'Exámenes',
      'Medicamentos',
      'Nota administrativa',
    ];
    const rows = filteredUsers.map((u) => [
      u.displayName,
      u.email,
      u.role === 'admin' ? 'Administrador' : 'Usuario',
      u.status === 'disabled' ? 'Deshabilitado' : 'Activo',
      formatDateTime(u.firstLoginAt),
      formatDateTime(u.lastLoginAt),
      formatDateTime(u.lastSeenAt),
      u.loginCount,
      u.activity.patients,
      u.activity.consultations,
      u.activity.exams,
      u.activity.medications,
      u.adminNotes || '',
    ]);
    const csvContent =
      '\uFEFF' +
      [headers, ...rows]
        .map((row) => row.map(escapeCsvCell).join(','))
        .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bitacora-salud-usuarios-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify('Archivo CSV exportado.');
  };

  const handleToggleUserStatus = async (user: AdminUserRecord) => {
    const isPrimaryAdmin = user.email.toLowerCase() === PRIMARY_ADMIN_EMAIL;
    if (isPrimaryAdmin) return;
    const nextStatus = user.status === 'disabled' ? 'active' : 'disabled';
    const message =
      nextStatus === 'disabled'
        ? `¿Deshabilitar el acceso de ${user.displayName} (${user.email})?`
        : `¿Reactivar el acceso de ${user.displayName} (${user.email})?`;
    if (!window.confirm(message)) return;

    setDetailError(null);
    try {
      await updateUser(user.uid, { status: nextStatus });
      onNotify(
        nextStatus === 'disabled' ? 'Usuario deshabilitado.' : 'Usuario reactivado.'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo actualizar el estado.';
      setDetailError(msg);
      onNotify(msg);
    }
  };

  const handleSaveNote = async () => {
    if (!selectedUser) return;
    setDetailError(null);
    try {
      await updateUser(selectedUser.uid, { adminNotes: noteDraft });
      onNotify('Nota administrativa guardada.');
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : 'No se pudo guardar la nota.');
    }
  };

  const handleAddSpecialty = () => {
    const val = newSpecialty.trim();
    if (!val) return;
    if (val.length > 80) {
      setSettingsError('Cada especialidad debe tener máximo 80 caracteres.');
      return;
    }
    if (specialties.some((s) => s.toLowerCase() === val.toLowerCase())) {
      setNewSpecialty('');
      return;
    }
    if (specialties.length >= 40) {
      setSettingsError('Puedes mantener hasta 40 especialidades.');
      return;
    }
    setSettingsError(null);
    setSpecialties((prev) => [...prev, val]);
    setNewSpecialty('');
  };

  const handleRemoveSpecialty = (target: string) => {
    if (specialties.length <= 1) {
      setSettingsError('Debe quedar al menos una especialidad en el catálogo.');
      return;
    }
    setSettingsError(null);
    setSpecialties((prev) => prev.filter((s) => s !== target));
  };

  const handleSaveSettings = async () => {
    setSettingsError(null);
    const payload: PublicSystemSettings = {
      demoEnabled,
      announcementEnabled,
      announcementText: announcementText.trim(),
      specialties,
    };
    try {
      await saveSettings(payload);
      await onSettingsUpdated();
      onNotify('Configuración guardada y aplicada.');
    } catch (err) {
      setSettingsError(
        err instanceof Error ? err.message : 'No se pudo guardar la configuración.'
      );
    }
  };

  const totalClinicalRecords = overview
    ? overview.stats.totalConsultations +
      overview.stats.totalExams +
      overview.stats.totalMedications
    : 0;

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div className="admin-topbar-inner">
          <div className="brand" style={{ padding: 0 }}>
            <div className="brand-mark" aria-hidden="true">
              <HeartPulse size={18} />
            </div>
            <div className="brand-text">
              <span className="brand-name">Bitácora Salud</span>
              <span className="brand-sub">Intranet Administradora</span>
            </div>
          </div>

          <div className="header-actions">
            <button
              type="button"
              id="btn-admin-refresh"
              className="btn btn-secondary btn-sm"
              disabled={loading}
              onClick={() => void loadOverview()}
            >
              <RefreshCw size={14} className={loading ? 'spin' : undefined} />
              Actualizar
            </button>
            <button
              type="button"
              id="btn-admin-back"
              className="btn btn-primary btn-sm"
              onClick={onBack}
            >
              <ArrowLeft size={14} />
              Volver a mi cuenta
            </button>
          </div>
        </div>
      </header>

      <main className="admin-main">
        <div className="admin-container">
          <div className="page-header">
            <div>
              <div className="record-badges" style={{ marginBottom: 6 }}>
                <span className="badge badge-teal">
                  <Shield size={12} /> Acceso Administrador
                </span>
              </div>
              <h1>Mantenedor del sistema</h1>
              <p className="page-subtitle">
                Supervisa usuarios registrados, fechas de conexión, bitácora de accesos y
                parámetros generales ({PRIMARY_ADMIN_EMAIL}).
              </p>
            </div>
          </div>

          <div className="admin-tabs" role="tablist" aria-label="Secciones de administración">
            <button
              type="button"
              id="admin-tab-resumen"
              className={`chip ${tab === 'resumen' ? 'active' : ''}`}
              onClick={() => setTab('resumen')}
            >
              <Activity size={13} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 5 }} />
              Resumen
            </button>
            <button
              type="button"
              id="admin-tab-usuarios"
              className={`chip ${tab === 'usuarios' ? 'active' : ''}`}
              onClick={() => setTab('usuarios')}
            >
              <Users size={13} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 5 }} />
              Usuarios {overview ? `(${overview.stats.totalUsers})` : ''}
            </button>
            <button
              type="button"
              id="admin-tab-conexiones"
              className={`chip ${tab === 'conexiones' ? 'active' : ''}`}
              onClick={() => setTab('conexiones')}
            >
              <History size={13} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 5 }} />
              Conexiones
            </button>
            <button
              type="button"
              id="admin-tab-configuracion"
              className={`chip ${tab === 'configuracion' ? 'active' : ''}`}
              onClick={() => setTab('configuracion')}
            >
              <Settings size={13} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 5 }} />
              Configuración
            </button>
          </div>

          {error && (
            <div className="error-box" role="alert">
              {error}
            </div>
          )}

          {loading && !overview ? (
            <div className="loading-state" role="status">
              <div className="spinner" aria-hidden="true" />
              <span>Cargando panel de administración...</span>
            </div>
          ) : !overview ? null : tab === 'resumen' ? (
            <>
              <section className="kpi-grid" aria-label="Indicadores del sistema">
                <div className="kpi-card">
                  <span className="kpi-label">Usuarios registrados</span>
                  <strong className="kpi-value tabular">{overview.stats.totalUsers}</strong>
                  <span className="kpi-sub">
                    {overview.stats.activeUsers} activos
                    {overview.stats.disabledUsers > 0
                      ? ` · ${overview.stats.disabledUsers} deshabilitados`
                      : ''}
                  </span>
                </div>
                <div className="kpi-card">
                  <span className="kpi-label">Activos últimos 7 días</span>
                  <strong className="kpi-value tabular">{overview.stats.activeLast7d}</strong>
                  <span className="kpi-sub">
                    {overview.stats.activeLast30d} en últimos 30 días
                  </span>
                </div>
                <div className="kpi-card">
                  <span className="kpi-label">Familiares en seguimiento</span>
                  <strong className="kpi-value tabular">{overview.stats.totalPatients}</strong>
                  <span className="kpi-sub">
                    {overview.stats.totalLogins} ingresos registrados
                  </span>
                </div>
                <div className="kpi-card">
                  <span className="kpi-label">Registros clínicos</span>
                  <strong className="kpi-value tabular">{totalClinicalRecords}</strong>
                  <span className="kpi-sub">
                    {overview.stats.totalConsultations} consultas · {overview.stats.totalExams}{' '}
                    exámenes · {overview.stats.totalMedications} med.
                  </span>
                </div>
              </section>

              <div className="summary-grid">
                <section className="card" aria-label="Últimos usuarios conectados">
                  <div className="card-header">
                    <h2 className="card-title">
                      <Clock size={16} color="var(--accent)" />
                      Últimas conexiones
                    </h2>
                    <button
                      type="button"
                      className="btn-link-inline"
                      onClick={() => setTab('usuarios')}
                    >
                      Ver todos
                    </button>
                  </div>
                  <div className="row-list">
                    {overview.users.slice(0, 6).map((u) => (
                      <div key={u.uid} className="row-item">
                        <div className="row-main">
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <strong>{u.displayName}</strong>
                            {u.role === 'admin' && <span className="badge badge-teal">Admin</span>}
                            {u.status === 'disabled' && (
                              <span className="badge badge-red">Deshabilitado</span>
                            )}
                          </div>
                          <span>{u.email}</span>
                        </div>
                        <div className="row-side">
                          <span className="date-chip">{formatRelativeTime(u.lastSeenAt)}</span>
                          <span className="date-sub">{formatDateTime(u.lastSeenAt)}</span>
                          <button
                            type="button"
                            className="btn-link-inline"
                            style={{ fontSize: 12 }}
                            onClick={() => openUserDetail(u)}
                          >
                            Ver detalle
                          </button>
                        </div>
                      </div>
                    ))}
                    {overview.users.length === 0 && (
                      <p style={{ color: 'var(--ink-muted)', fontSize: 13.5 }}>
                        Aún no hay usuarios registrados.
                      </p>
                    )}
                  </div>
                </section>

                <section className="card" aria-label="Actividad reciente de accesos">
                  <div className="card-header">
                    <h2 className="card-title">
                      <History size={16} color="var(--accent)" />
                      Bitácora reciente
                    </h2>
                    <button
                      type="button"
                      className="btn-link-inline"
                      onClick={() => setTab('conexiones')}
                    >
                      Ver completa
                    </button>
                  </div>
                  <div className="row-list">
                    {overview.loginLogs.slice(0, 6).map((log) => (
                      <div key={log.id} className="row-item">
                        <div className="row-main">
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <span
                              className={`badge ${
                                log.eventType === 'admin_action' ? 'badge-amber' : 'badge-green'
                              }`}
                            >
                              {log.eventType === 'admin_action' ? 'Admin' : 'Ingreso'}
                            </span>
                            <strong>{log.displayName}</strong>
                          </div>
                          <span>{log.details}</span>
                          <span style={{ color: 'var(--ink-muted)' }}>{log.deviceSummary}</span>
                        </div>
                        <div className="row-side">
                          <span className="date-sub">{formatDateTime(log.createdAt)}</span>
                        </div>
                      </div>
                    ))}
                    {overview.loginLogs.length === 0 && (
                      <p style={{ color: 'var(--ink-muted)', fontSize: 13.5 }}>
                        Sin eventos registrados todavía.
                      </p>
                    )}
                  </div>
                </section>
              </div>
            </>
          ) : tab === 'usuarios' ? (
            <>
              <div className="toolbar">
                <div className="search-box">
                  <Search size={15} className="search-icon" aria-hidden="true" />
                  <input
                    type="search"
                    id="admin-search-users"
                    className="search-input"
                    placeholder="Buscar por nombre, correo o nota..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                  />
                </div>

                <div className="header-actions">
                  <div className="filter-chips" role="tablist" aria-label="Filtrar usuarios">
                    {(
                      [
                        ['todos', 'Todos'],
                        ['activos', 'Activos'],
                        ['deshabilitados', 'Deshabilitados'],
                        ['admins', 'Admins'],
                      ] as [UserFilter, string][]
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        className={`chip ${userFilter === key ? 'active' : ''}`}
                        onClick={() => setUserFilter(key)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    id="btn-admin-export-csv"
                    className="btn btn-secondary btn-sm"
                    onClick={handleExportCsv}
                  >
                    <Download size={14} />
                    Exportar CSV
                  </button>
                </div>
              </div>

              {filteredUsers.length === 0 ? (
                <section className="empty-state">
                  <div className="empty-icon" aria-hidden="true">
                    <Users size={22} />
                  </div>
                  <h3>No se encontraron usuarios</h3>
                  <p>Prueba ajustando los filtros o el texto de búsqueda.</p>
                </section>
              ) : (
                <>
                  <div className="admin-table-wrap card" style={{ padding: 0 }}>
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Usuario</th>
                          <th>Rol / Estado</th>
                          <th>Primer ingreso</th>
                          <th>Última conexión</th>
                          <th>Ingresos</th>
                          <th>Actividad</th>
                          <th style={{ textAlign: 'right' }}>Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredUsers.map((u) => {
                          const isPrimaryAdmin = u.email.toLowerCase() === PRIMARY_ADMIN_EMAIL;
                          return (
                            <tr key={u.uid}>
                              <td>
                                <div className="admin-user-cell">
                                  <div className="patient-avatar" aria-hidden="true">
                                    {getInitials(u.displayName)}
                                  </div>
                                  <div className="patient-meta">
                                    <strong>{u.displayName}</strong>
                                    <span>{u.email}</span>
                                  </div>
                                </div>
                              </td>
                              <td>
                                <div className="record-badges">
                                  <span className={`badge ${u.role === 'admin' ? 'badge-teal' : 'badge-neutral'}`}>
                                    {u.role === 'admin' ? 'Admin' : 'Usuario'}
                                  </span>
                                  <span className={`badge ${u.status === 'active' ? 'badge-green' : 'badge-red'}`}>
                                    {u.status === 'active' ? 'Activo' : 'Deshabilitado'}
                                  </span>
                                </div>
                              </td>
                              <td className="tabular">{formatDateTime(u.firstLoginAt)}</td>
                              <td>
                                <div style={{ fontWeight: 500 }}>{formatDateTime(u.lastSeenAt)}</div>
                                <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                                  {formatRelativeTime(u.lastSeenAt)}
                                </div>
                              </td>
                              <td className="tabular">{u.loginCount}</td>
                              <td style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                                {u.activity.patients} fam · {u.activity.consultations} cons ·{' '}
                                {u.activity.exams} ex · {u.activity.medications} med
                              </td>
                              <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm"
                                  onClick={() => openUserDetail(u)}
                                >
                                  Detalle
                                </button>
                                {!isPrimaryAdmin && (
                                  <button
                                    type="button"
                                    className={`btn btn-sm ${
                                      u.status === 'active' ? 'btn-danger-ghost' : 'btn-secondary'
                                    }`}
                                    disabled={saving}
                                    onClick={() => void handleToggleUserStatus(u)}
                                  >
                                    {u.status === 'active' ? 'Deshabilitar' : 'Reactivar'}
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="admin-mobile-cards">
                    {filteredUsers.map((u) => {
                      const isPrimaryAdmin = u.email.toLowerCase() === PRIMARY_ADMIN_EMAIL;
                      return (
                        <article key={u.uid} className="record-card">
                          <div className="record-top">
                            <div className="admin-user-cell">
                              <div className="patient-avatar" aria-hidden="true">
                                {getInitials(u.displayName)}
                              </div>
                              <div className="patient-meta">
                                <strong>{u.displayName}</strong>
                                <span>{u.email}</span>
                              </div>
                            </div>
                            <div className="record-badges">
                              <span className={`badge ${u.role === 'admin' ? 'badge-teal' : 'badge-neutral'}`}>
                                {u.role === 'admin' ? 'Admin' : 'Usuario'}
                              </span>
                              <span className={`badge ${u.status === 'active' ? 'badge-green' : 'badge-red'}`}>
                                {u.status === 'active' ? 'Activo' : 'Deshabilitado'}
                              </span>
                            </div>
                          </div>

                          <div className="patient-details-grid" style={{ gap: 8 }}>
                            <div className="detail-item">
                              <span className="detail-label">Primer ingreso</span>
                              <span className="detail-value tabular">{formatDateTime(u.firstLoginAt)}</span>
                            </div>
                            <div className="detail-item">
                              <span className="detail-label">Última conexión</span>
                              <span className="detail-value tabular">
                                {formatDateTime(u.lastSeenAt)} ({formatRelativeTime(u.lastSeenAt)})
                              </span>
                            </div>
                            <div className="detail-item">
                              <span className="detail-label">Uso</span>
                              <span className="detail-value tabular">
                                {u.loginCount} ingresos · {u.activity.patients} fam ·{' '}
                                {u.activity.consultations} cons · {u.activity.exams} ex ·{' '}
                                {u.activity.medications} med
                              </span>
                            </div>
                          </div>

                          <div className="record-footer">
                            <span />
                            <div className="record-actions">
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => openUserDetail(u)}
                              >
                                Detalle y notas
                              </button>
                              {!isPrimaryAdmin && (
                                <button
                                  type="button"
                                  className={`btn btn-sm ${
                                    u.status === 'active' ? 'btn-danger-ghost' : 'btn-secondary'
                                  }`}
                                  disabled={saving}
                                  onClick={() => void handleToggleUserStatus(u)}
                                >
                                  {u.status === 'active' ? 'Deshabilitar' : 'Reactivar'}
                                </button>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </>
              )}
            </>
          ) : tab === 'conexiones' ? (
            <>
              <div className="toolbar">
                <div className="search-box">
                  <Search size={15} className="search-icon" aria-hidden="true" />
                  <input
                    type="search"
                    id="admin-search-logs"
                    className="search-input"
                    placeholder="Buscar usuario, evento o dispositivo..."
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                  />
                </div>
                <div className="filter-chips" role="tablist" aria-label="Filtrar eventos">
                  {(
                    [
                      ['todos', 'Todos'],
                      ['login', 'Inicios de sesión'],
                      ['admin_action', 'Acciones admin'],
                    ] as [LogFilter, string][]
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      className={`chip ${logFilter === key ? 'active' : ''}`}
                      onClick={() => setLogFilter(key)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredLogs.length === 0 ? (
                <section className="empty-state">
                  <div className="empty-icon" aria-hidden="true">
                    <History size={22} />
                  </div>
                  <h3>Sin registros en la bitácora</h3>
                  <p>Los inicios de sesión y cambios administrativos aparecerán aquí.</p>
                </section>
              ) : (
                <div className="records-list">
                  {filteredLogs.map((log) => (
                    <article key={log.id} className="record-card card-compact">
                      <div className="record-top">
                        <div className="record-title-group">
                          <div className="record-badges">
                            <span
                              className={`badge ${
                                log.eventType === 'admin_action' ? 'badge-amber' : 'badge-green'
                              }`}
                            >
                              {log.eventType === 'admin_action'
                                ? 'Acción administrativa'
                                : 'Inicio de sesión'}
                            </span>
                            <span className="badge badge-neutral">{log.deviceSummary}</span>
                          </div>
                          <strong style={{ fontSize: 14.5 }}>{log.details}</strong>
                          <span className="record-sub">
                            {log.displayName} · {log.email}
                          </span>
                        </div>
                        <div className="record-date-block">
                          <div className="date-chip">{formatDateTime(log.createdAt)}</div>
                          <div className="date-sub">{formatRelativeTime(log.createdAt)}</div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </>
          ) : (
            <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div>
                <h2 className="card-title" style={{ marginBottom: 4 }}>
                  Parámetros generales del sistema
                </h2>
                <p style={{ fontSize: 13.5, color: 'var(--ink-secondary)' }}>
                  Los cambios se aplican inmediatamente a todos los visitantes y usuarios.
                </p>
              </div>

              {settingsError && (
                <div className="error-box" role="alert">
                  {settingsError}
                </div>
              )}

              <div className="toggle-row">
                <div>
                  <strong>Habilitar Modo Demostración</strong>
                  <p>
                    Permite a los visitantes explorar los datos ficticios de ejemplo antes de
                    iniciar sesión con su cuenta.
                  </p>
                </div>
                <input
                  type="checkbox"
                  id="cfg-demo-enabled"
                  checked={demoEnabled}
                  onChange={(e) => setDemoEnabled(e.target.checked)}
                />
              </div>

              <div className="toggle-row">
                <div>
                  <strong>Mostrar aviso global en la aplicación</strong>
                  <p>
                    Útil para comunicar mantenimientos programados, novedades o recordatorios a
                    todos los usuarios.
                  </p>
                </div>
                <input
                  type="checkbox"
                  id="cfg-announcement-enabled"
                  checked={announcementEnabled}
                  onChange={(e) => setAnnouncementEnabled(e.target.checked)}
                />
              </div>

              <div className="field">
                <label htmlFor="cfg-announcement-text">Texto del aviso global</label>
                <input
                  id="cfg-announcement-text"
                  maxLength={300}
                  placeholder="Ej. Mantenimiento programado este domingo de 22:00 a 22:30 hrs."
                  value={announcementText}
                  onChange={(e) => setAnnouncementText(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="cfg-new-specialty">
                  Catálogo de especialidades sugeridas ({specialties.length})
                </label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    id="cfg-new-specialty"
                    style={{ flex: 1 }}
                    maxLength={80}
                    placeholder="Agregar especialidad (ej. Fonoaudiología)"
                    value={newSpecialty}
                    onChange={(e) => setNewSpecialty(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddSpecialty();
                      }
                    }}
                  />
                  <button
                    type="button"
                    id="btn-add-specialty"
                    className="btn btn-secondary"
                    onClick={handleAddSpecialty}
                  >
                    <Plus size={15} />
                    Agregar
                  </button>
                </div>

                <div className="specialty-tags" style={{ marginTop: 8 }}>
                  {specialties.map((spec) => (
                    <span key={spec} className="specialty-tag">
                      {spec}
                      <button
                        type="button"
                        onClick={() => handleRemoveSpecialty(spec)}
                        aria-label={`Quitar ${spec}`}
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="record-footer">
                <span>
                  Última modificación: {formatDateTime(overview.settings.updatedAt)} por{' '}
                  {overview.settings.updatedBy}
                </span>
                <button
                  type="button"
                  id="btn-save-settings"
                  className="btn btn-primary"
                  disabled={saving}
                  onClick={() => void handleSaveSettings()}
                >
                  <Check size={15} />
                  {saving ? 'Guardando...' : 'Guardar configuración'}
                </button>
              </div>
            </section>
          )}
        </div>
      </main>

      {selectedUser && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-user-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedUser(null);
          }}
        >
          <div className="modal-panel wide">
            <div className="modal-header">
              <div>
                <h2 id="admin-user-modal-title">{selectedUser.displayName}</h2>
                <p style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginTop: 2 }}>
                  {selectedUser.email}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setSelectedUser(null)}
                aria-label="Cerrar detalle"
              >
                <X size={18} />
              </button>
            </div>

            <div className="modal-body">
              {detailError && (
                <div className="error-box" role="alert">
                  {detailError}
                </div>
              )}

              <div className="record-badges">
                <span className={`badge ${selectedUser.role === 'admin' ? 'badge-teal' : 'badge-neutral'}`}>
                  {selectedUser.role === 'admin' ? 'Administrador' : 'Usuario'}
                </span>
                <span className={`badge ${selectedUser.status === 'active' ? 'badge-green' : 'badge-red'}`}>
                  {selectedUser.status === 'active' ? 'Cuenta activa' : 'Cuenta deshabilitada'}
                </span>
                <span className="badge badge-neutral tabular">
                  {selectedUser.loginCount} ingreso{selectedUser.loginCount === 1 ? '' : 's'}
                </span>
              </div>

              <div className="patient-details-grid">
                <div className="detail-item">
                  <span className="detail-label">Primer ingreso</span>
                  <span className="detail-value tabular">
                    {formatDateTime(selectedUser.firstLoginAt)}
                  </span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Último inicio de sesión</span>
                  <span className="detail-value tabular">
                    {formatDateTime(selectedUser.lastLoginAt)}
                  </span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Última conexión</span>
                  <span className="detail-value tabular">
                    {formatDateTime(selectedUser.lastSeenAt)} (
                    {formatRelativeTime(selectedUser.lastSeenAt)})
                  </span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Uso de la plataforma</span>
                  <span className="detail-value tabular">
                    {selectedUser.activity.patients} fam · {selectedUser.activity.consultations}{' '}
                    cons · {selectedUser.activity.exams} ex · {selectedUser.activity.medications}{' '}
                    med
                  </span>
                </div>
              </div>

              <div className="field">
                <label htmlFor="admin-user-note">Nota administrativa interna</label>
                <textarea
                  id="admin-user-note"
                  maxLength={500}
                  placeholder="Anotaciones visibles solo en la intranet administradora (ej. cliente piloto, seguimiento comercial, observaciones)."
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                />
              </div>

              <div className="brief-section">
                <h3>Historial reciente de este usuario</h3>
                {selectedUserLogs.length === 0 ? (
                  <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                    Sin eventos registrados todavía para este usuario.
                  </p>
                ) : (
                  <ul className="brief-list">
                    {selectedUserLogs.map((log) => (
                      <li key={log.id}>
                        <strong>{formatDateTime(log.createdAt)}</strong> · {log.details} (
                        {log.deviceSummary})
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
              <div>
                {selectedUser.email.toLowerCase() !== PRIMARY_ADMIN_EMAIL && (
                  <button
                    type="button"
                    className={`btn btn-sm ${
                      selectedUser.status === 'active' ? 'btn-danger-ghost' : 'btn-secondary'
                    }`}
                    disabled={saving}
                    onClick={() => void handleToggleUserStatus(selectedUser)}
                  >
                    {selectedUser.status === 'active'
                      ? 'Deshabilitar acceso'
                      : 'Reactivar acceso'}
                  </button>
                )}
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setSelectedUser(null)}
                >
                  Cerrar
                </button>
                <button
                  type="button"
                  id="btn-admin-save-note"
                  className="btn btn-primary"
                  disabled={saving}
                  onClick={() => void handleSaveNote()}
                >
                  {saving ? 'Guardando...' : 'Guardar nota'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
