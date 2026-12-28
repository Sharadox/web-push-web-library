export interface PayloadEncryptOptions {
  /** The message: text (sent as UTF-8) or bytes, at most 3993 bytes. */
  payload: string | Uint8Array;
  /** The subscription's keys, base64url: `p256dh` (65 bytes) and `auth` (16 bytes). */
  keys: { p256dh: string; auth: string };
  /** Only for tests against fixed vectors: the 16-byte salt. Leave it out: a new random one is drawn. */
  salt?: Uint8Array;
  /**
   * Only for tests against fixed vectors: the application server's ECDH key pair, base64url. Leave it out: a new
   * one is made for every message, as RFC 8291 requires.
   */
  ephemeralKeys?: { publicKey: string; privateKey: string };
}
