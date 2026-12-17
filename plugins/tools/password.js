import { randomInt } from 'crypto'

const LOWER = 'abcdefghijklmnopqrstuvwxyz'
const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const DIGITS = '0123456789'
const SYMBOLS = '!@#$%^&*()-_=+[]{}?'

function generarPassword(length, { symbols = true, numbers = true, upper = true } = {}) {
  let pool = LOWER
  const required = [LOWER[randomInt(LOWER.length)]]
  if (upper) { pool += UPPER; required.push(UPPER[randomInt(UPPER.length)]) }
  if (numbers) { pool += DIGITS; required.push(DIGITS[randomInt(DIGITS.length)]) }
  if (symbols) { pool += SYMBOLS; required.push(SYMBOLS[randomInt(SYMBOLS.length)]) }

  const chars = [...required]
  while (chars.length < length) {
    chars.push(pool[randomInt(pool.length)])
  }
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars.join('')
}

let handler = async (m, { args }) => {
  let len = Number(args.find(a => /^\d+$/.test(a))) || 16
  if (len < 6) len = 6
  if (len > 64) len = 64

  const flags = args.map(a => a.toLowerCase())
  const symbols = !flags.includes('nosimbolos') && !flags.includes('simple')
  const numbers = !flags.includes('sinnumeros')
  const pass = generarPassword(len, { symbols, numbers, upper: true })

  return m.reply(
    `🔐 *Contraseña generada (${len} caracteres):*\n\n\`${pass}\`\n\n` +
    `_Opciones: \`nosimbolos\` | \`simple\` | longitud (6-64)_`
  )
}

handler.command = ['pass', 'password', 'contraseña', 'genpass']

export default handler
