import logo from "../../assets/images/logo.jpeg";
import "./Header.css";

export default function Header() {
  return (
    <header className="header" id="top">
      <div className="container header__inner">
        <a className="header__logo" href="#top">
          <img className="header__logo-img" src={logo} alt="Sungcheol's Website 로고" />
          <span className="header__logo-text">Sungcheol&apos;s Website</span>
        </a>
      </div>
    </header>
  );
}
