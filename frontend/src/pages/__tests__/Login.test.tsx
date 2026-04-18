import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Login from "../Login";
import { renderWithProviders } from "@/test/test-utils";

// Mock auth
vi.mock("@/lib/auth", () => ({
  login: vi.fn(),
}));

// Mock useNavigate
const mockNavigate = vi.fn();
vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

import { login } from "@/lib/auth";

describe("Login Page", () => {
  beforeEach(() => {
    vi.mocked(login).mockReset();
    mockNavigate.mockReset();
  });

  it("renders login form", () => {
    renderWithProviders(<Login />);

    expect(screen.getByText("SYNC-CALL")).toBeInTheDocument();
    expect(screen.getByLabelText("Username")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(screen.getByText("Sign In")).toBeInTheDocument();
  });

  it("renders description text", () => {
    renderWithProviders(<Login />);

    expect(screen.getByText("Enter your credentials to access your account")).toBeInTheDocument();
  });

  it("has required attribute on inputs", () => {
    renderWithProviders(<Login />);

    expect(screen.getByLabelText("Username")).toBeRequired();
    expect(screen.getByLabelText("Password")).toBeRequired();
  });

  it("toggles password visibility", async () => {
    renderWithProviders(<Login />);

    const passwordInput = screen.getByLabelText("Password");
    expect(passwordInput).toHaveAttribute("type", "password");

    // Find and click the show password button
    const toggleButton = passwordInput.parentElement!.querySelector("button")!;
    await userEvent.click(toggleButton);

    expect(passwordInput).toHaveAttribute("type", "text");

    await userEvent.click(toggleButton);
    expect(passwordInput).toHaveAttribute("type", "password");
  });

  it("updates input values on change", async () => {
    renderWithProviders(<Login />);

    const usernameInput = screen.getByLabelText("Username");
    const passwordInput = screen.getByLabelText("Password");

    await userEvent.type(usernameInput, "admin");
    await userEvent.type(passwordInput, "password123");

    expect(usernameInput).toHaveValue("admin");
    expect(passwordInput).toHaveValue("password123");
  });

  it("calls login with credentials on form submit", async () => {
    vi.mocked(login).mockResolvedValueOnce({
      access_token: "token",
      refresh_token: "refresh",
      refresh_expires_in: 86400,
      token_type: "Bearer",
      user: { id: 1, username: "admin", name: "Admin", active: true, permissions: ["/dashboard"], roles: ["ADMIN"], createdOn: null },
      expires_in: 3600,
    });

    renderWithProviders(<Login />);

    await userEvent.type(screen.getByLabelText("Username"), "admin");
    await userEvent.type(screen.getByLabelText("Password"), "pass123");
    await userEvent.click(screen.getByText("Sign In"));

    await waitFor(() => {
      expect(login).toHaveBeenCalledWith({ username: "admin", password: "pass123" });
    });
  });

  it("navigates to /dashboard on successful login", async () => {
    vi.mocked(login).mockResolvedValueOnce({
      access_token: "token",
      refresh_token: "refresh",
      refresh_expires_in: 86400,
      token_type: "Bearer",
      user: { id: 1, username: "admin", name: "Admin", active: true, permissions: [], roles: [], createdOn: null },
      expires_in: 3600,
    });

    renderWithProviders(<Login />);

    await userEvent.type(screen.getByLabelText("Username"), "admin");
    await userEvent.type(screen.getByLabelText("Password"), "pass123");
    await userEvent.click(screen.getByText("Sign In"));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith("/dashboard");
    });
  });

  it("shows loading state during login", async () => {
    // Create a login that never resolves during the test
    vi.mocked(login).mockImplementation(
      () => new Promise(() => {}) // Never resolves
    );

    renderWithProviders(<Login />);

    await userEvent.type(screen.getByLabelText("Username"), "admin");
    await userEvent.type(screen.getByLabelText("Password"), "pass");
    await userEvent.click(screen.getByText("Sign In"));

    await waitFor(() => {
      expect(screen.getByText("Signing in...")).toBeInTheDocument();
    });
  });

  it("shows forgot password link", () => {
    renderWithProviders(<Login />);

    expect(screen.getByText("Forgot password?")).toBeInTheDocument();
  });

  it("shows sign up link", () => {
    renderWithProviders(<Login />);

    expect(screen.getByText("Sign up")).toBeInTheDocument();
  });
});
