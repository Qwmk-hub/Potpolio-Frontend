export interface ListItem {
  /** 제목 텍스트 */
  title: string;
  /** YYYY.MM.DD 형식의 날짜 */
  date: string;
  /** 첨부 아이콘 등 부가 표시 여부 */
  hasAttachment?: boolean;
}

/** "진행중 / In Progress" 카드 항목 */
export const noticeItems: ListItem[] = [
  { title: "[공통] 연구실 안전교육 이수에 따른 성적 처리 안내", date: "2026.06.16" },
  { title: "2026년 안전관리 이행 계획서(서울캠퍼스)", date: "2026.05.18" },
  { title: "[서울] 2026 안전대전환 공모전 참여 안내", date: "2026.05.08" },
  { title: "[서울] 2026학년도 2차 연구활동종사자 교육", date: "2026.03.19" },
];

/** "목표" 카드 항목 */
export const goalItems: ListItem[] = [
  { title: "안전교육 이수했는데 성적확인이 안됩니다..", date: "2026.06.19", hasAttachment: true },
  { title: "성적보고싶어요 이수했습니다.", date: "2026.06.19", hasAttachment: true },
  {
    title: "소방교육 이수 후 퀴즈창이 열리지 않아서 이수가 불가능합니다. 처리 부탁드립니다.",
    date: "2026.06.19",
    hasAttachment: true,
  },
  { title: "소방교육 퀴즈 관련", date: "2026.06.19", hasAttachment: true },
];

export interface SocialLink {
  label: string;
  href: string;
  /** 버튼 배경색 */
  color: string;
}

export const socialLinks: SocialLink[] = [
  { label: "Instagram", href: "https://instagram.com", color: "var(--color-instagram)" },
  { label: "Github", href: "https://github.com", color: "var(--color-github)" },
  { label: "Velog", href: "https://velog.io", color: "var(--color-velog)" },
];

export interface MediaItem {
  title: string;
  subtitle: string;
  href: string;
}

export const mediaItems: MediaItem[] = [
  { title: "동영상", subtitle: "Video", href: "#video" },
  { title: "앨범", subtitle: "Photos", href: "#photos" },
];

export interface NavItem {
  label: string;
  href: string;
}

export const navItems: NavItem[] = [
  { label: "소개", href: "#about" },
  { label: "수상경력", href: "#awards" },
  { label: "대외활동", href: "#activities" },
  { label: "리더쉽활동", href: "#leadership" },
  { label: "프로젝트", href: "#projects" },
  { label: "기타활동", href: "#etc" },
  { label: "Contact", href: "#contact" },
];

export interface FooterLink {
  label: string;
  href: string;
}

export const footerLinks: FooterLink[] = [
  { label: "홈으로", href: "#top" },
  { label: "웹사이트정보", href: "#info" },
];

export type PanelIcon = "intro" | "award" | "activity" | "leadership";

export interface PanelItem {
  label: string;
  /** 영문 부제 */
  subtitle: string;
  href: string;
  icon: PanelIcon;
}

/** 우측 파란 패널에 노출되는 바로가기 버튼 (2 x 2) */
export const panelItems: PanelItem[] = [
  { label: "소개", subtitle: "Introduction", href: "#about", icon: "intro" },
  { label: "수상경력", subtitle: "Awards", href: "#awards", icon: "award" },
  { label: "대외활동", subtitle: "Activities", href: "#activities", icon: "activity" },
  { label: "리더쉽활동", subtitle: "Leadership", href: "#leadership", icon: "leadership" },
];
