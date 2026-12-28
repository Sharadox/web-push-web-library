export interface P256PrivateKeyImportOptions {
  /** The uncompressed public point, 65 bytes. */
  publicKey: Uint8Array;
  /** The private scalar `d`, 32 bytes. */
  privateKey: Uint8Array;
  /** `{ name: "ECDSA", namedCurve: "P-256" }` to sign, `{ name: "ECDH", namedCurve: "P-256" }` to agree a secret. */
  algorithm: EcKeyImportParams;
  usages: KeyUsage[];
}
