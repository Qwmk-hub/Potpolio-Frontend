import { mediaItems } from "../../data/home";
import { useContent } from "../../content/ContentContext";

export default function MediaCard() {
  const { posts } = useContent();
  const socialLinks = posts.filter(p => p.section === "contact").flatMap(p => p.links)
    .filter(link => /github\.com|instagram\.com|linkedin\.com/.test(link.url)).slice(0,3)
    .map((link,index) => ({ label: link.label, href: link.url, color: ["var(--color-instagram)", "var(--color-github)", "var(--color-velog)"][index] }));
  return (
    <article className="card card--media">
      <div className="media__top">
        {mediaItems.map((item, index) => (
          <a
            className="media__item"
            href={item.href}
            key={item.title}
            data-divider={index > 0}
          >
            <span className="media__icon" aria-hidden="true" />
            <span className="media__texts">
              <span className="media__title">{item.title}</span>
              <span className="media__subtitle">{item.subtitle}</span>
            </span>
          </a>
        ))}
      </div>

      <div className="media__social">
        {socialLinks.map((link) => (
          <a
            className="media__social-btn"
            href={link.href}
            key={link.label}
            target="_blank"
            rel="noreferrer"
            style={{ background: link.color }}
          >
            {link.label}
          </a>
        ))}
      </div>
    </article>
  );
}
