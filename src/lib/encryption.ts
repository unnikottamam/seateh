import { createCipheriv, createDecipheriv, randomBytes, timingSafeEqual } from 'crypto'

const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 12

function getKey(): Buffer {
    const hex = process.env.FIELD_ENCRYPTION_KEY
    if (!hex || hex.length !== 64) {
        throw new Error('FIELD_ENCRYPTION_KEY must be a 64-char hex string. Generate: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"')
    }
    return Buffer.from(hex, 'hex')
}

/** Encrypts plaintext → "<iv_hex>:<authTag_hex>:<ciphertext_base64>" */
export function encrypt(plaintext: string): string {
    const iv = randomBytes(IV_LENGTH)
    const cipher = createCipheriv(ALGORITHM, getKey(), iv)
    const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
    const tag = cipher.getAuthTag()
    return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('base64')}`
}

/** Decrypts payload produced by encrypt(). Throws if tampered. */
export function decrypt(payload: string): string {
    const parts = payload.split(':')
    if (parts.length !== 3) throw new Error('Invalid encrypted payload format')
    const [ivHex, tagHex, ciphertextB64] = parts
    const decipher = createDecipheriv(ALGORITHM, getKey(), Buffer.from(ivHex, 'hex'))
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'))
    return Buffer.concat([decipher.update(Buffer.from(ciphertextB64, 'base64')), decipher.final()]).toString('utf8')
}

/** Timing-safe string comparison to prevent timing attacks on OTP codes. */
export function safeCompare(a: string, b: string): boolean {
    if (a.length !== b.length) return false
    try {
        return timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'))
    } catch {
        return false
    }
}
