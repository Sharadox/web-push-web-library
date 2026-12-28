import type { VapidKeyPair } from "@sharadox/web-push-web-library/vapid-key-import/type";

export interface VapidTokenCreateOptions {
  /** The push service: a subscription's endpoint, or its origin. Only the origin goes in the token (`aud`). */
  audience: string;
  /** Who the push service can reach about this sender (`sub`): a `mailto:` or `https:` address. */
  subject: string;
  keys: VapidKeyPair;
  /** Seconds until the token expires, 1 to 86400 (RFC 8292's 24 hours). Defaults to 12 hours. */
  lifetime?: number;
  /** The time it is signed at. Defaults to now. */
  now?: Date;
}

/** A VAPID token's claims (RFC 8292, Section 2). */
export interface VapidClaims {
  /** The push service's origin. */
  aud: string;
  /** When the token expires, in seconds since 1970. */
  exp: number;
  /** The sender's contact, `mailto:` or `https:`. */
  sub: string;
}
