import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, ApiError } from "./api";
import { makeApplicant } from "@/test/applicant";

const reply = (status: number, body: unknown = {}) => new Response(JSON.stringify(body), { status });

describe("api", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  it("returns the applicant", async () => {
    fetchMock.mockResolvedValue(reply(200, makeApplicant()));
    expect((await api.searchByEmail("ada+1@gmail.com")).apex_score).toBe(82);
    expect(fetchMock.mock.calls[0][0]).toBe("https://api.test/api/search?email=ada%2B1%40gmail.com");
  });

  it("tries again while the server wakes up", async () => {
    fetchMock
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(reply(502))
      .mockResolvedValueOnce(reply(200, makeApplicant()));
    const result = api.searchByEmail("ada@gmail.com");
    await vi.runAllTimersAsync();
    expect((await result).name.first).toBe("Ada");
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("gives up after three tries with a clear message", async () => {
    fetchMock.mockImplementation(async () => reply(503));
    const result = api.searchByEmail("ada@gmail.com").catch((error) => error);
    await vi.runAllTimersAsync();
    expect(await result).toMatchObject({ name: "ApiError", status: 503, message: expect.stringContaining("didn't respond") });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("stops waiting for a server that never answers", async () => {
    fetchMock.mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => init?.signal?.addEventListener("abort", () => reject(new DOMException("", "AbortError"))))
    );
    const result = api.searchByEmail("ada@gmail.com").catch((error) => error);
    await vi.runAllTimersAsync();
    expect(await result).toBeInstanceOf(ApiError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("passes on the reason when a search is refused, without retrying", async () => {
    fetchMock.mockResolvedValue(reply(400, { detail: "Only gmail.com is accepted." }));
    await expect(api.searchByEmail("a@b.co")).rejects.toMatchObject({ status: 400, message: "Only gmail.com is accepted." });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("returns null for an unknown applicant", async () => {
    fetchMock.mockResolvedValue(reply(404, { detail: "Applicant not found" }));
    expect(await api.getApplicant("missing")).toBeNull();
  });
});
