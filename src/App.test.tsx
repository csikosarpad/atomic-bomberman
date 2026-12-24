import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "@/App";

describe("App", () => {
  it("renders startup and player-facing controls", () => {
    render(<App />);

    expect(screen.getByText(/Atomic Bomberman/i)).toBeInTheDocument();
    expect(screen.getByText(/powered by PixiJS/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Game/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Admin/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/Time: 90 seconds/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Lives: 3/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Enemies: 5/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Mobile controls/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Level editor/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Admin/i }));
    expect(screen.getByText(/Keyboard controls/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /WASD preset/i })).toBeInTheDocument();
  });
});
