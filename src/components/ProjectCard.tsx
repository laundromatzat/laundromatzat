import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Project } from "@/types";
import { formatMonthYear } from "@/utils/projectDates";
import { AuraCard } from "./aura";

interface ProjectCardProps {
  project: Project;
  /** Where the card leads: the video's own page. */
  to: string;
}

function ProjectCard({ project, to }: ProjectCardProps): React.ReactNode {
  const [thumbnailFailed, setThumbnailFailed] = useState(false);

  // A video can be added without a thumbnail, and a token can be revoked after
  // the fact, so the card has to render sensibly with no usable poster image.
  const showPlaceholder = !project.imageUrl || thumbnailFailed;

  return (
    <article className="group relative h-full">
      <AuraCard
        variant="interactive"
        padding="none"
        className="h-full flex flex-col overflow-hidden"
      >
        <div className="relative aspect-video w-full overflow-hidden bg-aura-accent-light">
          {showPlaceholder ? (
            <div
              data-testid="thumbnail-placeholder"
              aria-hidden="true"
              className="absolute inset-0 flex items-center justify-center bg-aura-accent-light"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-10 w-10 text-aura-text-secondary/50"
              >
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" />
                <path d="M10 8.5v7l6-3.5-6-3.5z" fill="currentColor" />
              </svg>
            </div>
          ) : (
            <img
              src={project.imageUrl}
              alt={project.title}
              loading="lazy"
              decoding="async"
              width={1280}
              height={720}
              onError={() => setThumbnailFailed(true)}
              className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105"
            />
          )}
        </div>
        <div className="flex flex-1 flex-col gap-1 p-3 md:p-4">
          <h2 className="text-lg font-semibold leading-snug text-aura-text-primary md:text-xl">
            {/*
              The link is the title alone, so that is all a screen reader calls
              it, and its ::after stretches over the card so anywhere is a click.
              Nothing between here and AuraCard may be positioned, or the
              ::after would stop there.
            */}
            <Link
              to={to}
              // The player opens over the grid, which should be where it was after.
              preventScrollReset
              className="after:absolute after:inset-0 after:rounded-xl focus:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-aura-text-primary"
            >
              {project.title}
            </Link>
          </h2>
          <p className="text-sm text-aura-text-tertiary">
            {[formatMonthYear(project.date), project.location].filter(Boolean).join(" · ")}
          </p>
          {/* Cut short in the narrow phone columns; the player shows it whole. */}
          <p className="mt-1 line-clamp-2 text-sm text-aura-text-secondary md:line-clamp-none">
            {project.description}
          </p>
        </div>
      </AuraCard>
    </article>
  );
}

export default ProjectCard;
