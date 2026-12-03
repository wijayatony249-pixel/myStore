"use client";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  disabled?: boolean;
}

export function Pagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  disabled = false,
}: PaginationProps) {
  if (totalItems === 0) {
    return null;
  }

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  const pages: number[] = [];
  const maxVisible = 5;
  let startPage = Math.max(1, currentPage - Math.floor(maxVisible / 2));
  const endPage = Math.min(totalPages, startPage + maxVisible - 1);
  if (endPage - startPage + 1 < maxVisible) {
    startPage = Math.max(1, endPage - maxVisible + 1);
  }
  for (let p = startPage; p <= endPage; p++) {
    pages.push(p);
  }

  return (
    <div className="d-flex flex-column flex-sm-row align-items-center justify-content-between gap-2 pt-3 border-top">
      <div className="text-muted small">
        Menampilkan <span className="fw-semibold">{startItem}</span>–
        <span className="fw-semibold">{endItem}</span> dari{" "}
        <span className="fw-semibold">{totalItems}</span> data
      </div>

      {totalPages > 1 && (
        <nav aria-label="Navigasi halaman">
          <ul className="pagination pagination-sm mb-0">
            <li className={`page-item ${currentPage <= 1 ? "disabled" : ""}`}>
              <button
                type="button"
                className="page-link"
                onClick={() => onPageChange(currentPage - 1)}
                disabled={disabled || currentPage <= 1}
              >
                Sebelumnya
              </button>
            </li>
            {pages.map((p) => (
              <li
                key={p}
                className={`page-item ${p === currentPage ? "active" : ""}`}
              >
                <button
                  type="button"
                  className="page-link"
                  onClick={() => onPageChange(p)}
                  disabled={disabled}
                >
                  {p}
                </button>
              </li>
            ))}
            <li
              className={`page-item ${
                currentPage >= totalPages ? "disabled" : ""
              }`}
            >
              <button
                type="button"
                className="page-link"
                onClick={() => onPageChange(currentPage + 1)}
                disabled={disabled || currentPage >= totalPages}
              >
                Berikutnya
              </button>
            </li>
          </ul>
        </nav>
      )}
    </div>
  );
}
