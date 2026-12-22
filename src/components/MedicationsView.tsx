import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CircleSlash,
  Lock,
  Pencil,
  Pill,
  Plus,
  Trash2,
} from 'lucide-react';
import type { Medication, Patient } from '../types';
import { formatShortDate } from '../utils/format';

interface MedicationsViewProps {
  isDemo: boolean;
  patients: Patient[];
  showPatientName: boolean;
  medications: Medication[];
  onAdd: () => void;
  onEdit: (item: Medication) => void;
  onToggleActive: (id: string, nextActive: boolean) => void;
  onDelete: (id: string) => void;
}

type MedFilter = 'activos' | 'finalizados' | 'todos';

export function MedicationsView({
  isDemo,
  patients,
  showPatientName,
  medications,
  onAdd,
  onEdit,
  onToggleActive,
  onDelete,
}: MedicationsViewProps) {
  const [filter, setFilter] = useState<MedFilter>('activos');
  const patientMap = useMemo(() => new Map(patients.map((p) => [p.id, p])), [patients]);

  const filtered = useMemo(() => {
    return medications
      .filter((m) => {
        if (filter === 'activos') return m.active;
        if (filter === 'finalizados') return !m.active;
        return true;
      })
      .sort((a, b) => {
        if (a.active !== b.active) return a.active ? -1 : 1;
        return a.name.localeCompare(b.name, 'es');
      });
  }, [filter, medications]);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Medicación y tratamientos</h1>
          <p className="page-subtitle">
            Dosis, horarios e indicaciones claras de tratamientos activos y anteriores.
          </p>
        </div>
        <button
          type="button"
          id="btn-add-medication"
          className="btn btn-primary"
          onClick={onAdd}
        >
          <Plus size={15} />
          Nuevo medicamento
        </button>
      </div>

      <div className="filter-chips" role="tablist" aria-label="Filtrar medicamentos">
        <button
          type="button"
          className={`chip ${filter === 'activos' ? 'active' : ''}`}
          onClick={() => setFilter('activos')}
        >
          Activos
        </button>
        <button
          type="button"
          className={`chip ${filter === 'finalizados' ? 'active' : ''}`}
          onClick={() => setFilter('finalizados')}
        >
          Finalizados
        </button>
        <button
          type="button"
          className={`chip ${filter === 'todos' ? 'active' : ''}`}
          onClick={() => setFilter('todos')}
        >
          Todos
        </button>
      </div>

      {filtered.length === 0 ? (
        <section className="empty-state">
          <div className="empty-icon" aria-hidden="true">
            <Pill size={22} />
          </div>
          <h3>No hay medicamentos en esta vista</h3>
          <p>
            {filter === 'todos'
              ? 'Agrega tratamientos actuales o pasados para tener las dosis y horarios siempre claros.'
              : 'No se registran medicamentos con el filtro seleccionado.'}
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
                      <span className={`badge ${item.active ? 'badge-green' : 'badge-neutral'}`}>
                        {item.active ? 'Activo' : 'Finalizado'}
                      </span>
                      {showPatientName && owner && (
                        <span className="badge badge-teal">{owner.name}</span>
                      )}
                    </div>
                    <h2 className="record-title">{item.name}</h2>
                    <p className="record-sub">
                      {item.dosage} · {item.frequency}
                    </p>
                  </div>

                  {item.schedule && (
                    <div className="record-date-block">
                      <div className="date-chip">{item.schedule}</div>
                      <div className="date-sub">Horario sugerido</div>
                    </div>
                  )}
                </div>

                {(item.purpose || item.notes) && (
                  <div className="record-note">
                    {item.purpose && (
                      <div>
                        <span className="record-note-label">Indicado para</span>
                        <div>{item.purpose}</div>
                      </div>
                    )}
                    {item.notes && (
                      <div style={{ marginTop: item.purpose ? 6 : 0 }}>
                        <span className="record-note-label">Notas de administración</span>
                        <div>{item.notes}</div>
                      </div>
                    )}
                  </div>
                )}

                <div className="record-footer">
                  <div>
                    {[
                      item.prescribedBy ? `Indicado por ${item.prescribedBy}` : null,
                      item.startDate ? `Inicio: ${formatShortDate(item.startDate)}` : null,
                      item.endDate ? `Término: ${formatShortDate(item.endDate)}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ') || (isDemo ? 'Registro ficticio de ejemplo' : 'Tratamiento registrado')}
                  </div>

                  {isDemo ? (
                    <span className="read-only-hint">
                      <Lock size={12} /> Solo lectura en modo demo
                    </span>
                  ) : (
                    <div className="record-actions">
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => onToggleActive(item.id, !item.active)}
                      >
                        {item.active ? (
                          <>
                            <CircleSlash size={13} /> Finalizar
                          </>
                        ) : (
                          <>
                            <CheckCircle2 size={13} /> Reactivar
                          </>
                        )}
                      </button>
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
                        aria-label="Eliminar medicamento"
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
