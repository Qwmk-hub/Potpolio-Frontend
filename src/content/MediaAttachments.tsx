import type { Media } from "./types";

export const isPdf = (media: Media) => media.contentType === "application/pdf";
export const isImage = (media: Media) => media.contentType.startsWith("image/");

export function MediaPreview({ media }: { media: Media }) {
  return isPdf(media)
    ? <a className="media-pdf-preview" href={media.url} target="_blank" rel="noopener noreferrer" aria-label={`${media.name} PDF 열기`}><span>PDF</span><small>문서 열기 ↗</small></a>
    : <img src={media.url} alt={media.name} loading="lazy" />;
}

export default function DocumentAttachments({ media, detailHref }: { media: Media[]; detailHref?: string }) {
  const documents = media.filter(isPdf);
  if (!documents.length) return null;
  const visibleDocuments = detailHref ? documents.slice(0, 5) : documents;
  return <section className="document-attachments" aria-label="첨부 PDF">
    <h3>첨부 PDF</h3>
    <ul>{visibleDocuments.map(item => <li key={item.id}>
      <span className="document-attachments__badge" aria-hidden="true">PDF</span>
      <span className="document-attachments__name">{item.name}<small>{(item.size / 1024 / 1024).toFixed(2)} MB</small></span>
      <span className="document-attachments__actions">
        <a href={item.url} target="_blank" rel="noopener noreferrer" aria-label={`${item.name} 열기`}>열기 ↗</a>
        <a href={`${item.url}${item.url.includes("?") ? "&" : "?"}download=${encodeURIComponent(item.name)}`} aria-label={`${item.name} 다운로드`}>다운로드</a>
      </span>
    </li>)}</ul>
    {detailHref && documents.length > visibleDocuments.length && <a className="document-attachments__more" href={detailHref}>
      첨부 파일 전체 보기 ({documents.length}개) →
    </a>}
  </section>;
}
