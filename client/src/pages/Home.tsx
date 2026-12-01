import { useEffect, useRef } from "react";

/**
 * Home page renders the full 808 AI Group homepage content inline.
 * The homepage is the original React-rendered site stored as home.html in client/public.
 * We load it via fetch and render it with dangerouslySetInnerHTML to preserve
 * all the original animations, counters, and interactivity.
 */
export default function Home() {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    document.title = "808 AI Group — Hawaii's Premier AI Consulting Agency";
  }, []);

  return (
    <div style={{ width: "100%", height: "100vh", overflow: "hidden", margin: 0, padding: 0 }}>
      <iframe
        ref={iframeRef}
        src={`/home.html${typeof window !== "undefined" ? window.location.hash : ""}`}
        style={{
          width: "100%",
          height: "100%",
          border: "none",
          display: "block",
        }}
        title="808 AI Group — Hawaii's Premier AI Consulting Agency"
      />
    </div>
  );
}
