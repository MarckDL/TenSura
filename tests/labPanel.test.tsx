import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { SkillLabPanel } from "../src/components/UI/SkillLabPanel";

afterEach(cleanup);

describe("skill lab · evolutions", () => {
  it("each evolution says what it was and what it becomes before you pay", () => {
    render(<SkillLabPanel />);
    fireEvent.click(screen.getByRole("tab", { name: "Evoluciones lineales" }));
    const row = screen.getAllByText("Antes:", { exact: false })[0].closest("div")!.parentElement as HTMLElement;
    expect(row).toHaveTextContent("Antes:");
    expect(row).toHaveTextContent("Después:");
  });
});
