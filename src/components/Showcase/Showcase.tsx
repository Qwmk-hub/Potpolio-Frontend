import { panelItems } from "../../data/home";
import PanelIcon from "./PanelIcon";
import "./Showcase.css";

export default function Showcase() {
  return (
    <section className="showcase">
      <div className="container showcase__grid">
        <div
          className="showcase__hero"
          role="img"
          aria-label="대표 배너 이미지"
        >
          <span className="showcase__hero-hint">790 × 400</span>
        </div>

        <nav className="showcase__panel" aria-label="섹션 바로가기">
          {panelItems.map((item) => (
            <a className="showcase__panel-link" href={item.href} key={item.label}>
              <span className="showcase__panel-icon">
                <PanelIcon name={item.icon} />
              </span>
              <span className="showcase__panel-title">{item.label}</span>
              <span className="showcase__panel-subtitle">{item.subtitle}</span>
            </a>
          ))}
        </nav>
      </div>
    </section>
  );
}
