import "server-only";
import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import { request } from "node:https";
import type { LookupFunction } from "node:net";
import ipaddr from "ipaddr.js";

/*
 * Fetching a writer's link on the server (import from a link): the page
 * and its photos. The server can reach places a browser can't, so every
 * address is checked: HTTPS only, and only ordinary public addresses
 * (never this machine, a private network, a cloud's metadata service, or
 * any of those written another way). The check happens as the connection
 * is made, on the very address it connects to, so a name can't answer one
 * way for the check and another for the fetch. Each redirect is checked
 * again; there's a size cap and a time limit.
 */

/** Is this an ordinary public address? IPv4 written as IPv6 is judged as
 * IPv4; every special range (loopback, private, link-local, shared,
 * reserved, NAT64, 6to4, Teredo, multicast…) is refused. */
export function isPublicIp(ip: string): boolean {
  if (!ipaddr.isValid(ip)) return false;
  let address = ipaddr.parse(ip);
  if (
    address.kind() === "ipv6" &&
    (address as ipaddr.IPv6).isIPv4MappedAddress()
  ) {
    address = (address as ipaddr.IPv6).toIPv4Address();
  }
  return address.range() === "unicast";
}

/** Resolve a name, refusing it unless every address is public. The
 * connection then uses these addresses: checked and connected are one. */
const safeLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error, "", 0);
    const list = addresses as LookupAddress[];
    if (!list.length || !list.every((a) => isPublicIp(a.address))) {
      return callback(new Error("blocked address"), "", 0);
    }
    if (options.all) {
      (callback as unknown as (e: null, a: LookupAddress[]) => void)(
        null,
        list
      );
    } else callback(null, list[0].address, list[0].family);
  });
};

/** Is this address one the server may fetch at all: HTTPS, the default
 * port, not a name for this machine, and (when it's an IP) a public one? */
function allowedUrl(url: URL): boolean {
  if (url.protocol !== "https:" || (url.port && url.port !== "443")) {
    return false;
  }
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost")) return false;
  return ipaddr.isValid(host) ? isPublicIp(host) : true;
}

export type RemoteResult =
  | { ok: true; bytes: Buffer; type: string; url: URL }
  | { ok: false; status: number | "blocked" | "too-big" | "failed"; url?: URL };

/** One request: the status, where a redirect points, or the body (up to
 * `maxBytes`). Responses not read are closed at once. */
function once(
  url: URL,
  accept: string,
  maxBytes: number,
  signal: AbortSignal
): Promise<
  | { kind: "redirect"; location: string }
  | { kind: "body"; bytes: Buffer; type: string }
  | { kind: "status"; status: number | "too-big" }
> {
  return new Promise((resolve, reject) => {
    const req = request(
      url,
      {
        method: "GET",
        lookup: safeLookup,
        signal,
        headers: { accept, "user-agent": "Storymotion import" },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const location = res.headers.location;
        if (status >= 300 && status < 400 && location) {
          res.resume();
          res.destroy();
          return resolve({ kind: "redirect", location });
        }
        if (status < 200 || status >= 300) {
          res.destroy();
          return resolve({ kind: "status", status });
        }
        if (Number(res.headers["content-length"] ?? 0) > maxBytes) {
          res.destroy();
          return resolve({ kind: "status", status: "too-big" });
        }
        const parts: Buffer[] = [];
        let size = 0;
        res.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > maxBytes) {
            res.destroy();
            resolve({ kind: "status", status: "too-big" });
            return;
          }
          parts.push(chunk);
        });
        res.on("end", () =>
          resolve({
            kind: "body",
            bytes: Buffer.concat(parts),
            type: String(res.headers["content-type"] ?? "").toLowerCase(),
          })
        );
        res.on("error", reject);
      }
    );
    req.on("error", reject);
    req.end();
  });
}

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
  for (let hop = 0; hop < 5; hop++) {
    if (!allow(url) || !allowedUrl(url)) {
      return { ok: false, status: "blocked", url };
    }
    let result: Awaited<ReturnType<typeof once>>;
    try {
      result = await once(url, accept, maxBytes, signal);
    } catch (error) {
      const blocked =
        error instanceof Error && error.message === "blocked address";
      return { ok: false, status: blocked ? "blocked" : "failed", url };
    }
    if (result.kind === "redirect") {
      url = new URL(result.location, url);
      continue;
    }
    if (result.kind === "status") {
      return { ok: false, status: result.status, url };
    }
    return { ok: true, bytes: result.bytes, type: result.type, url };
  }
  return { ok: false, status: "failed", url };
}
