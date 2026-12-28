/** VAPID keys ready to sign with: what `importVapidKeys` gives and what signing and sending take. */
export interface VapidKeyPair {
  /** The ECDSA P-256 private key, usable only to sign, never extractable. */
  privateKey: CryptoKey;
  /** The public key as base64url, sent beside every token (`k=`). */
  publicKey: string;
}
