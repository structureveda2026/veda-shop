import { useCallback, useEffect, useState } from 'react';
import { getBlogIndex, getBlogPost, type BlogIndex, type BlogPost } from '../services/blogService';

type Loadable<T> = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: T };

function useLoad<T>(load: () => Promise<T>): Loadable<T> & { retry: () => void } {
  const [state, setState] = useState<Loadable<T>>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    setState({ status: 'loading' });
    load().then(
      (data) => live && setState({ status: 'ready', data }),
      () => live && setState({ status: 'error' })
    );
    return () => {
      live = false;
    };
  }, [load, attempt]);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, retry };
}

export const useBlogIndex = () => useLoad<BlogIndex>(getBlogIndex);

export const useBlogPost = (handle: string) =>
  useLoad<BlogPost | null>(useCallback(() => getBlogPost(handle), [handle]));

/** Title, description, canonical and (for posts) article data for search engines; restored on leave. */
export function usePageMeta(title: string, description: string, jsonLd?: Record<string, unknown>) {
  const ld = jsonLd ? JSON.stringify(jsonLd) : '';
  useEffect(() => {
    if (!title) return;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const previous = { title: document.title, description: meta?.content ?? '' };
    document.title = title;
    if (meta) meta.content = description;

    const canonical = document.createElement('link');
    canonical.rel = 'canonical';
    canonical.href = window.location.origin + window.location.pathname;
    document.head.append(canonical);

    const script = document.createElement('script');
    if (ld) {
      script.type = 'application/ld+json';
      script.textContent = ld;
      document.head.append(script);
    }
    return () => {
      document.title = previous.title;
      if (meta) meta.content = previous.description;
      canonical.remove();
      script.remove();
    };
  }, [title, description, ld]);
}