/** What a server keeps of a browser's push subscription: `PushSubscription.toJSON()`, checked. */
export interface WebPushSubscription {
  /** The push service's address for this browser, always https. */
  endpoint: string;
  /** When the push service will drop it, in milliseconds since 1970, or null when it said nothing. */
  expirationTime: number | null;
  keys: {
    /** The browser's ECDH public key: a 65-byte uncompressed P-256 point, base64url. */
    p256dh: string;
    /** The authentication secret, 16 bytes, base64url. */
    auth: string;
  };
}

export type SubscriptionCheck = { valid: true; subscription: WebPushSubscription } | { valid: false; reason: string };
