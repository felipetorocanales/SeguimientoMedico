import { useMemo, useState } from 'react';
import {
  CalendarClock,
  Check,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { Consultation, Patient } from '../types';
import {
  CONSULTATION_STATUS_LABELS,
  CONSULTATION_TYPE_LABELS,
  describeRelativeDays,
  formatShortDate,
} from '../utils/format';

interface ConsultationsViewProps {
  isDemo: boolean;
  patients: Patient[];
  showPatientName: boolean;
  consultations: Consultation[];
  onAdd: () => void;
  onEdit: (item: Consultation) => void;
  onMarkDone: (id: string) => void;
  onDelete: (id: string) => void;
}

type StatusFilter = 'todas' | 'programada' | 'realizada';

function getStatusBadgeClass(status: Consultation['status']): string {
  if (status === 'programada') return 'badge-blue';
  if (status === 'realizada') return 'badge-green';
  return 'badge-neutral';
}

function getTypeBadgeClass(type: Consultation['type']): string {
  if (type === 'urgencia') return 'badge-amber';
  if (type === 'especialista') return 'badge-teal';
  return 'badge-neutral';
}

export function ConsultationsView({
  isDemo,
  patients,
  showPatientName,
  consultations,
  onAdd,
  onEdit,
  onMarkDone,
  onDelete,
}: ConsultationsViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todas');

  const patientMap = useMemo(() => new Map(patients.map((p) => [p.id, p])), [patients]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return consultations
      .filter((c) => (statusFilter === 'todas' ? true : c.status === statusFilter))
      .filter((c) => {
        if (!q) return true;
        const owner = patientMap.get(c.patientId)?.name || '';
        const haystack = [
          c.specialty,
          c.doctorName,
          c.facility,
          c.reason,
          c.diagnosis,
          c.indications,
          owner,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      })
      .sort((a, b) => {
        if (statusFilter === 'programada') {
          return a.date.localeCompare(b.date);
        }
        const keyA = `${a.date} ${a.time || '00:00'}`;
        const keyB = `${b.date} ${b.time || '00:00'}`;
        return keyB.localeCompare(keyA);
      });
  }, [consultations, patientMap, search, statusFilter]);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Controles y consultas</h1>
          <p className="page-subtitle">
            Historial cronológico de atenciones, diagnósticos e indicaciones médicas.
          </p>
        </div>
        <button
          type="button"
          id="btn-add-consultation"
          className="btn btn-primary"
          onClick={onAdd}
        >
          <Plus size={15} />
          Nueva consulta
        </button>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search size={15} className="search-icon" aria-hidden="true" />
          <input
            type="search"
            id="search-consultations"
            className="search-input"
            placeholder="Buscar especialidad, médico o diagnóstico..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="filter-chips" role="tablist" aria-label="Filtrar consultas">
          <button
            type="button"
            className={`chip ${statusFilter === 'todas' ? 'active' : ''}`}
            onClick={() => setStatusFilter('todas')}
          >
            Todas
          </button>
          <button
            type="button"
            className={`chip ${statusFilter === 'programada' ? 'active' : ''}`}
            onClick={() => setStatusFilter('programada')}
          >
            Próximas
          </button>
          <button
            type="button"
            className={`chip ${statusFilter === 'realizada' ? 'active' : ''}`}
            onClick={() => setStatusFilter('realizada')}
          >
            Realizadas
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <section className="empty-state">
          <div className="empty-icon" aria-hidden="true">
            <CalendarClock size={22} />
          </div>
          <h3>No hay consultas para mostrar</h3>
          <p>
            {search || statusFilter !== 'todas'
              ? 'Prueba limpiando los filtros o la búsqueda.'
              : 'Registra una próxima hora médica o una atención pasada para armar el historial.'}
          </p>
        </section>
      ) : (
        <div className="records-list">
          {filtered.map((item) => {
            const owner = patientMap.get(item.patientId);
            return (
              <article key={item.id} className="record-card">
                <div className="record-top">
                  <div className="record-title-group">
                    <div className="record-badges">
                      <span className={`badge ${getStatusBadgeClass(item.status)}`}>
                        {CONSULTATION_STATUS_LABELS[item.status]}
                      </span>
                      <span className={`badge ${getTypeBadgeClass(item.type)}`}>
                        {CONSULTATION_TYPE_LABELS[item.type]}
                      </span>
                      {showPatientName && owner && (
                        <span className="badge badge-neutral">{owner.name}</span>
                      )}
                    </div>
                    <h2 className="record-title">{item.specialty}</h2>
                    <p className="record-sub">
                      {item.doctorName}
                      {item.facility ? ` · ${item.facility}` : ''}
                    </p>
                  </div>

                  <div className="record-date-block">
                    <div className="date-chip">{formatShortDate(item.date)}</div>
                    <div className="date-sub">
                      {item.time ? `${item.time} hrs · ` : ''}
                      {describeRelativeDays(item.date)}
                    </div>
                  </div>
                </div>

                <p style={{ fontSize: 14, color: 'var(--ink)' }}>
                  <strong style={{ fontWeight: 600 }}>Motivo:</strong> {item.reason}
                </p>

                {(item.diagnosis || item.indications) && (
                  <div className="record-note">
                    {item.diagnosis && (
                      <div>
                        <span className="record-note-label">Diagnóstico / conclusión</span>
                        <div>{item.diagnosis}</div>
                      </div>
                    )}
                    {item.indications && (
                      <div style={{ marginTop: item.diagnosis ? 6 : 0 }}>
                        <span className="record-note-label">Indicaciones y cuidados</span>
                        <div>{item.indications}</div>
                      </div>
                    )}
                  </div>
                )}

                <div className="record-footer">
                  <div>
                    {item.nextControlDate
                      ? `Próximo control sugerido: ${formatShortDate(item.nextControlDate)}`
                      : isDemo
                      ? 'Registro ficticio de ejemplo'
                      : 'Guardado en tu historial privado'}
                  </div>

                  {isDemo ? (
                    <span className="read-only-hint">
                      <Lock size={12} /> Solo lectura en modo demo
                    </span>
                  ) : (
                    <div className="record-actions">
                      {item.status === 'programada' && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => onMarkDone(item.id)}
                        >
                          <Check size={14} /> Marcar realizada
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => onEdit(item)}
                      >
                        <Pencil size={13} /> Editar
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-ghost btn-sm"
                        onClick={() => onDelete(item.id)}
                        aria-label="Eliminar consulta"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
