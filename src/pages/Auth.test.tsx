import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import Auth from "./Auth";

const Home = () => <p>{useAuth().isGuest ? "home in demo" : "home"}</p>;

const open = (path: string) =>
  render(
    <HelmetProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/auth" element={<Auth />} />
            <Route path="/home" element={<Home />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </HelmetProvider>
  );

const loginServer = (google: boolean) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify({ external: { google, email: true } }), { status: 200 }))
  );

describe("sign-in page", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("offers the demo instead of a dead form when the login server is down", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    open("/auth");
    expect(await screen.findByText("Accounts are offline right now")).toBeTruthy();
    expect(screen.queryByLabelText("Email")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Try the demo" }));
    expect(await screen.findByText("home in demo")).toBeTruthy();
  });

  it("shows the Google button only when Google sign-in is switched on", async () => {
    loginServer(false);
    open("/auth");
    expect(await screen.findByLabelText("Email")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Continue with Google" })).toBeNull();
    cleanup();

    loginServer(true);
    open("/auth");
    expect(await screen.findByRole("button", { name: "Continue with Google" })).toBeTruthy();
  });

  it("explains a failed Google sign-in and never prints text from the URL", async () => {
    loginServer(true);
    open("/auth?signin=failed");
    expect(await screen.findByRole("alert")).toHaveProperty("textContent", "Google sign-in didn't finish. Please try again.");
    cleanup();

    open("/auth?signin=Call+this+number");
    await waitFor(() => expect(screen.getByLabelText("Email")).toBeTruthy());
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("explains an expired password reset link", async () => {
    loginServer(true);
    open("/auth?mode=reset");
    expect(await screen.findByText("This link has expired")).toBeTruthy();
  });
});
