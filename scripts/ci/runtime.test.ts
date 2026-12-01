import { expect, test } from "bun:test";
import { downloadReferenceArchive, referenceRuntimeTag } from "./runtime.ts";

test("reference asset location remains separate from the original binary version", () => {
  const pin = { repository: "rootform-dev/rootform", version: "0.1.0-pr.999.1" };
  expect(referenceRuntimeTag(pin)).toBe("v0.1.0-pr.999.1");
  expect(referenceRuntimeTag({ ...pin, release_tag: "verification-runtime-0.1.0-pr.999.1" })).toBe(
    "verification-runtime-0.1.0-pr.999.1",
  );
  for (const release_tag of ["v0.1.0", "verification-runtime-0.1.0-pr.999.2", "../fixture"])
    expect(() => referenceRuntimeTag({ ...pin, release_tag })).toThrow(
      "Invalid reference runtime identity",
    );
});

test("a published stable release is located by its own tag", () => {
  const pin = { repository: "rootform-dev/rootform", version: "0.2.0" };
  expect(referenceRuntimeTag(pin)).toBe("v0.2.0");
  for (const version of ["0.2", "v0.2.0", "0.2.0-rc.1", "01.2.0", "../0.2.0"])
    expect(() => referenceRuntimeTag({ ...pin, version })).toThrow(
      "Invalid reference runtime identity",
    );
});

test("the pinned runtime download retries transient HTTP failures", async () => {
  const requestedUrls: string[] = [];
  const url = "https://example.test/release.tar.gz";
  const bytes = await downloadReferenceArchive(url, async (requested) => {
    requestedUrls.push(requested);
    return requestedUrls.length === 1 ? new Response(null, { status: 504 }) : new Response("bytes");
  });
  expect(new TextDecoder().decode(bytes)).toBe("bytes");
  expect(requestedUrls).toEqual([url, url]);
});

test("the runtime download fails after at most three transient failures", async () => {
  let attempts = 0;
  await expect(
    downloadReferenceArchive("https://example.test/release.tar.gz", async () => {
      attempts++;
      return new Response(null, { status: 504 });
    }),
  ).rejects.toThrow("HTTP 504");
  expect(attempts).toBe(3);
});

test("a missing pinned archive fails without retry", async () => {
  let attempts = 0;
  await expect(
    downloadReferenceArchive("https://example.test/release.tar.gz", async () => {
      attempts++;
      return new Response(null, { status: 404 });
    }),
  ).rejects.toThrow("HTTP 404");
  expect(attempts).toBe(1);
});
