import { Eye, Plus, ShieldCheck } from 'lucide-react';

interface EmptyAccountStateProps {
  onAddPatient: () => void;
  onViewDemo: () => void;
}

export function EmptyAccountState({ onAddPatient, onViewDemo }: EmptyAccountStateProps) {
  return (
    <section className="empty-state" style={{ marginTop: 12 }}>
      <div className="empty-icon" aria-hidden="true">
        <ShieldCheck size={24} />
      </div>
      <h2>Tu cuenta privada comienza desde cero</h2>
      <p>
        Aquí no hay datos predefinidos ni mezclados con la demostración. Agrega el perfil de tu
        hijo o familiar para comenzar a registrar sus controles, exámenes y medicación.
      </p>
      <div className="empty-actions">
        <button
          type="button"
          id="btn-empty-add-patient"
          className="btn btn-primary"
          onClick={onAddPatient}
        >
          <Plus size={16} />
          Agregar primer familiar
        </button>
        <button
          type="button"
          id="btn-empty-view-demo"
          className="btn btn-secondary"
          onClick={onViewDemo}
        >
          <Eye size={15} />
          Explorar ejemplo (Demo)
        </button>
      </div>
    </section>
  );
}
