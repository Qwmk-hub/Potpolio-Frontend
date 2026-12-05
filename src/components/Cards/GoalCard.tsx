import CardList from "./CardList";
import { useContent } from "../../content/ContentContext";
import { recentPosts } from "../../content/types";

export default function GoalCard() {
  const { posts } = useContent();
  const items = recentPosts(posts).slice(0,4);
  return (
    <article className="card card--bordered">
      <div className="card__head">
        <div className="card__head-titles">
          <span className="card__head-title">최근활동</span>
        </div>
        <a className="card__more" href="#recent" aria-label="최근활동 더보기">
          +
        </a>
      </div>
      <CardList items={items} />
    </article>
  );
}
