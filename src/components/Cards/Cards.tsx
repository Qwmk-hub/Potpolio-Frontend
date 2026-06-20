import NoticeCard from "./NoticeCard";
import GoalCard from "./GoalCard";
import MediaCard from "./MediaCard";
import "./Cards.css";

export default function Cards() {
  return (
    <section className="cards">
      <div className="container cards__grid">
        <NoticeCard />
        <GoalCard />
        <MediaCard />
      </div>
    </section>
  );
}
