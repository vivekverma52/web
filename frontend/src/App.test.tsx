import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

// Mock auth module
vi.mock("@/lib/auth", () => ({
  hasPermission: vi.fn(() => true),
  isAuthenticated: vi.fn(() => false),
  getUserPermissions: vi.fn(() => ["/dashboard"]),
}));

// Mock all lazy-loaded pages
vi.mock("./pages/Login", () => ({
  default: () => <div data-testid="login-page">Login Page</div>,
}));

vi.mock("./pages/Index", () => ({
  default: () => <div>Dashboard</div>,
}));

vi.mock("./pages/Analytics", () => ({
  default: () => <div>Analytics</div>,
}));

vi.mock("./pages/NotFound", () => ({
  default: () => <div>Not Found</div>,
}));

import App from "./App";

describe("App", () => {
  beforeEach(() => {
    // App uses BrowserRouter with basename="/myapp"
    window.history.pushState({}, "", "/myapp");
  });

  it("renders without crashing", () => {
    render(<App />);
    // The login page should be shown since isAuthenticated returns false
    expect(screen.getByTestId("login-page")).toBeInTheDocument();
  });

  it("shows login page at root route", () => {
    render(<App />);

    expect(screen.getByTestId("login-page")).toBeInTheDocument();
  });
});
