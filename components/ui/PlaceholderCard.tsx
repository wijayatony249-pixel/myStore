interface PlaceholderCardProps {
  title: string;
  description: string;
  phaseLabel: string;
  icon: string;
}

export function PlaceholderCard({
  title,
  description,
  phaseLabel,
  icon,
}: PlaceholderCardProps) {
  return (
    <div className="card">
      <div className="card-body text-center py-5">
        <div
          className="rounded-circle bg-primary bg-opacity-10 text-primary d-inline-flex align-items-center justify-content-center mb-3"
          style={{ width: 64, height: 64 }}
        >
          <i className={`${icon} fs-2`} />
        </div>
        <h2 className="h5 fw-bold mb-2">{title}</h2>
        <p className="text-muted mb-3 mx-auto" style={{ maxWidth: 480 }}>
          {description}
        </p>
        <span className="badge bg-secondary-subtle text-secondary px-3 py-2">
          {phaseLabel}
        </span>
      </div>
    </div>
  );
}
