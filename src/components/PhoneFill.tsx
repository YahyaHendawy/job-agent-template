"use client";
import { useEffect, useRef, useState } from "react";

/** Sets up the "Fill" bookmark on iPhone / Android (or drag it to a computer's bookmarks bar). */
export function PhoneFill({ href, missing }: { href: string; missing: boolean }) {
  const link = useRef<HTMLAnchorElement>(null);
  const [copied, setCopied] = useState<"" | "ok" | "fail">("");
  // React won't render javascript: links, so the address is set directly (dragging it to a bookmarks bar works)
  useEffect(() => { link.current?.setAttribute("href", href); }, [href]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(href); setCopied("ok"); } catch { setCopied("fail"); }
  };
  return (
    <div className="text-sm space-y-3">
      {missing && <p style={{ color: "var(--warn)" }}>Add your name and email in <a href="/settings/details" className="text-accent font-semibold">Application details</a> first, then come back.</p>}
      <button className="btn btn-primary w-full" onClick={copy}>{copied === "ok" ? "✓ Copied: now follow the steps below" : "📋 Copy the Fill bookmark"}</button>
      {copied === "fail" && <p style={{ color: "var(--bad)" }}>Couldn&apos;t copy. Press and hold the link below and choose Copy Link.</p>}
      <div>
        <p className="font-semibold">iPhone (Safari), one time</p>
        <ol className="list-decimal pl-5 space-y-1 mt-1">
          <li>Tap <b>Copy the Fill bookmark</b> above.</li>
          <li>Tap <b>Share</b> (the square with an arrow) → <b>Add Bookmark</b>, name it <b>Fill</b> → <b>Save</b>.</li>
          <li>Open <b>Bookmarks</b> (the book icon) → <b>Edit</b> → tap <b>Fill</b> → clear the address and <b>paste</b> → <b>Done</b>.</li>
        </ol>
      </div>
      <div>
        <p className="font-semibold">Android (Chrome), one time</p>
        <ol className="list-decimal pl-5 space-y-1 mt-1">
          <li>Tap <b>Copy the Fill bookmark</b>, then <b>⋮</b> → <b>☆</b> to bookmark this page.</li>
          <li>Tap <b>Edit</b>, name it <b>Fill</b>, clear the URL and <b>paste</b>, then save.</li>
        </ol>
      </div>
      <div>
        <p className="font-semibold">Then, on any application form</p>
        <p className="mt-1">Open the form in Safari or Chrome, tap the address bar, type <b>Fill</b> and tap the <b>Fill</b> bookmark. Your details go in (green), boxes for your own words turn blue, and a list shows what&apos;s left. Attach your CV from Files, check everything and press Submit yourself.</p>
      </div>
      <p className="text-xs text-muted">On a computer you can drag this to the bookmarks bar instead: <a ref={link} className="chip" onClick={(e) => e.preventDefault()}>Fill</a>. The bookmark holds your contact details, so keep it on your own devices, and copy it again after you change your details.</p>
    </div>
  );
}
