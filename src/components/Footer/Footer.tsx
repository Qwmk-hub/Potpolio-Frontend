import "./Footer.css";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div className="footer__brand">
          <strong className="footer__name">박성철 · Park Sung Cheol</strong>
          {/* <span className="footer__english">Search Intelligence Engineer</span> */}
        </div>
        <p className="footer__title">수학적 사고를 바탕으로 AI를 연구하고, 웹 서비스로 연결합니다.</p>
        <address className="footer__contact">
          <p><strong>Location</strong><span>경기도 안산시 · 한양대학교 ERICA</span></p>
          <p><strong>Contact</strong><a href="mailto:qwmk1025@hanyang.ac.kr">qwmk1025@hanyang.ac.kr</a></p>
        </address>
        <div className="footer__bottom">
          <small>Copyright © Park Sung Cheol. All rights reserved.</small>
          <small>Developed by Park Sung Cheol</small>
        </div>
      </div>
    </footer>
  );
}
