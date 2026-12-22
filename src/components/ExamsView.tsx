import { useMemo, useState } from 'react';
import {
  ExternalLink,
  FlaskConical,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { Exam, Patient } from '../types';
import {
  EXAM_CATEGORY_LABELS,
  EXAM_STATUS_LABELS,
  formatShortDate,
} from '../utils/format';

interface ExamsViewProps {
  isDemo: boolean;
  patients: Patient[];
  showPatientName: boolean;
  exams: Exam[];
  onAdd: () => void;
  onEdit: (item: Exam) => void;
  onDelete: (id: string) => void;
}

type ExamFilter = 'todos' | 'laboratorio' | 'imagen' | 'funcional' | 'atencion' | 'pendiente';

function getExamStatusBadge(status: Exam['status']): string {
  if (status === 'normal') return 'badge-green';
  if (status === 'atencion') return 'badge-amber';
  return 'badge-neutral';
}

export function ExamsView({
  isDemo,
  patients,
  showPatientName,
  exams,
  onAdd,
  onEdit,
  onDelete,
}: ExamsViewProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<ExamFilter>('todos');

  const patientMap = useMemo(() => new Map(patients.map((p) => [p.id, p])), [patients]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return exams
      .filter((e) => {
        if (filter === 'todos') return true;
        if (filter === 'atencion' || filter === 'pendiente') return e.status === filter;
        return e.category === filter;
      })
      .filter((e) => {
        if (!q) return true;
        const owner = patientMap.get(e.patientId)?.name || '';
        const haystack = [e.name, e.facility, e.resultSummary, e.doctorNotes, owner]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [exams, filter, patientMap, search]);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Exámenes y resultados</h1>
          <p className="page-subtitle">
            Resultados clave de laboratorio, imagenología y estudios funcionales siempre a mano.
          </p>
        </div>
        <button type="button" id="btn-add-exam" className="btn btn-primary" onClick={onAdd}>
          <Plus size={15} />
          Nuevo examen
        </button>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search size={15} className="search-icon" aria-hidden="true" />
          <input
            type="search"
            id="search-exams"
            className="search-input"
            placeholder="Buscar examen, laboratorio o hallazgo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="filter-chips" role="tablist" aria-label="Filtrar exámenes">
          {(
            [
              ['todos', 'Todos'],
              ['laboratorio', 'Laboratorio'],
              ['imagen', 'Imagen'],
              ['funcional', 'Funcional'],
              ['atencion', 'Atención'],
              ['pendiente', 'Pendientes'],
            ] as [ExamFilter, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`chip ${filter === key ? 'active' : ''}`}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <section className="empty-state">
          <div className="empty-icon" aria-hidden="true">
            <FlaskConical size={22} />
          </div>
          <h3>No hay exámenes para mostrar</h3>
          <p>
            {search || filter !== 'todos'
              ? 'No encontramos exámenes con ese criterio.'
              : 'Agrega exámenes de laboratorio, radiografías o estudios para tener sus conclusiones a mano.'}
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
                      <span className={`badge ${getExamStatusBadge(item.status)}`}>
                        {EXAM_STATUS_LABELS[item.status]}
                      </span>
                      <span className="badge badge-neutral">
                        {EXAM_CATEGORY_LABELS[item.category]}
                      </span>
                      {showPatientName && owner && (
                        <span className="badge badge-teal">{owner.name}</span>
                      )}
                    </div>
                    <h2 className="record-title">{item.name}</h2>
                    {item.facility && <p className="record-sub">{item.facility}</p>}
                  </div>

                  <div className="record-date-block">
                    <div className="date-chip">{formatShortDate(item.date)}</div>
                  </div>
                </div>

                {(item.resultSummary || item.doctorNotes) && (
                  <div className="record-note">
                    {item.resultSummary && (
                      <div>
                        <span className="record-note-label">Resumen del resultado</span>
                        <div>{item.resultSummary}</div>
                      </div>
                    )}
                    {item.doctorNotes && (
                      <div style={{ marginTop: item.resultSummary ? 6 : 0 }}>
                        <span className="record-note-label">Observación médica</span>
                        <div>{item.doctorNotes}</div>
                      </div>
                    )}
                  </div>
                )}

                <div className="record-footer">
                  <div>
                    {item.referenceLink ? (
                      <a
                        href={item.referenceLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-link-inline"
                        style={{ fontSize: 12.5 }}
                      >
                        <ExternalLink size={13} /> Abrir resultado externo
                      </a>
                    ) : isDemo ? (
                      'Registro ficticio de ejemplo'
                    ) : (
                      'Guardado en tu historial privado'
                    )}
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
                        onClick={() => onEdit(item)}
                      >
                        <Pencil size={13} /> Editar
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-ghost btn-sm"
                        onClick={() => onDelete(item.id)}
                        aria-label="Eliminar examen"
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
