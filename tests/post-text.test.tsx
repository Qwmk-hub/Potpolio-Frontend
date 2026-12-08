import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import PostList from "../src/content/PostList";
import { formatPostText } from "../src/content/formatPostText";
import type { Post } from "../src/content/types";

const css = readFileSync("src/content/content.css", "utf8");

const post: Post = {
  id: "tech", section: "about", title: "Tech Stack", subtitle: "", summary: "",
  body: "", period: "", sortDate: "2026-12-08", inProgress: false,
  links: [], images: [], version: 0, createdAt: "", updatedAt: "",
};

function renderSummary(summary: string) {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(<PostList posts={[{ ...post, summary, body: "상세 화면에서만 보이는 본문" }]} title="소개"
    isAdmin={false} deleting={false} onEdit={() => {}} onDelete={() => {}} />);
  return host;
}

it("shows only the summary with its spacing preserved and links to the full post", () => {
  const body = "🎨 Frontend\n  React,  TypeScript\n\n\n⚙️ Backend\n\tPython\n";
  const host = renderSummary(body);
  const style = document.createElement("style");
  style.textContent = css;
  document.head.append(style);
  document.body.append(host);
  try {
    const content = host.querySelector(".portfolio-list__body")!;
    expect(content.textContent).toBe(`요약: ${body}`);
    expect(host.textContent).not.toContain("상세 화면에서만 보이는 본문");
    expect(host.querySelector(".portfolio-list__title a")?.getAttribute("href")).toBe("#post/tech");
    expect(renderSummary("").textContent).not.toContain("상세 화면에서만 보이는 본문");
    expect(getComputedStyle(content).whiteSpace).toBe("pre-wrap");
  } finally {
    host.remove(); style.remove();
  }
});

it("handles pasted Markdown breaks and space entities without collapsing blank lines", () => {
  const input = "🎨 Frontend\\\r\nReact\\\r\n&#x20; \\\r\n⚙️ Backend";
  expect(formatPostText(input)).toBe("🎨 Frontend\nReact\n  \n⚙️ Backend");
  expect(renderSummary(input).querySelector(".portfolio-list__body")?.textContent)
    .toBe("요약: 🎨 Frontend\nReact\n  \n⚙️ Backend");
});

it("keeps HTML as text and preserves newlines after an existing content label", () => {
  const host = renderSummary('내용:\n\n<img src=x onerror="alert(1)">');
  expect(host.querySelector("img")).toBeNull();
  expect(host.querySelector(".portfolio-list__body")?.textContent)
    .toBe('요약: \n\n<img src=x onerror="alert(1)">');
});
