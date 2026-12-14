import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { HelmetProvider } from "@dr.pogodin/react-helmet";
import VideosPage from "@/pages/VideosPage";
import LatestVideoRedirect from "@/pages/LatestVideoRedirect";
import { VIDEOS } from "@/constants";
import { compareProjectsByDateDesc, parseYearMonth } from "@/utils/projectDates";
import { getLatestProjectSlug, getProjectSlug, LATEST_SLUG } from "@/utils/slugs";
import { LATEST_SLUG as LATEST_SLUG_MJS } from "../../scripts/prerender.mjs";

function renderAt(initialEntry: string) {
  const router = createMemoryRouter(
    [
      { path: "/", element: <VideosPage /> },
      { path: "/vids/latest", element: <LatestVideoRedirect /> },
      { path: "/vids/:slug", element: <VideosPage /> },
    ],
    { initialEntries: [initialEntry] },
  );
  render(
    <HelmetProvider>
      <RouterProvider router={router} />
    </HelmetProvider>,
  );
  return router;
}

describe("/vids/latest", () => {
  beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => undefined);
  });

  it("names the video with the newest date", () => {
    const newest = Math.max(...VIDEOS.map((v) => parseYearMonth(v.date) ?? 0));
    const slug = getLatestProjectSlug([...VIDEOS].sort(compareProjectsByDateDesc));
    const project = VIDEOS.find((v) => getProjectSlug(v) === slug);
    expect(parseYearMonth(project?.date)).toBe(newest);
  });

  it("follows the dates, not the order of projects.json", () => {
    const older = { ...VIDEOS[0], title: "Older", date: "01/2020" };
    const newer = { ...VIDEOS[0], title: "Newer One", date: "09/2026" };
    expect(
      getLatestProjectSlug([older, newer].sort(compareProjectsByDateDesc)),
    ).toBe("newer-one");
    expect(getLatestProjectSlug([])).toBeUndefined();
  });

  it("redirects to the newest video, replacing the history entry", async () => {
    const slug = getLatestProjectSlug([...VIDEOS].sort(compareProjectsByDateDesc));
    const router = renderAt("/vids/latest");
    await waitFor(() => expect(router.state.location.pathname).toBe(`/vids/${slug}`));
    expect(router.state.historyAction).toBe("REPLACE");
  });

  it("keeps the filters in the query string", async () => {
    const router = renderAt("/vids/latest?year=2026");
    await waitFor(() => expect(router.state.location.search).toBe("?year=2026"));
  });

  it("is reserved: no video's slug is 'latest'", () => {
    expect(LATEST_SLUG_MJS).toBe(LATEST_SLUG);
    expect(VIDEOS.map(getProjectSlug)).not.toContain(LATEST_SLUG);
  });
});
