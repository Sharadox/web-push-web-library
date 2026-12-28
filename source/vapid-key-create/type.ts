/**
 * A VAPID key pair as text, the way it is stored (a credentials snapshot, an environment variable) and the way the
 * `web-push` package and most push tutorials write it.
 */
export interface VapidKeys {
  /** The uncompressed P-256 public point, 65 bytes, base64url: the `applicationServerKey` browsers subscribe with. */
  publicKey: string;
  /** The P-256 private scalar `d`, 32 bytes, base64url. A secret. */
  privateKey: string;
}
