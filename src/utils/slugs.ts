import { Project } from "@/types";

export function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-") // Replace spaces with -
    .replace(/[^\w-]+/g, "") // Remove all non-word chars
    .replace(/--+/g, "-") // Replace multiple - with single -
    .replace(/^-+/, "") // Trim - from start of text
    .replace(/-+$/, ""); // Trim - from end of text
}

export function getProjectSlug(project: Project): string {
  return slugify(project.title);
}

export function findProjectBySlug(
  projects: Project[],
  slug?: string
): Project | undefined {
  if (!slug) return undefined;

  // Try exact match first (case insensitive for safety, though slugs should be lowercase)
  const normalizedSlug = slug.toLowerCase();

  return projects.find((p) => getProjectSlug(p) === normalizedSlug);
}

/**
 * `/vids/latest` always points at the newest video. It is a route of its own,
 * so a video whose title slugifies to "latest" could never be reached at it.
 */
export const LATEST_SLUG = "latest";

/** The slug of the first video in a newest-first list, if there is one. */
export function getLatestProjectSlug(
  projectsNewestFirst: Project[],
): string | undefined {
  const latest = projectsNewestFirst[0];
  return latest ? getProjectSlug(latest) : undefined;
}
