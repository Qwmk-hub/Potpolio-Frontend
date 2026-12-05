import { footerLinks } from "../../data/home";
import "./TopBar.css";
import GoogleLogin from "../../auth/GoogleLogin";

export default function TopBar() {
  return (
    <div className="topbar" id="top">
      <div className="container topbar__inner">
        <ul className="topbar__links">
          {footerLinks.map((link) => (
            <li className="topbar__item" key={link.label}>
              <a className="topbar__link" href={link.href}>
                {link.label}
              </a>
            </li>
          ))}
        </ul>
        <GoogleLogin />
        <button type="button" className="topbar__lang">
          ENG
          <span className="topbar__lang-icon" aria-hidden="true">
            ⤢
          </span>
        </button>
      </div>
    </div>
  );
}
