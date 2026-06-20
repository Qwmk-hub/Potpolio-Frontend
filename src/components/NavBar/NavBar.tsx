import { navItems } from "../../data/home";
import "./NavBar.css";

export default function NavBar() {
  return (
    <nav className="navbar">
      <div className="container navbar__inner">
        {navItems.map((item) => (
          <a className="navbar__link" href={item.href} key={item.label}>
            {item.label}
          </a>
        ))}
      </div>
    </nav>
  );
}
