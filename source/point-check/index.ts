/** The size of an uncompressed P-256 point (X9.62): the byte 0x04, then x and y, 32 bytes each. */
export const UNCOMPRESSED_POINT_SIZE = 65;

/**
 * Whether bytes have the form of an uncompressed P-256 point, the form Web Push uses for every public key (a
 * subscription's `p256dh`, a VAPID public key). Whether the point is on the curve is WebCrypto's to check when it
 * imports it.
 *
 * @example
 * isUncompressedPoint(decodeBytes(subscription.keys.p256dh)); // true
 */
export function isUncompressedPoint(bytes: Uint8Array): boolean {
  return bytes.length === UNCOMPRESSED_POINT_SIZE && bytes[0] === 4;
}
