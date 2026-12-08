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

function renderBody(body: string) {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(<PostList posts={[{ ...post, body }]} title="소개"
    isAdmin={false} deleting={false} onEdit={() => {}} onDelete={() => {}} />);
  return host;
}

it("preserves indentation, repeated spaces and blank lines in the displayed post", () => {
  const body = "🎨 Frontend\n  React,  TypeScript\n\n\n⚙️ Backend\n\tPython\n";
  const host = renderBody(body);
  const style = document.createElement("style");
  style.textContent = css;
  document.head.append(style);
  document.body.append(host);
  try {
    const content = host.querySelector(".portfolio-list__body")!;
    expect(content.textContent).toBe(`내용: ${body}`);
    expect(getComputedStyle(content).whiteSpace).toBe("pre-wrap");
  } finally {
    host.remove(); style.remove();
  }
});

it("handles pasted Markdown breaks and space entities without collapsing blank lines", () => {
  const input = "🎨 Frontend\\\r\nReact\\\r\n&#x20; \\\r\n⚙️ Backend";
  expect(formatPostText(input)).toBe("🎨 Frontend\nReact\n  \n⚙️ Backend");
  expect(renderBody(input).querySelector(".portfolio-list__body")?.textContent)
    .toBe("내용: 🎨 Frontend\nReact\n  \n⚙️ Backend");
});

it("keeps HTML as text and preserves newlines after an existing content label", () => {
  const host = renderBody('내용:\n\n<img src=x onerror="alert(1)">');
  expect(host.querySelector("img")).toBeNull();
  expect(host.querySelector(".portfolio-list__body")?.textContent)
    .toBe('내용: \n\n<img src=x onerror="alert(1)">');
});
