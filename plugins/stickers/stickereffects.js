import sharp from 'sharp'
import { addExif, autorSticker, cajaSticker } from '../../lib/sticker.js'

const esImg = x => x && (/^image\//.test(x.mimetype || '') || x.mtype === 'stickerMessage')

const coloresMarco = {
  rojo: '#ef4444', azul: '#3b82f6', verde: '#22c55e', amarillo: '#eab308',
  morado: '#a855f7', rosa: '#ec4899', blanco: '#ffffff', negro: '#000000',
  dorado: '#f59e0b'
}

const transparente = { r: 0, g: 0, b: 0, alpha: 0 }

let handler = async (m, { conn, args, command, usedPrefix, user }) => {
  const cmd = command.toLowerCase()
  const src = esImg(m) ? m : esImg(m.quoted) ? m.quoted : null
  if (!src) {
    return m.reply(`_Responde a un sticker o manda una imagen con *${usedPrefix + command}*._ 🧩`)
  }

  await m.espera('🎨')
  const raw = await src.download()
  const base = sharp(raw).resize(512, 512, { fit: 'contain', background: transparente }).png()
  let out

  if (cmd === 'scirculo' || cmd === 'sround') {
    const sq = await sharp(raw).resize(512, 512, { fit: 'cover' }).png().toBuffer()
    const mask = Buffer.from('<svg width="512" height="512"><circle cx="256" cy="256" r="250" fill="#fff"/></svg>')
    out = await sharp(sq).composite([{ input: mask, blend: 'dest-in' }]).webp({ quality: 85 }).toBuffer()
  } else if (cmd === 'sgris' || cmd === 'sbyn') {
    out = await base.grayscale().webp({ quality: 85 }).toBuffer()
  } else if (cmd === 'sinvertir' || cmd === 'snegativo') {
    out = await base.negate({ alpha: false }).webp({ quality: 85 }).toBuffer()
  } else if (cmd === 'ssepia') {
    out = await base.recomb([
      [0.393, 0.769, 0.189],
      [0.349, 0.686, 0.168],
      [0.272, 0.534, 0.131]
    ]).webp({ quality: 85 }).toBuffer()
  } else if (cmd === 'sborroso' || cmd === 'sblur') {
    out = await base.blur(8).webp({ quality: 85 }).toBuffer()
  } else if (cmd === 'sespejo' || cmd === 'sflip') {
    out = await base.flop().webp({ quality: 85 }).toBuffer()
  } else if (cmd === 'srotar') {
    const deg = Number(args[0]) || 90
    out = await sharp(raw).rotate(deg, { background: transparente }).resize(512, 512, { fit: 'contain', background: transparente }).webp({ quality: 85 }).toBuffer()
  } else if (cmd === 'spixel') {
    const small = await sharp(raw).resize(48, 48, { fit: 'contain', background: transparente }).png().toBuffer()
    out = await sharp(small).resize(512, 512, { kernel: sharp.kernel.nearest }).webp({ quality: 85 }).toBuffer()
  } else if (cmd === 'smarco') {
    const colorArg = (args[0] || 'dorado').toLowerCase()
    const color = coloresMarco[colorArg] || (/^#[0-9a-f]{6}$/i.test(colorArg) ? colorArg : '#f59e0b')
    const inner = await sharp(raw).resize(464, 464, { fit: 'contain', background: transparente }).png().toBuffer()
    const frame = Buffer.from(
      `<svg width="512" height="512"><rect x="8" y="8" width="496" height="496" rx="36" fill="none" stroke="${color}" stroke-width="24"/></svg>`
    )
    out = await sharp({ create: { width: 512, height: 512, channels: 4, background: transparente } })
      .composite([{ input: inner, gravity: 'center' }, { input: frame }])
      .webp({ quality: 85 })
      .toBuffer()
  }

  const sticker = addExif(out, cajaSticker(autorSticker(m, user)))
  return conn.sendMessage(m.chat, { sticker }, { quoted: m })
}

handler.command = [
  'scirculo', 'sround',
  'sgris', 'sbyn',
  'sinvertir', 'snegativo',
  'ssepia',
  'sborroso', 'sblur',
  'sespejo', 'sflip',
  'srotar',
  'spixel',
  'smarco'
]

export default handler
