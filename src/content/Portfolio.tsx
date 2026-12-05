import { useEffect, useState } from "react";
import Showcase from "../components/Showcase/Showcase";
import Cards from "../components/Cards/Cards";
import { useAuth } from "../auth/AuthContext";
import { ContentStatus, useContent } from "./ContentContext";
import { errorMessage, recentPosts, sections, type Post, type Section } from "./types";
import PostEditor from "./PostEditor";
import MediaLibrary from "./MediaLibrary";
import "./content.css";

export default function Portfolio() {
  const [route, setRoute] = useState(() => window.location.hash.slice(1) || "top");
  const [editor, setEditor] = useState<{ post?: Post; section: Section } | null>(null);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const { posts, loading, error: loadError, remove } = useContent();
  const { session } = useAuth();
  const isAdmin = session?.user.role === "ADMIN";
  useEffect(() => {
    const change = () => { setRoute(window.location.hash.slice(1) || "top"); setError(""); window.scrollTo({ top: 0, behavior: "instant" }); };
    window.addEventListener("hashchange", change); return () => window.removeEventListener("hashchange", change);
  }, []);
  const section = route in sections ? route as Section : undefined;
  const selected = route.startsWith("post/") ? posts.find(p => p.id === route.slice(5)) : undefined;
  const isHome = route === "top";
  const listing = section ? posts.filter(p => p.section === section).sort((a,b) => b.sortDate.localeCompare(a.sortDate))
    : route === "progress" ? recentPosts(posts).filter(p => p.inProgress)
    : route === "recent" ? recentPosts(posts) : [];
  const title = section ? sections[section] : route === "progress" ? "진행중" : "최근활동";
  const deletePost = async (post: Post) => {
    if (deleting || !window.confirm(`‘${post.title}’ 글을 삭제할까요? 첨부 사진은 사진 보관함에 남습니다.`)) return;
    setDeleting(true); setError("");
    try { await remove(post); window.location.hash = post.section; }
    catch (cause) { setError(errorMessage(cause)); } finally { setDeleting(false); }
  };
  return <>
    {isHome ? <><Showcase /><div className="container"><ContentStatus /></div><Cards />{isAdmin && <div className="container admin-home"><button className="button-primary" onClick={() => setEditor({ section: "projects" })}>글 작성</button><a className="button-link" href="#manage-media">사진 보관함</a></div>}</> :
      <section className="container portfolio-content">
        <a className="content-back" href="#top">← 홈으로</a>
        <ContentStatus />
        {error && <p className="content-error" role="alert">{error}</p>}
        {(section || route === "progress" || route === "recent") && <>
          <div className="content-heading"><div><p className="content-eyebrow">SUNG CHEOL’S PORTFOLIO</p><h1>{title}</h1></div>
            {isAdmin && <button className="button-primary" onClick={() => setEditor({ section: section ?? "activities" })}>글 작성</button>}</div>
          {!loading && !loadError && !listing.length && <div className="content-empty"><h2>아직 등록된 글이 없습니다.</h2><p>{isAdmin ? "첫 번째 이야기를 작성해 보세요." : "새로운 소식을 준비하고 있습니다."}</p></div>}
          <div className="post-grid">{listing.map(post => <article className="post-card" key={post.id}>
            <a href={`#post/${post.id}`}>
              {post.images[0] && <img className="post-card__image" src={post.images[0].url} alt={post.images[0].name} loading="lazy" />}
              <div className="post-card__body"><div className="post-meta"><span>{sections[post.section]}</span>{post.inProgress && <span className="progress-badge">진행중</span>}</div><h2>{post.title}</h2>{post.subtitle && <p className="post-subtitle">{post.subtitle}</p>}<p className="post-summary">{post.summary}</p><p className="post-period">{post.period || post.sortDate.replace(/-/g, ".")}</p><span className="post-read">자세히 보기 ↗</span></div>
            </a>
            {isAdmin && <div className="post-card__actions"><button onClick={() => setEditor({ post, section: post.section })}>수정</button><button disabled={deleting} onClick={() => void deletePost(post)}>삭제</button></div>}
          </article>)}</div>
        </>}
        {selected && <article className="post-detail">
          <a className="content-back" href={`#${selected.section}`}>← {sections[selected.section]} 목록</a>
          <div className="post-meta"><span>{sections[selected.section]}</span>{selected.inProgress && <span className="progress-badge">진행중</span>}</div>
          <h1>{selected.title}</h1>{selected.subtitle && <p className="detail-subtitle">{selected.subtitle}</p>}<p className="post-period">{selected.period}</p>
          {isAdmin && <div className="content-actions"><button onClick={() => setEditor({ post: selected, section: selected.section })}>글 수정</button><button disabled={deleting} onClick={() => void deletePost(selected)}>{deleting ? "삭제 중…" : "글 삭제"}</button><a className="button-link" href="#manage-media">사진 보관함</a></div>}
          {selected.summary && <p className="detail-summary">{selected.summary}</p>}<div className="post-body">{selected.body}</div>
          {selected.images.length > 0 && <div className="detail-images">{selected.images.map(item => <figure key={item.id}><a href={item.url} target="_blank" rel="noreferrer"><img src={item.url} alt={item.name} loading="lazy" /></a></figure>)}</div>}
          {selected.links.length > 0 && <div className="detail-links"><h2>관련 링크</h2>{selected.links.map((link,index) => <a key={index} href={link.url} target="_blank" rel="noreferrer">{link.label} ↗</a>)}</div>}
        </article>}
        {route.startsWith("post/") && !selected && !loading && !loadError && <div className="content-empty"><h1>글을 찾을 수 없습니다.</h1><p>삭제되었거나 주소가 변경된 글입니다.</p></div>}
        {route === "manage-media" && <><div className="content-heading"><h1>사진 보관함</h1></div>{isAdmin ? <MediaLibrary /> : <p>관리자 로그인 후 이용할 수 있습니다.</p>}</>}
        {route === "info" && <div className="post-detail"><h1>웹사이트 정보</h1><p>박성철의 연구, 개발 프로젝트와 활동을 기록하는 포트폴리오입니다.</p><p>모든 글은 로그인 없이 열람할 수 있습니다. 글 작성과 수정, 삭제는 관리자만 가능합니다.</p><a className="button-link" href="#contact">연락처 보기</a></div>}
        {!section && !["progress", "recent", "info", "manage-media"].includes(route) && !route.startsWith("post/") && <div className="content-empty"><h1>페이지를 찾을 수 없습니다.</h1></div>}
      </section>}
    {editor && <PostEditor post={editor.post} section={editor.section} onClose={() => setEditor(null)} onSaved={post => { setEditor(null); window.location.hash = `post/${post.id}`; }} />}
  </>;
}
