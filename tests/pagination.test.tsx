import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import Portfolio from "../src/content/Portfolio";
import type { Post } from "../src/content/types";

const state = vi.hoisted(() => ({ posts: [] as Post[], loading: false, error: "", remove: vi.fn() }));
vi.mock("../src/content/ContentContext", () => ({ useContent: () => state, ContentStatus: () => null }));
vi.mock("../src/auth/AuthContext", () => ({ useAuth: () => ({ session: null }) }));
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLDivElement;
const makePost = (index: number, section: Post["section"] = "projects"): Post => ({
  id: `${section}-${index}`, section, title: `${section} ${index}`, subtitle: "", summary: "", body: "설명",
  period: "2026", sortDate: "2026-01-01", inProgress: false, version: 0, links: [], images: [], createdAt: "2026-01-01", updatedAt: "2026-01-01",
});
const render = () => act(async () => root.render(<Portfolio />));
const items = () => host.querySelectorAll(".portfolio-list__item");
const button = (label: string) => host.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
const click = (element: HTMLElement) => act(async () => element.click());
const navigate = (hash: string) => act(async () => {
  history.replaceState(null, "", hash);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
});
beforeEach(() => {
  history.replaceState(null, "", "#projects");
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  HTMLElement.prototype.scrollIntoView = vi.fn();
  host = document.createElement("div"); document.body.append(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });

it("paginates only projects by six and preserves the page after viewing a project", async () => {
  state.posts = [...Array.from({ length: 14 }, (_, i) => makePost(i)), ...Array.from({ length: 7 }, (_, i) => makePost(i, "awards"))];
  await render();
  expect(items()).toHaveLength(6);
  expect(button("이전 페이지").disabled).toBe(true);
  await click(button("다음 페이지"));
  expect(items()).toHaveLength(6);
  expect(items()[0].textContent).toContain("projects 6");
  await navigate("#post/projects-6");
  expect(host.querySelector(".post-detail h1")?.textContent).toBe("projects 6");
  await navigate("#projects");
  expect(button("2페이지").getAttribute("aria-current")).toBe("page");
  await click(button("3페이지"));
  expect(items()).toHaveLength(2);
  expect(button("다음 페이지").disabled).toBe(true);
  // Removing the last page's records returns to the last available page.
  state.posts = state.posts.filter(post => !["projects-12", "projects-13"].includes(post.id));
  await render();
  expect(items()).toHaveLength(6);
  expect(button("2페이지").getAttribute("aria-current")).toBe("page");
  await navigate("#awards");
  expect(items()).toHaveLength(7);
  expect(host.querySelector(".pagination")).toBeNull();
});

it("shows pagination only when the seventh project is added", async () => {
  state.posts = Array.from({ length: 6 }, (_, i) => makePost(i));
  await render();
  expect(host.querySelector(".pagination")).toBeNull();
  state.posts = [...state.posts, makePost(6)];
  await render();
  await click(button("다음 페이지"));
  expect(items()).toHaveLength(1);
  await click(button("이전 페이지"));
  expect(items()).toHaveLength(6);
});
