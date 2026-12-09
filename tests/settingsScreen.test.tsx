import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SettingsScreen } from "../src/components/Game/SettingsScreen";
import { useQuizStore } from "../src/store/useQuizStore";

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe("settings: wipe everything", () => {
  it("does nothing when the confirmation is declined", () => {
    useQuizStore.setState({ status: "confirmed" });
    vi.spyOn(window, "confirm").mockReturnValue(false);
    render(<SettingsScreen />);
    fireEvent.click(screen.getByRole("button", { name: /Borrar todo/ }));
    expect(useQuizStore.getState().status).toBe("confirmed");
  });

  it("sends the player back to the quiz when confirmed", () => {
    useQuizStore.setState({ status: "confirmed" });
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<SettingsScreen />);
    fireEvent.click(screen.getByRole("button", { name: /Borrar todo/ }));
    expect(useQuizStore.getState().status).toBe("in-progress");
  });
});
