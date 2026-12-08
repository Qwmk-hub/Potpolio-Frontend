import { useEffect, useRef, useState } from "react";
import Showcase from "../components/Showcase/Showcase";
import Cards from "../components/Cards/Cards";
import { useAuth } from "../auth/AuthContext";
import { ContentStatus, useContent } from "./ContentContext";
import { errorMessage, recentPosts, sections, type Post, type Section } from "./types";
import PostEditor from "./PostEditor";
import MediaLibrary from "./MediaLibrary";
import PostList from "./PostList";
import Pagination from "./Pagination";
import { formatPostText } from "./formatPostText";
import DocumentAttachments, { isImage } from "./MediaAttachments";
import "./content.css";

const PROJECTS_PER_PAGE = 6;

export default function Portfolio() {
  const [route, setRoute] = useState(() => window.location.hash.slice(1) || "top");
  const [editor, setEditor] = useState<{ post?: Post; section: Section } | null>(null);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [projectPage, setProjectPage] = useState(1);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { posts, loading, error: loadError, remove } = useContent();
  const { session } = useAuth();
  const isAdmin = session?.user.role === "ADMIN";
  const projectPageCount = Math.max(1, Math.ceil(posts.filter(post => post.section === "projects").length / PROJECTS_PER_PAGE));
  const currentProjectPage = Math.min(projectPage, projectPageCount);
  useEffect(() => {
    if (!loading && !loadError) setProjectPage(page => Math.min(page, projectPageCount));
  }, [projectPageCount, loading, loadError]);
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
  const visiblePosts = section === "projects"
    ? listing.slice((currentProjectPage - 1) * PROJECTS_PER_PAGE, currentProjectPage * PROJECTS_PER_PAGE)
    : listing;
  const changeProjectPage = (page: number) => {
    setProjectPage(page);
    headingRef.current?.focus({ preventScroll: true });
    headingRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
  };
  const deletePost = async (post: Post) => {
    if (deleting || !window.confirm(`‘${post.title}’ 글을 삭제할까요? 첨부 파일은 파일 보관함에 남습니다.`)) return;
    setDeleting(true); setError("");
    try { await remove(post); window.location.hash = post.section; }
    catch (cause) { setError(errorMessage(cause)); } finally { setDeleting(false); }
  };
  return <>
    {isHome ? <><Showcase /><div className="container"><ContentStatus /></div><Cards />{isAdmin && <div className="container admin-home"><button className="button-primary" onClick={() => setEditor({ section: "projects" })}>글 작성</button><a className="button-link" href="#manage-media">파일 보관함</a></div>}</> :
      <section className="container portfolio-content">
        <a className="content-back" href="#top">← 홈으로</a>
        <ContentStatus />
        {error && <p className="content-error" role="alert">{error}</p>}
        {(section || route === "progress" || route === "recent") && <>
          <div className="content-heading content-heading--list"><h1 ref={headingRef} tabIndex={-1}>{title}</h1>
            {isAdmin && <button className="button-primary" onClick={() => setEditor({ section: section ?? "activities" })}>글 작성</button>}</div>
          {!loading && !loadError && !listing.length && <div className="content-empty"><h2>아직 등록된 글이 없습니다.</h2><p>{isAdmin ? "첫 번째 이야기를 작성해 보세요." : "새로운 소식을 준비하고 있습니다."}</p></div>}
          <PostList posts={visiblePosts} title={title} showSection={!section} isAdmin={isAdmin} deleting={deleting}
            onEdit={post => setEditor({ post, section: post.section })}
            onDelete={post => void deletePost(post)} />
          {section === "projects" && <Pagination page={currentProjectPage} pageCount={projectPageCount} onChange={changeProjectPage} />}
        </>}
        {selected && <article className="post-detail">
          <a className="content-back" href={`#${selected.section}`}>← {sections[selected.section]} 목록</a>
          <div className="post-meta"><span>{sections[selected.section]}</span>{selected.inProgress && <span className="progress-badge">진행중</span>}</div>
          <h1>{selected.title}</h1>{selected.subtitle && <p className="detail-subtitle">{selected.subtitle}</p>}<p className="post-period">{selected.period}</p>
          {isAdmin && <div className="content-actions"><button onClick={() => setEditor({ post: selected, section: selected.section })}>글 수정</button><button disabled={deleting} onClick={() => void deletePost(selected)}>{deleting ? "삭제 중…" : "글 삭제"}</button><a className="button-link" href="#manage-media">파일 보관함</a></div>}
          {selected.summary && <p className="detail-summary">{formatPostText(selected.summary)}</p>}<div className="post-body">{formatPostText(selected.body)}</div>
          {selected.images.some(isImage) && <div className="detail-images">{selected.images.filter(isImage).map(item => <figure key={item.id}><a href={item.url} target="_blank" rel="noreferrer"><img src={item.url} alt={item.name} loading="lazy" /></a></figure>)}</div>}
          <DocumentAttachments media={selected.images} />
          {selected.links.length > 0 && <div className="detail-links"><h2>관련 링크</h2>{selected.links.map((link,index) => <a key={index} href={link.url} target="_blank" rel="noreferrer">{link.label} ↗</a>)}</div>}
        </article>}
        {route.startsWith("post/") && !selected && !loading && !loadError && <div className="content-empty"><h1>글을 찾을 수 없습니다.</h1><p>삭제되었거나 주소가 변경된 글입니다.</p></div>}
        {route === "manage-media" && <><div className="content-heading"><h1>파일 보관함</h1></div>{isAdmin ? <MediaLibrary /> : <p>관리자 로그인 후 이용할 수 있습니다.</p>}</>}
        {route === "info" && <div className="post-detail"><h1>웹사이트 정보</h1><p>박성철의 연구, 개발 프로젝트와 활동을 기록하는 포트폴리오입니다.</p><p>모든 글은 로그인 없이 열람할 수 있습니다. 글 작성과 수정, 삭제는 관리자만 가능합니다.</p><a className="button-link" href="#contact">연락처 보기</a></div>}
        {!section && !["progress", "recent", "info", "manage-media"].includes(route) && !route.startsWith("post/") && <div className="content-empty"><h1>페이지를 찾을 수 없습니다.</h1></div>}
      </section>}
    {editor && <PostEditor post={editor.post} section={editor.section} onClose={() => setEditor(null)} onSaved={post => { setEditor(null); window.location.hash = `post/${post.id}`; }} />}
  </>;
}
