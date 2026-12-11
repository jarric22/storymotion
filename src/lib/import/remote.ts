import "server-only";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

/*
 * Fetching a writer's link on the server (import from a link): the page
 * and its photos. The server can reach places a browser can't, so every
 * address is checked first: HTTPS only, a public address (never this
 * machine, a private network or a cloud's metadata service), each redirect
 * checked again, a size cap and a time limit.
 */

/** Is this IP on the public internet (not loopback, private, link-local,
 * shared, multicast or reserved)? */
function isPublicIp(ip: string): boolean {
  if (isIP(ip) === 4) {
    const [a, b] = ip.split(".").map(Number);
    return !(
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224
    );
  }
  const v6 = ip.toLowerCase();
  // An IPv4 address written as IPv6.
  const mapped = v6.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return isPublicIp(mapped[1]);
  return !(
    v6 === "::" ||
    v6 === "::1" ||
    v6.startsWith("fc") ||
    v6.startsWith("fd") ||
    v6.startsWith("fe8") ||
    v6.startsWith("fe9") ||
    v6.startsWith("fea") ||
    v6.startsWith("feb") ||
    v6.startsWith("ff")
  );
}

/** Can the server fetch this address: HTTPS on the default port, to a
 * host whose every address is public? */
export async function isSafeUrl(url: URL): Promise<boolean> {
  if (url.protocol !== "https:" || (url.port && url.port !== "443")) {
    return false;
  }
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (isIP(host)) return isPublicIp(host);
  if (host === "localhost" || host.endsWith(".localhost")) return false;
  try {
    const addresses = await lookup(host, { all: true });
    return (
      addresses.length > 0 && addresses.every((a) => isPublicIp(a.address))
    );
  } catch {
    return false;
  }
}

export type RemoteResult =
  | { ok: true; bytes: Buffer; type: string; url: URL }
  | { ok: false; status: number | "blocked" | "too-big" | "failed"; url?: URL };

/**
 * Fetch an address, following up to four redirects by hand so every hop
 * is checked (`allow`, and a public address). Reads at most `maxBytes`.
 */
export async function fetchRemote(
  start: URL,
  {
    allow,
    maxBytes,
    timeoutMs,
    accept,
  }: {
    allow: (url: URL) => boolean;
    maxBytes: number;
    timeoutMs: number;
    accept: string;
  }
): Promise<RemoteResult> {
  const signal = AbortSignal.timeout(timeoutMs);
  let url = start;
  try {
    for (let hop = 0; hop < 5; hop++) {
      if (!allow(url) || !(await isSafeUrl(url))) {
        return { ok: false, status: "blocked", url };
      }
      const res = await fetch(url, {
        redirect: "manual",
        signal,
        headers: { accept, "user-agent": "Storymotion import" },
      });
      const location = res.headers.get("location");
      if (res.status >= 300 && res.status < 400 && location) {
        url = new URL(location, url);
        continue;
      }
      if (!res.ok || !res.body) return { ok: false, status: res.status, url };
      const declared = Number(res.headers.get("content-length") ?? 0);
      if (declared > maxBytes) return { ok: false, status: "too-big", url };
      // Read up to the cap, whatever the server claimed.
      const reader = res.body.getReader();
      const parts: Uint8Array[] = [];
      let size = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > maxBytes) {
          await reader.cancel();
          return { ok: false, status: "too-big", url };
        }
        parts.push(value);
      }
      return {
        ok: true,
        bytes: Buffer.concat(parts),
        type: (res.headers.get("content-type") ?? "").toLowerCase(),
        url,
      };
    }
    return { ok: false, status: "failed", url };
  } catch {
    return { ok: false, status: "failed", url };
  }
}
