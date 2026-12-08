export const sections = {
  about: "소개", awards: "수상경력", activities: "대외활동", leadership: "리더쉽활동",
  projects: "프로젝트", etc: "기타활동", contact: "Contact", video: "동영상", photos: "앨범",
} as const;
export type Section = keyof typeof sections;
export interface PostLink { label: string; url: string }
export interface Media { id: string; url: string; name: string; contentType: string; size: number; usageCount: number }
export interface PostInput {
  // The existing images/imageIds API fields hold both photos and PDF attachments.
  section: Section; title: string; subtitle: string; summary: string; body: string;
  period: string; sortDate: string; inProgress: boolean; links: PostLink[]; imageIds: string[]; version: number;
}
export interface Post extends Omit<PostInput, "imageIds"> {
  id: string; images: Media[]; createdAt: string; updatedAt: string;
}
export function recentPosts(posts: Post[]) {
  return posts.filter(p => !["about", "contact"].includes(p.section)).sort((a,b) => b.sortDate.localeCompare(a.sortDate) || b.createdAt.localeCompare(a.createdAt));
}
export function errorMessage(error: unknown) {
  return error instanceof Error && error.name !== "TypeError" ? error.message : "서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.";
}
