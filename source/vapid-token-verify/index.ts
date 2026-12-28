import { decodeBytes } from "@sharadox/web-push-web-library/byte-decode";
import type { VapidClaims } from "@sharadox/web-push-web-library/vapid-token-create/type";
import type { VapidTokenVerifyOptions } from "@sharadox/web-push-web-library/vapid-token-verify/type";

const decodeJson = (part: string): unknown => JSON.parse(new TextDecoder().decode(decodeBytes(part)));
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

/**
 * Checks a VAPID token the way a push service does: an ES256 JWT whose signature matches the public key, with string
 * `aud` and `sub` and an `exp` still ahead. Gives its claims, or throws saying what is wrong. For tests and for
 * anything that receives VAPID tokens.
 *
 * @example
 * import { verifyVapidToken } from "@sharadox/web-push-web-library/vapid-token-verify";
 * const { aud, sub } = await verifyVapidToken({ token, publicKey });
 */
export async function verifyVapidToken({
  token,
  publicKey,
  now = new Date(),
}: VapidTokenVerifyOptions): Promise<VapidClaims> {
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("the VAPID token is not a JWT");
  const [header, claims, signature] = parts as [string, string, string];
  const decodedHeader = decodeJson(header);
  if (!isRecord(decodedHeader) || decodedHeader.alg !== "ES256") throw new Error("the VAPID token is not ES256");
  const key = await crypto.subtle.importKey(
    "raw",
    decodeBytes(publicKey),
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["verify"],
  );
  const valid = await crypto.subtle.verify(
    { name: "ECDSA", hash: "SHA-256" },
    key,
    decodeBytes(signature),
    new TextEncoder().encode(`${header}.${claims}`),
  );
  if (!valid) throw new Error("the VAPID token's signature is wrong");
  const decoded = decodeJson(claims);
  if (
    !isRecord(decoded) ||
    typeof decoded.aud !== "string" ||
    typeof decoded.exp !== "number" ||
    typeof decoded.sub !== "string"
  )
    throw new Error("the VAPID token's claims are not aud, exp and sub");
  if (decoded.exp <= Math.floor(now.getTime() / 1000)) throw new Error("the VAPID token has expired");
  return { aud: decoded.aud, exp: decoded.exp, sub: decoded.sub };
}
