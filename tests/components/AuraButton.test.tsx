import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { AuraButton } from "@/components/aura";

describe("AuraButton", () => {
  it.each(["primary", "secondary", "accent", "ghost"] as const)(
    "gives the %s variant an ink focus ring",
    (variant) => {
      render(<AuraButton variant={variant}>Go</AuraButton>);

      const button = screen.getByRole("button", { name: "Go" });
      expect(button).toHaveClass("focus:ring-aura-text-primary");
      expect(button).not.toHaveClass("focus:ring-aura-accent");
    },
  );
});
