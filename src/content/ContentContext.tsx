import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { apiRequest } from "../auth/api";
import { useAuth } from "../auth/AuthContext";
import { errorMessage, type Post, type PostInput } from "./types";

interface ContentValue {
  posts: Post[]; loading: boolean; error: string; reload: () => Promise<void>;
  save: (input: PostInput, id?: string) => Promise<Post>; remove: (post: Post) => Promise<void>;
}
const Context = createContext<ContentValue | null>(null);
export function ContentProvider({ children }: { children: ReactNode }) {
  const { request } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const generation = useRef(0);
  const reload = useCallback(async () => {
    const attempt = ++generation.current;
    setLoading(true); setError("");
    try {
      const data = await apiRequest<Post[]>("/api/posts");
      if (attempt === generation.current) setPosts(data);
    } catch (cause) {
      if (attempt === generation.current) setError(errorMessage(cause));
    } finally { if (attempt === generation.current) setLoading(false); }
  }, []);
  useEffect(() => { void reload(); return () => { generation.current++; }; }, [reload]);
  const save = async (input: PostInput, id?: string) => {
    const post = await request<Post>(`/api/admin/posts${id ? `/${id}` : ""}`, { method: id ? "PUT" : "POST", body: JSON.stringify(input) });
    generation.current++; setLoading(false); setError("");
    setPosts(previous => [post, ...previous.filter(p => p.id !== post.id)]);
    return post;
  };
  const remove = async (post: Post) => {
    await request(`/api/admin/posts/${post.id}?version=${post.version}`, { method: "DELETE" });
    generation.current++; setLoading(false);
    setPosts(previous => previous.filter(p => p.id !== post.id));
  };
  return <Context.Provider value={{ posts, loading, error, reload, save, remove }}>{children}</Context.Provider>;
}
export function useContent() {
  const value = useContext(Context);
  if (!value) throw new Error("ContentProvider가 필요합니다.");
  return value;
}
export function ContentStatus() {
  const { loading, error, reload } = useContent();
  if (loading) return <p className="content-status" role="status">글을 불러오는 중입니다.</p>;
  if (error) return <div className="content-status content-error" role="alert">{error} <button type="button" onClick={() => void reload()}>다시 시도</button></div>;
  return null;
}
