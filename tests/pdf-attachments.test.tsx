import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import DocumentAttachments, { MediaPreview } from "../src/content/MediaAttachments";
import PostList from "../src/content/PostList";
import MediaLibrary from "../src/content/MediaLibrary";
import Portfolio from "../src/content/Portfolio";
import type { Media, Post } from "../src/content/types";

const state = vi.hoisted(() => ({ request: vi.fn(), posts: [] as Post[], loading: false, error: "" }));
vi.mock("../src/auth/AuthContext", () => ({ useAuth: () => ({ request: state.request, session: null }) }));
vi.mock("../src/content/ContentContext", () => ({ useContent: () => state, ContentStatus: () => null }));
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const pdf: Media = { id: "pdf", name: "수상 증명서.pdf", url: "https://example.supabase.co/storage/v1/object/public/files/a.pdf", contentType: "application/pdf", size: 1024, usageCount: 0 };
const photo: Media = { ...pdf, id: "photo", name: "사진.png", url: "https://example.com/photo.png", contentType: "image/png" };
const post: Post = { id: "award", section: "awards", title: "수상경력", subtitle: "", summary: "", body: "본문", period: "", sortDate: "2026-12-08", inProgress: false, links: [], images: [pdf, photo], version: 0, createdAt: "", updatedAt: "" };
let host: HTMLDivElement, root: Root;
beforeEach(() => {
  state.request.mockReset(); state.posts = [post];
  host = document.createElement("div"); document.body.append(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });

it("shows PDF open/download links with an encoded download filename, without image tags", () => {
  host.innerHTML = renderToStaticMarkup(<DocumentAttachments media={[pdf]} />);
  expect(host.querySelector("img")).toBeNull();
  expect(host.querySelector('a[aria-label$="열기"]')?.getAttribute("target")).toBe("_blank");
  const download = host.querySelector<HTMLAnchorElement>('a[aria-label$="다운로드"]')!;
  expect(new URL(download.href).searchParams.get("download")).toBe(pdf.name);
  expect(host.textContent).toContain(pdf.name);
  host.innerHTML = renderToStaticMarkup(<MediaPreview media={pdf} />);
  expect(host.querySelector("img")).toBeNull(); expect(host.textContent).toContain("PDF");
});

it("keeps the image thumbnail and limits list PDFs to five with a link to all attachments", () => {
  for (const count of [0, 5, 6, 9]) {
    const documents = Array.from({ length: count }, (_, index) => ({ ...pdf, id: `pdf-${index}`, name: `파일 ${index + 1}.pdf` }));
    host.innerHTML = renderToStaticMarkup(<PostList posts={[{ ...post, images: [...documents, photo] }]} title="수상경력" isAdmin={false} deleting={false} onEdit={() => {}} onDelete={() => {}} />);
    expect(host.querySelector("img")?.getAttribute("src")).toBe(photo.url);
    expect(host.querySelectorAll("img")).toHaveLength(1);
    expect(host.querySelectorAll(".document-attachments li")).toHaveLength(Math.min(count, 5));
    const more = host.querySelector(".document-attachments__more");
    if (count > 5) {
      expect(more?.getAttribute("href")).toBe("#post/award");
      expect(more?.textContent).toContain(`${count}개`);
      expect(host.querySelector(".document-attachments")?.textContent).not.toContain("파일 6.pdf");
    } else expect(more).toBeNull();
  }
});

it("renders mixed photo/PDF attachments on the public detail page", async () => {
  const documents = Array.from({ length: 9 }, (_, index) => ({ ...pdf, id: `pdf-${index}`, name: `파일 ${index + 1}.pdf` }));
  state.posts = [{ ...post, images: [...documents, photo] }];
  history.replaceState(null, "", "#post/award");
  await act(async () => root.render(<Portfolio />));
  expect(host.querySelector(".detail-images img")?.getAttribute("src")).toBe(photo.url);
  expect(host.querySelectorAll(".document-attachments li")).toHaveLength(9);
  expect(host.querySelectorAll('.document-attachments a[aria-label$="열기"]')).toHaveLength(9);
  expect(host.querySelectorAll('.document-attachments a[aria-label$="다운로드"]')).toHaveLength(9);
  expect(host.querySelector(".document-attachments")?.textContent).toContain("파일 9.pdf");
  expect(host.querySelector(".document-attachments__more")).toBeNull();
  expect(host.querySelector(".post-body")?.textContent).toBe(post.body);
});

it("uploads a PDF without fetching or showing the library and selects the returned attachment", async () => {
  state.request.mockResolvedValueOnce(pdf);
  const onSelect = vi.fn(), onBusy = vi.fn();
  await act(async () => root.render(<MediaLibrary showLibrary={false} onSelect={onSelect} onBusy={onBusy} />));
  expect(state.request).not.toHaveBeenCalled();
  expect(host.querySelector(".media-library__grid")).toBeNull();
  const input = host.querySelector<HTMLInputElement>('input[type="file"]')!;
  expect(input.accept).toContain("application/pdf");
  const file = new File(["%PDF-1.7 test"], pdf.name, { type: "application/pdf" });
  Object.defineProperty(input, "files", { configurable: true, value: [file] });
  await act(async () => input.dispatchEvent(new Event("change", { bubbles: true })));
  const [url, options] = state.request.mock.calls[0];
  expect(url).toBe("/api/admin/media"); expect(options.method).toBe("POST");
  expect(options.body.get("file").name).toBe(pdf.name);
  expect(onSelect).toHaveBeenCalledWith(pdf); expect(onBusy).toHaveBeenLastCalledWith(false);
  expect(state.request).toHaveBeenCalledTimes(1);
  expect(host.querySelector(".media-library__grid")).toBeNull();
});

it("rejects oversized PDFs before uploading and protects attached files from deletion", async () => {
  state.request.mockResolvedValueOnce([{ ...pdf, usageCount: 1 }]);
  await act(async () => root.render(<MediaLibrary selected={[pdf]} onSelect={vi.fn()} />));
  const input = host.querySelector<HTMLInputElement>('input[type="file"]')!;
  const file = new File(["pdf"], "large.pdf", { type: "application/pdf" });
  Object.defineProperty(file, "size", { value: 5 * 1024 * 1024 + 1 });
  Object.defineProperty(input, "files", { value: [file] });
  await act(async () => input.dispatchEvent(new Event("change", { bubbles: true })));
  expect(host.querySelector('[role="alert"]')?.textContent).toContain("5MB");
  expect(state.request).toHaveBeenCalledTimes(1);
  expect(Array.from(host.querySelectorAll("button")).find(b => b.textContent === "사용 중")?.disabled).toBe(true);
});
