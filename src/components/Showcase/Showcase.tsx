import { panelItems } from "../../data/home";
import PanelIcon from "./PanelIcon";
import MainCarousel from "./MainCarousel";
import "./Showcase.css";

export default function Showcase() {
  return (
    <section className="showcase">
      <div className="container showcase__grid">
        <MainCarousel />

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
