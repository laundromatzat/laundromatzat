import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { VIDEOS } from "@/constants";
import { compareProjectsByDateDesc } from "@/utils/projectDates";
import { getLatestProjectSlug } from "@/utils/slugs";

/**
 * `/vids/latest` → `/vids/<newest video>`.
 *
 * Worked out from `date` on every load, so adding a newer video to
 * projects.json moves the link with no code change. `replace` keeps the
 * redirect out of history, so Back leaves rather than bouncing here again.
 * Any filter query string is carried along.
 */
function LatestVideoRedirect(): React.ReactNode {
  const { search } = useLocation();
  const slug = getLatestProjectSlug([...VIDEOS].sort(compareProjectsByDateDesc));
  return <Navigate to={slug ? `/vids/${slug}${search}` : `/${search}`} replace />;
}

export default LatestVideoRedirect;
