export interface VapidTokenVerifyOptions {
  token: string;
  /** The sender's VAPID public key, base64url (the `k=` of its Authorization header). */
  publicKey: string;
  /** The time to check expiry against. Defaults to now. */
  now?: Date;
}
