import { describe, it, expect } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { renderWithProviders, makeVideo } from "../utils/testUtils";
import ProjectCard from "@/components/ProjectCard";

describe("ProjectCard", () => {
  it("renders the video title and description", () => {
    renderWithProviders(<ProjectCard project={makeVideo()} to="/vids/test-video" />);

    expect(screen.getByText("Test Video")).toBeInTheDocument();
    expect(screen.getByText("Test Description")).toBeInTheDocument();
  });

  it("renders the thumbnail with the title as alt text", () => {
    renderWithProviders(<ProjectCard project={makeVideo()} to="/vids/test-video" />);

    expect(screen.getByAltText("Test Video")).toHaveAttribute(
      "src",
      "https://example.com/thumb.webp",
    );
  });

  it("is a real link, named by its title alone", () => {
    // A link can be opened in a new tab or copied; a scripted button cannot.
    renderWithProviders(<ProjectCard project={makeVideo()} to="/vids/test-video?year=2024" />);

    expect(screen.getByRole("link", { name: "Test Video" })).toHaveAttribute(
      "href",
      "/vids/test-video?year=2024",
    );
  });

  it("says when and where, in words", () => {
    renderWithProviders(<ProjectCard project={makeVideo()} to="/vids/test-video" />);
    expect(screen.getByText("Jan 2024 · Test Location")).toBeInTheDocument();
  });

  it("falls back to a placeholder when the video has no thumbnail", () => {
    renderWithProviders(
      <ProjectCard project={makeVideo({ imageUrl: undefined })} to="/vids/test-video" />,
    );

    expect(screen.getByTestId("thumbnail-placeholder")).toBeInTheDocument();
    expect(screen.queryByAltText("Test Video")).not.toBeInTheDocument();
  });

  it("falls back to a placeholder when the thumbnail fails to load", () => {
    renderWithProviders(<ProjectCard project={makeVideo()} to="/vids/test-video" />);

    fireEvent.error(screen.getByAltText("Test Video"));

    expect(screen.getByTestId("thumbnail-placeholder")).toBeInTheDocument();
  });
});
