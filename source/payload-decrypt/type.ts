export interface PayloadDecryptOptions {
  /** The whole `aes128gcm` message: header, then the one record. */
  body: Uint8Array;
  /** The user agent's subscription keys, base64url: its ECDH key pair and the authentication secret. */
  keys: { publicKey: string; privateKey: string; authenticationSecret: string };
}
