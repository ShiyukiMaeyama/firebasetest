import * as crypto from 'crypto'

export function md5(plainText: string) {
  return crypto.createHash('md5').update(plainText).digest('hex')
}
