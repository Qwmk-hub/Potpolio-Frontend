import CardList from "./CardList";
import { noticeItems } from "../../data/home";

export default function NoticeCard() {
  return (
    <article className="card card--bordered">
      <div className="card__head">
        <div className="card__head-titles">
          <span className="card__head-title">진행중</span>
          <span className="card__head-divider">|</span>
          <span className="card__head-sub">In Progress</span>
        </div>
        <a className="card__more" href="#notice" aria-label="더보기">
          +
        </a>
      </div>
      <CardList items={noticeItems} />
    </article>
  );
}
