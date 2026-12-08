import { useEffect, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { errorMessage, type Media } from "./types";
import { MediaPreview } from "./MediaAttachments";

export default function MediaLibrary({ selected = [], onSelect, onBusy, showLibrary = true }: {
  selected?: Media[]; onSelect?: (media: Media) => void; onBusy?: (busy: boolean) => void; showLibrary?: boolean;
}) {
  const { request } = useAuth();
  const [media, setMedia] = useState<Media[]>([]);
  const [loading, setLoading] = useState(showLibrary);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!showLibrary) { setLoading(false); return; }
    let active = true;
    setLoading(true);
    request<Media[]>("/api/admin/media").then(data => { if (active) setMedia(data); })
      .catch(cause => { if (active) setError(errorMessage(cause)); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [request, showLibrary]);
  const working = (value: boolean) => { setBusy(value); onBusy?.(value); };
  const upload = async (file?: File) => {
    if (!file || busy || (onSelect && selected.length >= 20)) return;
    if (!file.size || file.size > 5 * 1024 * 1024) { setError("첨부 파일은 비어 있지 않은 5MB 이하 파일을 선택해 주세요."); return; }
    working(true); setError("");
    try {
      const form = new FormData(); form.append("file", file);
      const result = await request<Media>("/api/admin/media", { method: "POST", body: form });
      if (showLibrary) setMedia(previous => [result, ...previous]);
      onSelect?.(result);
    } catch (cause) { setError(errorMessage(cause)); } finally { working(false); }
  };
  const remove = async (item: Media) => {
    if (busy || !window.confirm(`‘${item.name}’ 파일을 저장소에서 삭제할까요?`)) return;
    working(true); setError("");
    try { await request(`/api/admin/media/${item.id}`, { method: "DELETE" }); setMedia(previous => previous.filter(m => m.id !== item.id)); }
    catch (cause) { setError(errorMessage(cause)); } finally { working(false); }
  };
  return <div className="media-library">
    <label className="upload-label">사진 · PDF 업로드 <span>JPEG · PNG · WebP · PDF / 파일당 5MB 이하</span>
      <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf,.pdf" disabled={busy || loading || (!!onSelect && selected.length >= 20)} onChange={event => { void upload(event.target.files?.[0]); event.target.value = ""; }} />
    </label>
    <p className="editor-hint">첨부 파일은 글 저장 후 방문객에게 표시됩니다. 업로드한 파일은 공개 링크로 접근할 수 있으며, 첨부하지 않은 파일도 보관됩니다.</p>
    {error && <p className="content-error" role="alert">{error}</p>}
    {(busy || loading) && <p role="status">{busy ? "파일을 처리하고 있습니다…" : "파일을 불러오는 중입니다…"}</p>}
    {showLibrary && !loading && !media.length && <p className="editor-hint">등록한 파일이 없습니다.</p>}
    {showLibrary && <ul className="media-library__grid">{media.map(item => {
      const attached = selected.some(m => m.id === item.id);
      return <li key={item.id}>
        <MediaPreview media={item} />
        <span className="media-library__name" title={item.name}>{item.name}</span>
        <div className="content-actions">
          {onSelect && <button type="button" disabled={busy || attached || selected.length >= 20} onClick={() => onSelect(item)}>{attached ? "첨부됨" : "첨부"}</button>}
          <button type="button" disabled={busy || attached || item.usageCount > 0} onClick={() => void remove(item)}>{item.usageCount > 0 ? "사용 중" : "파일 삭제"}</button>
        </div>
      </li>;
    })}</ul>}
  </div>;
}
