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
