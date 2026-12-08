import { useEffect, useRef, useState, type FormEvent } from "react";
import { useAuth } from "../auth/AuthContext";
import { useContent } from "./ContentContext";
import { errorMessage, sections, type Media, type Post, type PostInput, type Section } from "./types";
import MediaLibrary from "./MediaLibrary";
import { MediaPreview } from "./MediaAttachments";
import GoogleLogin from "../auth/GoogleLogin";

export default function PostEditor({ post, section, onClose, onSaved }: {
  post?: Post; section: Section; onClose: () => void; onSaved: (post: Post) => void;
}) {
  const { session } = useAuth();
  const { save } = useContent();
  const [input, setInput] = useState<PostInput>(() => post ? { ...post, imageIds: post.images.map(m => m.id) } : {
    section, title: "", subtitle: "", summary: "", body: "", period: "",
    sortDate: new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" }), inProgress: false, links: [], imageIds: [], version: 0,
  });
  const [images, setImages] = useState<Media[]>(post?.images ?? []);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [library, setLibrary] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const pending = useRef(false);
  const patch = (data: Partial<PostInput>) => { setInput(previous => ({ ...previous, ...data })); setDirty(true); };
  useEffect(() => {
    const element = dialog.current; element?.showModal();
    const overflow = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { element?.close(); document.body.style.overflow = overflow; };
  }, []);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (dirty || uploading || busy) { event.preventDefault(); event.returnValue = ""; } };
    window.addEventListener("beforeunload", warn); return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, uploading, busy]);
  const close = () => { if (!busy && !uploading && (!dirty || window.confirm("저장하지 않은 내용을 닫을까요?"))) onClose(); };
  const submit = async (event: FormEvent) => {
    event.preventDefault(); if (pending.current || uploading) return;
    pending.current = true; setBusy(true); setError("");
    try { const result = await save({ ...input, imageIds: images.map(m => m.id) }, post?.id); onSaved(result); }
    catch (cause) { setError(errorMessage(cause)); } finally { pending.current = false; setBusy(false); }
  };
  return <dialog className="post-editor" ref={dialog} aria-labelledby="editor-title" onCancel={event => { event.preventDefault(); close(); }}>
    <form onSubmit={submit}>
      <div className="editor-header"><h2 id="editor-title">{post ? "글 수정" : "글 작성"}</h2><button type="button" disabled={busy || uploading} onClick={close} aria-label="편집창 닫기">닫기 ×</button></div>
      <p className="editor-hint">저장하면 방문객에게 바로 공개됩니다. 별표(*) 항목은 필수입니다.</p>
      <fieldset disabled={busy}>
        <div className="editor-row"><label>분류 *<select value={input.section} onChange={e => patch({ section: e.target.value as Section })}>{Object.entries(sections).map(([key,label]) => <option key={key} value={key}>{label}</option>)}</select></label>
          <label>정렬 날짜 *<input type="date" required value={input.sortDate} onChange={e => patch({ sortDate: e.target.value })} /></label></div>
        <label>제목 *<input required maxLength={180} value={input.title} onChange={e => patch({ title: e.target.value })} /></label>
        <label>부제<input maxLength={220} value={input.subtitle} onChange={e => patch({ subtitle: e.target.value })} /></label>
        <label>기간<input maxLength={80} placeholder="예: 2026.01 – 2026.12" value={input.period} onChange={e => patch({ period: e.target.value })} /></label>
        <label className="editor-check"><input type="checkbox" checked={input.inProgress} onChange={e => patch({ inProgress: e.target.checked })} /> 메인 화면의 ‘진행중’에 표시</label>
        <label>요약<textarea rows={2} maxLength={600} value={input.summary} onChange={e => patch({ summary: e.target.value })} /></label>
        <label>본문 *<textarea required rows={10} maxLength={50000} value={input.body} onChange={e => patch({ body: e.target.value })} /></label>
        <div className="editor-subhead"><h3>관련 링크</h3><button type="button" disabled={input.links.length >= 10} onClick={() => patch({ links: [...input.links, { label: "", url: "" }] })}>링크 추가</button></div>
        {input.links.map((link,index) => <div className="editor-link" key={index}>
          <label>링크 이름 {index+1}<input required maxLength={80} value={link.label} onChange={e => patch({ links: input.links.map((l,i) => i === index ? { ...l, label: e.target.value } : l) })} /></label>
          <label>주소 {index+1}<input required maxLength={2000} placeholder="https://…" value={link.url} onChange={e => patch({ links: input.links.map((l,i) => i === index ? { ...l, url: e.target.value } : l) })} /></label>
          <button type="button" aria-label={`링크 ${index+1} 삭제`} onClick={() => patch({ links: input.links.filter((_,i) => i !== index) })}>삭제</button>
        </div>)}
        <div className="editor-subhead"><h3>첨부 파일 ({images.length}/20)</h3><button type="button" disabled={uploading} onClick={() => setLibrary(!library)}>{library ? "업로드 닫기" : "사진 · PDF 첨부"}</button></div>
        {images.length > 0 && <ul className="editor-images">{images.map(item => <li key={item.id}><MediaPreview media={item} /><span className="media-library__name" title={item.name}>{item.name}</span><button type="button" onClick={() => { setImages(previous => previous.filter(m => m.id !== item.id)); setDirty(true); }}>첨부 해제</button></li>)}</ul>}
      </fieldset>
      {library && <MediaLibrary showLibrary={false} selected={images} onBusy={setUploading} onSelect={item => { setImages(previous => previous.length < 20 && !previous.some(m => m.id === item.id) ? [...previous,item] : previous); setDirty(true); }} />}
      {error && <p className="content-error" role="alert">{error}</p>}
      {session?.user.role !== "ADMIN" && <p className="content-error" role="alert">관리자 로그인이 필요합니다. 작성한 내용은 유지되니 아래에서 다시 로그인해 주세요.</p>}
      {session?.user.role !== "ADMIN" && <GoogleLogin />}
      <div className="editor-footer"><button type="button" disabled={busy || uploading} onClick={close}>취소</button><button className="button-primary" type="submit" disabled={busy || uploading || session?.user.role !== "ADMIN"}>{busy ? "저장 중…" : "저장"}</button></div>
    </form>
  </dialog>;
}
