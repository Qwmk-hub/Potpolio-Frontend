interface PaginationProps {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
}

export default function Pagination({ page, pageCount, onChange }: PaginationProps) {
  if (pageCount <= 1) return null;
  return <nav className="pagination" aria-label="프로젝트 페이지">
    <button type="button" disabled={page === 1} onClick={() => onChange(page - 1)} aria-label="이전 페이지">이전</button>
    {Array.from({ length: pageCount }, (_, index) => index + 1).map(number => (
      <button type="button" key={number} aria-label={`${number}페이지`} aria-current={number === page ? "page" : undefined}
        onClick={() => onChange(number)}>{number}</button>
    ))}
    <button type="button" disabled={page === pageCount} onClick={() => onChange(page + 1)} aria-label="다음 페이지">다음</button>
  </nav>;
}
