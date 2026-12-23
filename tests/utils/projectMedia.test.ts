import { describe, expect, it } from "vitest";
import projects from "@/data/projects.json";

/**
 * Two entries sharing a file means one page is playing the wrong film, which
 * `check-media` cannot see because the file itself loads fine.
 *
 * Space Oddity still points at the TiK ToK film: its own file has not been
 * found. Drop this exception once it has a `projectUrl` of its own.
 */
const KNOWN_WRONG = new Set(["Space Oddity"]);

describe("project media", () => {
  it.each(["imageUrl", "projectUrl", "streamUrl"] as const)(
    "gives every video its own %s",
    (field) => {
      const owners = new Map<string, string>();
      const shared: string[] = [];

      for (const project of projects) {
        const url = (project as Partial<Record<typeof field, string>>)[field];
        if (!url || KNOWN_WRONG.has(project.title)) continue;
        const object = url.split("?")[0];
        const owner = owners.get(object);
        if (owner) shared.push(`${owner} / ${project.title}`);
        owners.set(object, project.title);
      }

      expect(shared).toEqual([]);
    },
  );
});
