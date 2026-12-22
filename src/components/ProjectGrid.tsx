import React, { useCallback, useId, useMemo } from "react";
import { Project } from "@/types";
import { getProjectSlug } from "@/utils/slugs";
import ProjectCard from "./ProjectCard";
import PortfolioModal from "./PortfolioModal";

interface ProjectGridProps {
  projects: Project[];
  /** The address of one video's page, filters included. */
  linkFor: (project: Project) => string;
  /** The video open in the player, if any. */
  activeSlug?: string;
  /** Paging the player, or closing it (null). Opening is a card's own link. */
  onSlugChange: (slug: string | null) => void;
  emptyState: React.ReactNode;
}

function ProjectGrid({
  projects,
  linkFor,
  activeSlug,
  onSlugChange,
  emptyState,
}: ProjectGridProps): React.ReactNode {
  const activeIndex = useMemo(
    () =>
      activeSlug
        ? projects.findIndex((project) => getProjectSlug(project) === activeSlug)
        : -1,
    [activeSlug, projects],
  );

  const announcementId = useId();
  const announcement = useMemo(() => {
    if (projects.length === 0) {
      return "No projects to show right now.";
    }

    if (projects.length === 1) {
      return "Showing one project.";
    }

    return `Showing ${projects.length} projects.`;
  }, [projects.length]);

  const handleClose = useCallback(() => onSlugChange(null), [onSlugChange]);

  const page = useCallback(
    (step: 1 | -1) => {
      if (activeIndex === -1) return;
      const index = (activeIndex + step + projects.length) % projects.length;
      onSlugChange(getProjectSlug(projects[index]));
    },
    [activeIndex, projects, onSlugChange],
  );
  const handlePrev = useCallback(() => page(-1), [page]);
  const handleNext = useCallback(() => page(1), [page]);

  return (
    <>
      <div
        aria-live="polite"
        aria-atomic="true"
        id={announcementId}
        className="sr-only"
      >
        {announcement}
      </div>

      {projects.length === 0 ? (
        emptyState
      ) : (
        <ul
          className="grid w-full max-w-full grid-cols-2 gap-4 md:gap-6 lg:grid-cols-3"
          aria-describedby={announcementId}
          data-testid="project-grid"
        >
          {projects.map((project) => (
            <li key={project.id} className="h-full">
              <ProjectCard project={project} to={linkFor(project)} />
            </li>
          ))}
        </ul>
      )}

      {activeIndex !== -1 ? (
        <PortfolioModal
          projects={projects}
          currentIndex={activeIndex}
          onClose={handleClose}
          onPrev={handlePrev}
          onNext={handleNext}
        />
      ) : null}
    </>
  );
}

export default ProjectGrid;
