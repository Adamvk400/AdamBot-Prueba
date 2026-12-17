import sharp from 'sharp'
import { createSticker, addExif, autorSticker, cajaSticker, esAnimado } from '../../lib/sticker.js'
import { getBuffer } from '../../lib/helpers/http.js'

const isMedia = x => x && (/^(image|video)\//.test(x.mimetype || '') || x.mtype === 'stickerMessage')

const palette = {
  rojo: ['#7f1d1d', '#ffffff'],
  azul: ['#1e3a8a', '#ffffff'],
  verde: ['#14532d', '#ffffff'],
  morado: ['#4c1d95', '#ffffff'],
  rosa: ['#831843', '#ffffff'],
  negro: ['#09090b', '#fafafa'],
  blanco: ['#ffffff', '#111827'],
  dorado: ['#78350f', '#fde68a']
}

const escXml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]))

const toCodePoint = emoji => [...emoji]
  .map(c => c.codePointAt(0).toString(16))
  .filter(cp => cp !== 'fe0f')
  .join('-')

async function fetchEmojiKitchen(e1, e2) {
  const fechas = ['20240219', '20231113', '20230803', '20220823', '20210831', '20201001']
  const u1 = 'u' + toCodePoint(e1).replace(/-/g, '-u')
  const u2 = 'u' + toCodePoint(e2).replace(/-/g, '-u')
  for (const f of fechas) {
    for (const url of [
      `https://www.gstatic.com/android/keyboard/emojikitchen/${f}/${u1}/${u1}_${u2}.png`,
      `https://www.gstatic.com/android/keyboard/emojikitchen/${f}/${u2}/${u2}_${u1}.png`
    ]) {
      try {
        return await getBuffer(url, { timeout: 6000 })
      } catch {}
    }
  }
  return null
}

let handler = async (m, { conn, args, text, command, usedPrefix, user }) => {
  const cmd = command.toLowerCase()

  if (cmd === 'scustom') {
    const src = isMedia(m) ? m : isMedia(m.quoted) ? m.quoted : null
    if (!src) return m.reply(`_Manda o responde a una imagen, video o sticker con *${usedPrefix}scustom Pack | Autor*._`)
    const [pack, author] = text.split('|').map(s => s.trim())
    if (!pack) return m.reply(`_Uso: *${usedPrefix}scustom NombrePack | Autor*_`)
    await m.espera('🧩')
    const buf = await src.download()
    const isVideo = (src.mimetype || '').startsWith('video/')
    const sticker = src.mtype === 'stickerMessage'
      ? addExif(buf, pack, author || '')
      : await createSticker(buf, { isVideo, packname: pack, author: author || '' })
    return conn.sendMessage(m.chat, { sticker, isAnimated: esAnimado(sticker) }, { quoted: m })
  }

  if (cmd === 'stexto' || cmd === 'cttp') {
    const partes = text.split('|').map(s => s.trim())
    let bg = '#1e1b4b', fg = '#ffffff', msgText = text.trim()
    if (partes.length >= 2 && partes[0]) {
      const c = partes[0].toLowerCase()
      if (palette[c]) { [bg, fg] = palette[c] }
      else if (/^#[0-9a-f]{6}$/i.test(c)) { bg = c }
      msgText = partes.slice(1).join(' | ').trim()
    }
    if (!msgText) {
      return m.reply(`_Uso: *${usedPrefix + command} rojo | Tu texto* (colores: ${Object.keys(palette).join(', ')})_`)
    }
    const palabras = msgText.slice(0, 90).split(/\s+/)
    const lineas = []
    let cur = ''
    for (const w of palabras) {
      if ((cur + ' ' + w).trim().length > 14) { if (cur) lineas.push(cur); cur = w }
      else cur = (cur + ' ' + w).trim()
    }
    if (cur) lineas.push(cur)
    const size = lineas.length <= 2 ? 64 : lineas.length <= 4 ? 48 : 36
    const alto = size * 1.2
    const y0 = 256 - (alto * lineas.length) / 2 + size * 0.85
    const tspans = lineas.map((l, i) => `<tspan x="256" y="${(y0 + i * alto).toFixed(1)}">${escXml(l)}</tspan>`).join('')
    const svg = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">` +
      `<rect width="512" height="512" rx="48" fill="${bg}"/>` +
      `<text text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="bold" font-size="${size}" fill="${fg}">${tspans}</text></svg>`
    )
    const webp = await sharp(svg).webp({ quality: 90 }).toBuffer()
    const sticker = addExif(webp, cajaSticker(autorSticker(m, user)))
    return conn.sendMessage(m.chat, { sticker }, { quoted: m })
  }

  if (cmd === 'semoji') {
    const emoji = (args[0] || '').trim()
    if (!emoji) return m.reply(`_Escribe un emoji, ej: *${usedPrefix}semoji 😎*_`)
    await m.espera('✨')
    const cp = toCodePoint(emoji)
    try {
      const png = await getBuffer(`https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/${cp}.png`, { timeout: 8000 })
      const webp = await sharp(png).resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 90 }).toBuffer()
      return conn.sendMessage(m.chat, { sticker: addExif(webp, cajaSticker(autorSticker(m, user))) }, { quoted: m })
    } catch {
      return m.reply('_No pude convertir ese emoji. Prueba con un emoji estándar._')
    }
  }

  if (cmd === 'emojimix') {
    const clean = text.replace(/\+/g, ' ').trim()
    const segs = [...new Intl.Segmenter('es', { granularity: 'grapheme' }).segment(clean)]
      .map(s => s.segment.trim())
      .filter(Boolean)
    if (segs.length < 2) return m.reply(`_Escribe dos emojis para combinar, ej: *${usedPrefix}emojimix 😂 🔥*_`)
    await m.espera('🧪')
    const png = await fetchEmojiKitchen(segs[0], segs[1])
    if (!png) return m.reply('_Esa combinación de emojis no está disponible en Emoji Kitchen._ 😅')
    const sticker = await createSticker(png, { ...autorSticker(m, user) })
    return conn.sendMessage(m.chat, { sticker }, { quoted: m })
  }
}

handler.command = ['scustom', 'stexto', 'cttp', 'semoji', 'emojimix']

export default handler
