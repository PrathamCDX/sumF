"use client";

import { type FormEvent, useEffect, useState } from "react";
import type { ReactNode } from "react";

type SummaryResponse = {
  success: boolean;
  message: string;
  data?: { summary?: string };
};

function renderInlineMarkdown(text: string): ReactNode[] {
  const tokens = text.split(/(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\*[^*]+\*)/g);

  return tokens.map((token, index) => {
    if (token.startsWith("**") || token.startsWith("__")) {
      return <strong key={index}>{token.slice(2, -2)}</strong>;
    }
    if (token.startsWith("*")) {
      return <em key={index}>{token.slice(1, -1)}</em>;
    }
    if (token.startsWith("`")) {
      return <code key={index}>{token.slice(1, -1)}</code>;
    }
    const link = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      let safeUrl = "";
      try {
        const parsedUrl = new URL(link[2]);
        if (parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:") {
          safeUrl = parsedUrl.href;
        }
      } catch {
        // Render malformed or unsafe links as plain text.
      }
      return safeUrl ? (
        <a key={index} href={safeUrl} target="_blank" rel="noreferrer">{link[1]}</a>
      ) : link[1];
    }
    return token;
  });
}

function MarkdownViewer({ content }: { content: string }) {
  const lines = content.split("\n");
  const blocks: ReactNode[] = [];
  let listItems: string[] = [];
  let listType: "ul" | "ol" = "ul";

  function flushList() {
    if (!listItems.length) return;
    blocks.push(
      listType === "ol" ? (
        <ol key={`list-${blocks.length}`}>
          {listItems.map((item, index) => <li key={index}>{renderInlineMarkdown(item)}</li>)}
        </ol>
      ) : (
        <ul key={`list-${blocks.length}`}>
          {listItems.map((item, index) => <li key={index}>{renderInlineMarkdown(item)}</li>)}
        </ul>
      ),
    );
    listItems = [];
  }

  lines.forEach((line, index) => {
    const trimmed = line.trim();
    const listMatch = trimmed.match(/^(?:[-*+]\s+|\d+\.\s+)(.+)$/);
    if (listMatch) {
      const nextListType = /^\d+\.\s+/.test(trimmed) ? "ol" : "ul";
      if (listItems.length && nextListType !== listType) flushList();
      listType = nextListType;
      listItems.push(listMatch[1]);
      return;
    }
    flushList();
    if (!trimmed) return;

    const heading = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      const level = heading[1].length;
      const Heading = `h${level}` as "h1" | "h2" | "h3";
      blocks.push(<Heading key={index}>{renderInlineMarkdown(heading[2])}</Heading>);
    } else {
      blocks.push(<p key={index}>{renderInlineMarkdown(trimmed)}</p>);
    }
  });
  flushList();

  return <div className="markdown-viewer">{blocks}</div>;
}

export default function Home() {
  const [backendReady, setBackendReady] = useState(true);
  const [url, setUrl] = useState("");
  const [summary, setSummary] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // useEffect(() => {
  //   const controller = new AbortController();

  //   async function waitForBackend() {
  //     while (!controller.signal.aborted) {
  //       const attempt = new AbortController();
  //       const stopAttempt = () => attempt.abort();
  //       controller.signal.addEventListener("abort", stopAttempt, { once: true });
  //       const timeout = window.setTimeout(stopAttempt, 10_000);

  //       try {
  //         const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/health`, {
  //           cache: "no-store",
  //           signal: attempt.signal,
  //         });
  //         const result = (await response.json()) as { success?: boolean };
  //         if (response.ok && result.success) {
  //           setBackendReady(true);
  //           return;
  //         }
  //       } catch {
  //         // Retry while the backend is starting or temporarily unavailable.
  //       } finally {
  //         window.clearTimeout(timeout);
  //         controller.signal.removeEventListener("abort", stopAttempt);
  //       }

  //       if (controller.signal.aborted) return;
  //       await new Promise<void>((resolve) => {
  //         let retryTimer: number;
  //         const stopRetry = () => {
  //           window.clearTimeout(retryTimer);
  //           controller.signal.removeEventListener("abort", stopRetry);
  //           resolve();
  //         };
  //         retryTimer = window.setTimeout(() => {
  //           controller.signal.removeEventListener("abort", stopRetry);
  //           resolve();
  //         }, 2_000);
  //         controller.signal.addEventListener("abort", stopRetry, { once: true });
  //       });
  //     }
  //   }

  //   void waitForBackend();
  //   return () => controller.abort();
  // }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setSummary("");

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/summarize`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ webUrl: url }),
        },
      );
      const result = (await response.json()) as SummaryResponse;

      if (!response.ok || !result.success || !result.data?.summary) {
        throw new Error(result.message || "Unable to summarize this page.");
      }
      setSummary(result.data.summary);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  if (!backendReady) {
    return (
      <main className="startup-screen" role="status" aria-live="polite">
        <span className="wordmark-icon startup-icon" aria-hidden="true">B</span>
        <span className="startup-spinner" aria-hidden="true" />
        <h1>Waking things up</h1>
        <p>Connecting to Briefly. This can take a moment while the backend starts.</p>
      </main>
    );
  }

  return (
    <main className="workspace">
      <header className="topbar">
        <a className="wordmark" href="/" aria-label="Briefly home">
          <span className="wordmark-icon" aria-hidden="true">B</span>
          briefly
        </a>
        <span className="topbar-note">A clearer read, in seconds</span>
      </header>

      <section className="hero" aria-labelledby="page-title">
        <p className="eyebrow">WEB PAGE SUMMARIZER</p>
        <h1 id="page-title">Get to the good part.</h1>
        <p className="intro">
          Drop in an article link and get a concise summary, without the scroll.
        </p>

        <form className="url-form" onSubmit={handleSubmit}>
          <label className="sr-only" htmlFor="article-url">Article URL</label>
          <span className="link-icon" aria-hidden="true">↗</span>
          <input
            id="article-url"
            type="url"
            placeholder="Paste an article URL"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            required
          />
          <button type="submit" disabled={loading}>
            {loading ? "Summarizing…" : "Summarize"}
            {!loading && <span aria-hidden="true">→</span>}
          </button>
        </form>
        <p className="hint">Works with public articles and blog posts</p>

        {loading && (
          <div className="status" role="status">
            <span className="spinner" /> Reading and summarizing the page…
          </div>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        {summary && (
          <article className="summary-card" aria-live="polite">
            <div className="summary-heading">
              <div>
                <p className="eyebrow">YOUR SUMMARY</p>
                <h2>Here’s the short version</h2>
              </div>
              <span className="summary-mark" aria-hidden="true">✳</span>
            </div>
            <MarkdownViewer content={summary} />
            <a className="source-link" href={url} target="_blank" rel="noreferrer">
              View original article <span aria-hidden="true">↗</span>
            </a>
          </article>
        )}
      </section>

      <footer className="footer">
        <span>Less noise. More knowing.</span>
        <span>Paste a link to begin</span>
      </footer>
    </main>
  );
}
