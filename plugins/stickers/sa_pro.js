import fs from 'fs'
import os from 'os'
import path from 'path'
import crypto from 'crypto'
import { execFile } from 'child_process'
import { promisify } from 'util'
import { createSticker, autorSticker, enviarStickerAudio, textToSticker, maxSegundos } from '../../lib/sticker.js'
import { vozGoogle } from '../../lib/helpers/vozGoogle.js'

const run = promisify(execFile)

const filtrosAudio = {
  bass: 'equalizer=f=94:width_type=o:width=2:g=20,alimiter=limit=0.95',
  nightcore: 'aresample=44100,asetrate=44100*1.25,aresample=44100,atempo=1.06',
  deep: 'aresample=44100,asetrate=44100*0.75,aresample=44100,atempo=1.33',
  robot: "afftfilt=real='hypot(re,im)*sin(0)':imag='hypot(re,im)*cos(0)':win_size=512:overlap=0.75",
  echo: 'aecho=0.8:0.9:1000:0.3',
  fast: 'atempo=1.5',
  slow: 'atempo=0.75',
  demon: 'aresample=44100,asetrate=44100*0.58,aresample=44100,atempo=1.25,volume=1.8',
  squirrel: 'aresample=44100,asetrate=44100*1.55,aresample=44100,atempo=0.85'
}

const esImgOSticker = x => x && (x.mtype === 'stickerMessage' || /^image\//.test(x.mimetype || ''))
const esVideo = x => x && x.mtype === 'videoMessage'
const esAudio = x => x && ['audioMessage', 'videoMessage'].includes(x.mtype)

async function aplicarFiltroAudio(buffer, filtro) {
  const id = crypto.randomUUID()
  const inp = path.join(os.tmpdir(), `${id}.in`)
  const out = path.join(os.tmpdir(), `${id}.mp3`)
  await fs.promises.writeFile(inp, buffer)
  try {
    await run('ffmpeg', ['-y', '-i', inp, '-vn', '-t', String(maxSegundos), '-af', filtro, '-c:a', 'libmp3lame', '-b:a', '128k', out], { timeout: 60_000, windowsHide: true })
    return await fs.promises.readFile(out)
  } finally {
    fs.promises.rm(inp, { force: true })
    fs.promises.rm(out, { force: true })
  }
}

let handler = async (m, { conn, args, text, command, usedPrefix, user }) => {
  const cmd = command.toLowerCase()

  // Sticker con voz TTS (imagen/sticker citado o texto directo)
  if (cmd === 'savoz') {
    const texto = text.trim() || (m.quoted?.text || '').trim()
    if (!texto) {
      return m.reply(`_Escribe un texto (y opcionalmente responde a una imagen/sticker) para crear un sticker con voz._\n_Ej: *${usedPrefix}savoz Hola grupo!*_`)
    }
    if (texto.length > 120) return m.reply('_El texto no puede superar los 120 caracteres._')

    await m.espera('🎙️')
    const src = esImgOSticker(m) ? m : esImgOSticker(m.quoted) ? m.quoted : null
    const webp = src
      ? (src.mtype === 'stickerMessage' ? await src.download() : await createSticker(await src.download(), autorSticker(m, user)))
      : await textToSticker(texto.slice(0, 50), autorSticker(m, user))
    const animado = src?.mtype === 'stickerMessage' ? !!src.msg?.isAnimated : false
    const mp3 = await vozGoogle(texto, 'es')
    return enviarStickerAudio(conn, m.chat, webp, mp3, { animado, quoted: m })
  }

  // Sticker con efecto de audio (responde a video con sonido o audio)
  if (cmd === 'saefecto') {
    const ef = (args[0] || '').toLowerCase()
    const filtro = filtrosAudio[ef]
    if (!filtro) {
      return m.reply(`_Elige un efecto válido: *${Object.keys(filtrosAudio).join(', ')}*_\n_Responde a un video (con sonido) o a un audio/nota de voz._`)
    }
    const q = esAudio(m.quoted) ? m.quoted : esAudio(m) ? m : null
    if (!q) return m.reply(`_Responde a un video o audio con *${usedPrefix}saefecto ${ef}*._`)

    await m.espera('🔊')
    const raw = await q.download()
    const audioEf = await aplicarFiltroAudio(raw, filtro)
    let webp, animado = false
    if (esVideo(q)) {
      webp = await createSticker(raw, { isVideo: true, ...autorSticker(m, user) })
      animado = true
    } else if (esImgOSticker(m)) {
      webp = await createSticker(await m.download(), autorSticker(m, user))
    } else {
      webp = await textToSticker(ef.toUpperCase(), { animado: true, ...autorSticker(m, user) })
      animado = true
    }
    return enviarStickerAudio(conn, m.chat, webp, audioEf, { animado, quoted: m })
  }

  // Sticker con audio + pack personalizado
  if (cmd === 'sapack') {
    const q = esVideo(m.quoted) ? m.quoted : esVideo(m) ? m : null
    if (!q) return m.reply(`_Responde a un video con sonido usando *${usedPrefix}sapack NombrePack | Autor*._`)
    const [pack, author] = text.split('|').map(s => s.trim())
    if (!pack) return m.reply(`_Uso: *${usedPrefix}sapack Pack | Autor*_`)
    await m.espera('🔊')
    const raw = await q.download()
    const webp = await createSticker(raw, { isVideo: true, packname: pack, author: author || '' })
    return enviarStickerAudio(conn, m.chat, webp, raw, { animado: true, quoted: m })
  }
}

handler.command = ['savoz', 'saefecto', 'sapack']

export default handler
