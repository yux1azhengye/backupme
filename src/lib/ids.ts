import { randomBytes } from 'node:crypto';

function base36(bytes: number): string {
  return randomBytes(bytes).toString('hex');
}

/** 用于分享链接 /p/{publicId}，短一些。 */
export function genPublicId(): string {
  return base36(8); // 16 hex chars
}

/** 创建者私密密钥，长一些、难猜。 */
export function genCreatorToken(): string {
  return base36(24); // 48 hex chars
}
