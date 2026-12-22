import React, { useEffect, useRef } from "react";
import { Outlet, ScrollRestoration, useLocation } from "react-router-dom";
import Header from "@/components/Header";

function App(): React.ReactNode {
  const mainRef = useRef<HTMLElement | null>(null);
  const location = useLocation();
  const lastPathname = useRef(location.pathname);

  useEffect(() => {
    // Only a change of page moves focus. On the first load the browser already
    // announces the page, and starting inside <main> would put the first Tab
    // past the skip link and the header.
    if (lastPathname.current === location.pathname) {
      return;
    }
    lastPathname.current = location.pathname;

    const mainElement = mainRef.current;
    if (!mainElement) {
      return;
    }

    const focusTimer = window.requestAnimationFrame(() => {
      // Moving focus to <main> announces the new page to a screen reader, but
      // an open modal owns focus for as long as it is up. The player changes
      // the URL on every paging step, so without this check each Next press
      // would drag focus out of the dialog and behind the overlay.
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) {
        return;
      }

      mainElement.focus();
    });

    return () => window.cancelAnimationFrame(focusTimer);
    // The path, not the whole location: a filter pick rewrites only the query
    // string, and treating that as a new page would pull focus off the checkbox
    // the visitor just ticked.
  }, [location.pathname]);

  return (
    <div className="min-h-screen overflow-x-hidden bg-aura-bg font-sans text-aura-text-primary selection:bg-aura-accent selection:text-aura-text-primary">
      {/* Parked above the top edge rather than hidden, so Tab can reach it. */}
      <a
        className="fixed left-4 top-3 z-skip-link -translate-y-20 rounded-radius-sm bg-aura-text-primary px-4 py-2 font-medium text-aura-surface focus:translate-y-0"
        href="#main-content"
      >
        Skip to main content
      </a>
      <Header />
      <main
        id="main-content"
        ref={mainRef}
        tabIndex={-1}
        className="pt-16 min-h-screen flex flex-col"
      >
        <Outlet />
      </main>
      <ScrollRestoration />
    </div>
  );
}

export default App;
