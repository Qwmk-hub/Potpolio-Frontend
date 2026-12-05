import { useEffect, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { errorMessage, type Media } from "./types";

export default function MediaLibrary({ selected = [], onSelect, onBusy }: {
  selected?: Media[]; onSelect?: (media: Media) => void; onBusy?: (busy: boolean) => void;
}) {
  const { request } = useAuth();
  const [media, setMedia] = useState<Media[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    request<Media[]>("/api/admin/media").then(data => { if (active) setMedia(data); })
      .catch(cause => { if (active) setError(errorMessage(cause)); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [request]);
  const working = (value: boolean) => { setBusy(value); onBusy?.(value); };
  const upload = async (file?: File) => {
    if (!file || busy) return;
    if (file.size > 5 * 1024 * 1024) { setError("사진은 5MB 이하로 업로드해 주세요."); return; }
    working(true); setError("");
    try {
      const form = new FormData(); form.append("file", file);
      const result = await request<Media>("/api/admin/media", { method: "POST", body: form });
      setMedia(previous => [result, ...previous]); onSelect?.(result);
    } catch (cause) { setError(errorMessage(cause)); } finally { working(false); }
  };
  const remove = async (item: Media) => {
    if (busy || !window.confirm(`‘${item.name}’ 사진을 저장소에서 삭제할까요?`)) return;
    working(true); setError("");
    try { await request(`/api/admin/media/${item.id}`, { method: "DELETE" }); setMedia(previous => previous.filter(m => m.id !== item.id)); }
    catch (cause) { setError(errorMessage(cause)); } finally { working(false); }
  };
  return <div className="media-library">
    <label className="upload-label">사진 업로드 <span>JPEG · PNG · WebP / 5MB 이하</span>
      <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy || loading} onChange={event => { void upload(event.target.files?.[0]); event.target.value = ""; }} />
    </label>
    <p className="editor-hint">글에 첨부한 사진은 글 저장 후 공개됩니다. 첨부하지 않은 사진도 보관되며, 여기서 삭제할 수 있습니다.</p>
    {error && <p className="content-error" role="alert">{error}</p>}
    {(busy || loading) && <p role="status">{busy ? "사진을 처리하고 있습니다…" : "사진을 불러오는 중입니다…"}</p>}
    {!loading && !media.length && <p className="editor-hint">등록한 사진이 없습니다.</p>}
    <ul className="media-library__grid">{media.map(item => {
      const attached = selected.some(m => m.id === item.id);
      return <li key={item.id}>
        <img src={item.url} alt={item.name} loading="lazy" />
        <span className="media-library__name" title={item.name}>{item.name}</span>
        <div className="content-actions">
          {onSelect && <button type="button" disabled={busy || attached || selected.length >= 20} onClick={() => onSelect(item)}>{attached ? "첨부됨" : "첨부"}</button>}
          <button type="button" disabled={busy || attached || item.usageCount > 0} onClick={() => void remove(item)}>{item.usageCount > 0 ? "사용 중" : "사진 삭제"}</button>
        </div>
      </li>;
    })}</ul>
  </div>;
}
