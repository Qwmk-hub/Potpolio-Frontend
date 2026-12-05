import CardList from "./CardList";
import { useContent } from "../../content/ContentContext";
import { recentPosts } from "../../content/types";

export default function NoticeCard() {
  const { posts } = useContent();
  const items = recentPosts(posts).filter(p => p.inProgress).slice(0,4);
  return (
    <article className="card card--bordered">
      <div className="card__head">
        <div className="card__head-titles">
          <span className="card__head-title">진행중</span>
          <span className="card__head-divider">|</span>
          <span className="card__head-sub">In Progress</span>
        </div>
        <a className="card__more" href="#progress" aria-label="진행중 더보기">
          +
        </a>
      </div>
      <CardList items={items} />
    </article>
  );
}
