const mainImageBaseUrl =
  "https://iqtkrhsmvstoharexsmo.supabase.co/storage/v1/object/public/portpolio-images/main";

export const mainImages = [
  {
    file: "main_1.jpeg", alt: "ROUND UP 2026 행사 무대에서 촬영한 단체 기념사진",
    title: "도전으로 쌓아온 수상 실적", subtitle: "Awards & Achievements",
  },
  {
    file: "main_2.jpeg", alt: "벚꽃이 핀 ERICA 조형물 앞에서 촬영한 단체사진",
    title: "14명의 임원진을 이끄는 리더십", subtitle: "Team Leadership",
  },
  {
    file: "main_3.jpeg", alt: "행사에서 마이크를 들고 발표하는 모습",
    title: "지식을 나누고 함께 성장하다", subtitle: "Seminars & Tech Talks",
  },
  {
    file: "main_4.jpeg", alt: "행사장에서 대화하는 모습",
    title: "후배들의 성장을 이끄는 멘토링", subtitle: "Mentoring & Growth",
  },
  {
    file: "main_5.jpeg", alt: "HYAI 세미나 강의실에서 촬영한 단체 기념사진",
    title: "누적 1,043명의 학회원을 이끌다", subtitle: "Community Leadership",
  },
].map((image) => ({ ...image, src: `${mainImageBaseUrl}/${image.file}` }));
