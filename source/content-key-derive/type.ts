export interface ContentKeyDeriveOptions {
  /** The ECDH secret between the user agent's and the application server's keys. */
  sharedSecret: Uint8Array<ArrayBuffer>;
  /** The subscription's `auth`, 16 bytes. */
  authenticationSecret: Uint8Array<ArrayBuffer>;
  /** The subscription's `p256dh`, the uncompressed point. */
  userAgentPublicKey: Uint8Array<ArrayBuffer>;
  /** The application server's one-time ECDH public key, the uncompressed point. */
  applicationServerPublicKey: Uint8Array<ArrayBuffer>;
  /** The message's salt, 16 bytes. */
  salt: Uint8Array<ArrayBuffer>;
}

export interface ContentKey {
  /** The content encryption key (CEK), for AES-128-GCM. */
  key: CryptoKey;
  /** The nonce of the message's only record, 12 bytes. */
  nonce: Uint8Array<ArrayBuffer>;
}
