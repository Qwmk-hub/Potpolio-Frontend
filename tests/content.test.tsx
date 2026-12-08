import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { beforeEach, afterEach, expect, it, vi } from "vitest";
import { apiRequest } from "../src/auth/api";
import { AuthProvider, useAuth } from "../src/auth/AuthContext";
import { ContentProvider, useContent } from "../src/content/ContentContext";
import { recentPosts, type Post, type PostInput } from "../src/content/types";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let auth: ReturnType<typeof useAuth>, content: ReturnType<typeof useContent>;
let root: Root, host: HTMLDivElement;
const fetchMock = vi.fn();
const input: PostInput = { section: "video", title: "새 영상", subtitle: "", summary: "", body: "내용", period: "", sortDate: "2026-12-05", inProgress: false, links: [], imageIds: [], version: 0 };
const post: Post = { ...input, id: "post-1", images: [], createdAt: "2026-12-05", updatedAt: "2026-12-05" };
const response = (body: unknown, status = 200) => ({ ok: status < 400, status, json: async () => body });
function Probe() { auth = useAuth(); content = useContent(); return null; }
beforeEach(async () => {
  fetchMock.mockReset(); vi.stubGlobal("fetch", fetchMock); fetchMock.mockResolvedValue(response({}, 401)); fetchMock.mockResolvedValueOnce(response([]));
  host = document.createElement("div"); document.body.append(host); root = createRoot(host);
  await act(async () => root.render(<AuthProvider><ContentProvider><Probe /></ContentProvider></AuthProvider>));
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals(); });
async function login() {
  fetchMock.mockResolvedValueOnce(response({ accessToken: "jwt", tokenType: "Bearer", expiresAt: new Date(Date.now()+900000).toISOString(), sessionExpiresAt: new Date(Date.now()+1800000).toISOString(), sessionAbsoluteExpiresAt: new Date(Date.now()+43200000).toISOString(), idleTimeoutSeconds: 1800, user: { id: "admin", name: "Admin", email: "a@example.com", role: "ADMIN" } }));
  await act(async () => auth.login("google"));
}
it("reads publicly and updates the shared list only after successful writes", async () => {
  expect(fetchMock.mock.calls[0][1].headers.has("Authorization")).toBe(false);
  await login(); fetchMock.mockResolvedValueOnce(response(post));
  await act(async () => { await content.save(input); }); expect(content.posts).toHaveLength(1);
  fetchMock.mockResolvedValueOnce(response({},409));
  await act(async () => { await expect(content.save({ ...input, title: "conflict" }, post.id)).rejects.toMatchObject({ status: 409 }); });
  expect(content.posts[0].title).toBe("새 영상");
  fetchMock.mockResolvedValueOnce(response({deleted:true}));
  await act(async () => { await content.remove(post); }); expect(content.posts).toHaveLength(0);
});
it("lets the browser set the multipart boundary and attaches JWT", async () => {
  const form = new FormData(); form.append("file",new File(["image"],"test.png",{type:"image/png"}));
  fetchMock.mockResolvedValueOnce(response({})); await apiRequest("/api/admin/media",{method:"POST",body:form},"jwt");
  const options = fetchMock.mock.calls.at(-1)![1];
  expect(options.headers.has("Content-Type")).toBe(false); expect(options.headers.get("Authorization")).toBe("Bearer jwt");
});
it("orders recent activity by activity date and excludes introduction/contact", () => {
  expect(recentPosts([post,{...post,id:"intro",section:"about"},{...post,id:"older",sortDate:"2025-01-01"}]).map(p=>p.id)).toEqual(["post-1","older"]);
});
