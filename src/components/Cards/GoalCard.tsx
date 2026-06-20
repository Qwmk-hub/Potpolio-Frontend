import CardList from "./CardList";
import { goalItems } from "../../data/home";

export default function GoalCard() {
  return (
    <article className="card card--bordered">
      <div className="card__head">
        <div className="card__head-titles">
          <span className="card__head-title">목표</span>
        </div>
        <a className="card__more" href="#goal" aria-label="더보기">
          +
        </a>
      </div>
      <CardList items={goalItems} />
    </article>
  );
}
