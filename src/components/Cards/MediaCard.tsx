import { mediaItems } from "../../data/home";
import { useContent } from "../../content/ContentContext";
import SocialIcon from "./SocialIcon";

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
            <span className="media__icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" focusable="false">
                {item.href === "#video" ? <>
                  <rect x="3" y="5" width="18" height="14" rx="3" />
                  <path d="m10 9 5 3-5 3Z" fill="currentColor" stroke="none" />
                </> : <>
                  <rect x="3" y="3" width="18" height="18" rx="3" />
                  <circle cx="8" cy="8" r="1.5" />
                  <path d="m3 17 5-5 4 4 4-6 5 7" />
                </>}
              </svg>
            </span>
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
            <SocialIcon url={link.href} />
            <span>{link.label}</span>
          </a>
        ))}
      </div>
    </article>
  );
}
