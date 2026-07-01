import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("App", () => {
  it("renders the initial startup message", () => {
    render(<App />);

    expect(screen.getByText(/Atomic Bomberman/i)).toBeInTheDocument();
    expect(screen.getByText(/React \+ Vite játékszkenner projekt indul/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Mobile controls/i)).toBeInTheDocument();
  });
});
