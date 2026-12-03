export default function DashboardLoading() {
  return (
    <div className="card">
      <div className="card-body py-5 text-center">
        <div className="spinner-border text-primary mb-2" role="status">
          <span className="visually-hidden">Memuat...</span>
        </div>
        <div className="text-muted small">Memuat data...</div>
      </div>
    </div>
  );
}
