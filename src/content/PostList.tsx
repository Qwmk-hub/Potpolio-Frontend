import { sections, type Post } from "./types";
import { formatPostText } from "./formatPostText";
import DocumentAttachments, { isImage } from "./MediaAttachments";

interface PostListProps {
  posts: Post[];
  title: string;
  showSection?: boolean;
  isAdmin: boolean;
  deleting: boolean;
  onEdit: (post: Post) => void;
  onDelete: (post: Post) => void;
}

function subtitleLabel(post: Post) {
  if (["activities", "leadership", "projects"].includes(post.section)) return "역할·분야";
  return post.section === "about" ? "소개" : "개요";
}

function descriptionLabel(post: Post) {
  return ["activities", "leadership", "etc"].includes(post.section) ? "주요 활동" : "내용";
}

export default function PostList({ posts, title, showSection, isAdmin, deleting, onEdit, onDelete }: PostListProps) {
  return <ul className="portfolio-list" aria-label={`${title} 목록`}>
    {posts.map(post => {
      const subtitle = post.subtitle.trim();
      const labeledSubtitle = /^[^:：\n]{1,20}\s*[:：]/.test(subtitle);
      const description = post.section === "awards" ? post.summary || post.body : post.body || post.summary;
      const body = formatPostText(description).replace(/^(내용|주요 활동)[ \t]*[:：][ \t]*/, "");
      const thumbnail = post.images.find(isImage);
      return <li className="portfolio-list__item" key={post.id}>
        <div className="portfolio-list__header">
          <h2 className="portfolio-list__title">
            <a href={`#post/${post.id}`}>{post.title}</a>{" "}
            {post.period && <span className="portfolio-list__period">({post.period})</span>}
          </h2>
          {post.inProgress && <span className="progress-badge">진행중</span>}
          {isAdmin && <div className="portfolio-list__actions">
            <button type="button" aria-label={`${post.title} 수정`} onClick={() => onEdit(post)}>수정</button>
            <button type="button" aria-label={`${post.title} 삭제`} disabled={deleting} onClick={() => onDelete(post)}>삭제</button>
          </div>}
        </div>
        <ul className="portfolio-list__details">
          {showSection && <li><span className="portfolio-list__label">분류:</span> {sections[post.section]}</li>}
          {subtitle && <li>{labeledSubtitle ? subtitle : <><span className="portfolio-list__label">{subtitleLabel(post)}:</span> {subtitle}</>}</li>}
          {body && <li className="portfolio-list__body">
            <span className="portfolio-list__label">{descriptionLabel(post)}:</span>{" "}{body}
          </li>}
          {post.links.map((link, index) => <li key={`link-${index}`}>
            <span className="portfolio-list__label">{link.label || "관련 링크"}:</span>{" "}
            <a className="portfolio-list__external" href={link.url} target="_blank" rel="noreferrer">{link.url}</a>
          </li>)}
        </ul>
        {thumbnail && <a className="portfolio-list__image" href={`#post/${post.id}`} aria-label={`${post.title} 사진 및 상세 보기`}>
          <img src={thumbnail.url} alt={thumbnail.name} loading="lazy" />
        </a>}
        <DocumentAttachments media={post.images} />
      </li>;
    })}
  </ul>;
}
