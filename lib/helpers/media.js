import fs from 'fs'
import os from 'os'
import path from 'path'
import sharp from 'sharp'
import crypto, { randomBytes } from 'crypto'
import { execFile } from 'child_process'
import { promisify } from 'util'
import { fileURLToPath } from 'url'
import { prepareWAMessageMedia, generateWAMessageFromContent } from '@whiskeysockets/baileys'
import { addExif } from '../sticker.js'
import { nombreDe } from '../simple.js'
import { getBuffer, subirArchivo } from './http.js'

const runExec = promisify(execFile)
const ffmpegWin = 'C:\\Users\\adamf\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.1-full_build\\bin\\ffmpeg.exe'
const ffprobeWin = 'C:\\Users\\adamf\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.1-full_build\\bin\\ffprobe.exe'
const ffmpegBin = fs.existsSync(ffmpegWin) ? ffmpegWin : 'ffmpeg'
const ffprobeBin = fs.existsSync(ffprobeWin) ? ffprobeWin : 'ffprobe'
const browserUA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36'

const sleep = ms => new Promise(r => setTimeout(r, ms))
const gifsDir = fileURLToPath(new URL('../../media/gifs/casino/', import.meta.url))
const stickersDir = fileURLToPath(new URL('../../storage/stickers/', import.meta.url))
const stickerCache = new Map()

export const gifsActivos = chat => global.db?.data?.chats?.[chat]?.gifs !== false

export async function enEspera(m, user) {
  const falta = 5000 - (Date.now() - (user.ultimaApuesta || 0))
  if (falta > 0) {
    await m.reply(`_Espera *${Math.ceil(falta / 1000)}s* para volver a jugar._ ⏳`)
    return true
  }
  user.ultimaApuesta = Date.now()
  return false
}

const nodoBiz = () => ({
  tag: 'biz',
  attrs: { actual_actors: '2', host_storage: '2', privacy_mode_ts: String(Math.floor(Date.now() / 1000)) },
  content: [
    { tag: 'interactive', attrs: { type: 'native_flow', v: '1' }, content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }] },
    { tag: 'quality_control', attrs: { decision_id: randomBytes(20).toString('hex'), source_type: 'third_party' }, content: [{ tag: 'decision_source', attrs: { value: 'df' } }] }
  ]
})

export async function imagenConBotones(sock, chat, imagen, texto, botones, quoted) {
  const media = await prepareWAMessageMedia({ image: imagen }, { upload: sock.waUploadToServer })
  const msg = generateWAMessageFromContent(chat, {
    viewOnceMessage: {
      message: {
        messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
        interactiveMessage: {
          body: { text: texto || '⠀' },
          header: { hasMediaAttachment: true, imageMessage: media.imageMessage },
          nativeFlowMessage: {
            buttons: botones.map(([nombre, id]) => ({ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: nombre, id }) }))
          }
        }
      }
    }
  }, { userJid: sock.user.id, quoted })
  await sock.relayMessage(chat, msg.message, { messageId: msg.key.id, additionalNodes: [nodoBiz()] })
  return msg
}

export async function videoConBotones(sock, chat, video, texto, botones, quoted, { gifPlayback = false } = {}) {
  const hint = botones?.length
    ? `\n\n_🔁 Repetir:_ *${botones[0][1]}*`
    : ''
  return sock.sendMessage(
    chat,
    { video, mimetype: 'video/mp4', gifPlayback, caption: `${texto || ''}${hint}`.trim() },
    { quoted }
  )
}

export async function descargarMediaSegura(url, { headers = {}, timeout = 25_000, maxBytes = 45 * 1024 * 1024 } = {}) {
  const res = await fetch(url, {
    headers: { 'User-Agent': browserUA, ...headers },
    signal: AbortSignal.timeout(timeout)
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)

  const ct = (res.headers.get('content-type') || '').toLowerCase()
  if (/text\/html|application\/json|application\/xml|text\/plain/.test(ct)) {
    throw new Error(`Tipo no multimedia (${ct})`)
  }
  const len = Number(res.headers.get('content-length') || 0)
  if (len > maxBytes) throw new Error(`Archivo demasiado grande (${(len / (1024 * 1024)).toFixed(1)} MB)`)

  const buffer = Buffer.from(await res.arrayBuffer())
  if (!buffer.length || buffer.length < 256) throw new Error('Archivo vacío')
  if (buffer.length > maxBytes) throw new Error(`Archivo demasiado grande (${(buffer.length / (1024 * 1024)).toFixed(1)} MB)`)
  return { buffer, contentType: ct }
}

export async function gifAMp4(buffer, ext = 'gif') {
  const id = crypto.randomUUID()
  const inp = path.join(os.tmpdir(), `${id}.${ext}`)
  const out = path.join(os.tmpdir(), `${id}.mp4`)
  await fs.promises.writeFile(inp, buffer)
  try {
    await runExec(ffmpegBin, [
      '-y', '-i', inp,
      '-movflags', '+faststart',
      '-pix_fmt', 'yuv420p',
      '-profile:v', 'baseline', '-level', '3.0',
      '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2,fps=20',
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '26',
      '-an', out
    ], { timeout: 90_000, windowsHide: true })
    return await fs.promises.readFile(out)
  } finally {
    fs.promises.rm(inp, { force: true }).catch(() => {})
    fs.promises.rm(out, { force: true }).catch(() => {})
  }
}

export async function normalizarMp4(buffer) {
  const id = crypto.randomUUID()
  const inp = path.join(os.tmpdir(), `${id}-in.mp4`)
  const out = path.join(os.tmpdir(), `${id}-out.mp4`)
  await fs.promises.writeFile(inp, buffer)
  try {
    const { stdout } = await runExec(ffprobeBin, [
      '-v', 'error', '-select_streams', 'v:0',
      '-show_entries', 'stream=codec_name,pix_fmt',
      '-of', 'csv=p=0', inp
    ], { timeout: 15_000, windowsHide: true }).catch(() => ({ stdout: '' }))
    const [codec = '', pix = ''] = stdout.trim().split(',')
    if (codec === 'h264' && pix === 'yuv420p') return buffer

    await runExec(ffmpegBin, [
      '-y', '-i', inp,
      '-c:v', 'libx264', '-profile:v', 'main', '-level', '3.1', '-pix_fmt', 'yuv420p',
      '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2',
      '-c:a', 'aac', '-b:a', '128k',
      '-movflags', '+faststart', '-preset', 'veryfast', '-crf', '26',
      out
    ], { timeout: 120_000, windowsHide: true })
    return await fs.promises.readFile(out)
  } finally {
    fs.promises.rm(inp, { force: true }).catch(() => {})
    fs.promises.rm(out, { force: true }).catch(() => {})
  }
}

export async function enviarMediaConBotones(sock, chat, url, texto, botones, quoted, { headers = {}, maxBytes = 45 * 1024 * 1024 } = {}) {
  const { buffer, contentType } = await descargarMediaSegura(url, { headers, maxBytes })
  const esGif = /gif/.test(contentType) || /\.gif(\?|$)/i.test(url)
  const esWebm = /webm/.test(contentType) || /\.webm(\?|$)/i.test(url)
  const esMp4 = /mp4|video/.test(contentType) || /\.(mp4|m4v)(\?|$)/i.test(url)

  if (esGif || esWebm) {
    const mp4 = await gifAMp4(buffer, esWebm ? 'webm' : 'gif')
    return videoConBotones(sock, chat, mp4, texto, botones, quoted, { gifPlayback: true })
  }
  if (esMp4) {
    const mp4 = await normalizarMp4(buffer)
    return videoConBotones(sock, chat, mp4, texto, botones, quoted, { gifPlayback: false })
  }
  return imagenConBotones(sock, chat, buffer, texto, botones, quoted)
}

export async function sendMedias(sock, chat, medias, quoted) {
  for (const [i, media] of medias.entries()) {
    await sock.sendMessage(
      chat,
      { [media.type]: { url: media.url }, ...(media.caption ? { caption: media.caption } : {}) },
      { quoted }
    )
    if (i < medias.length - 1) await sleep(700)
  }
}

export async function sendGif(sock, chat, name, caption, quoted, extra = {}) {
  if (!gifsActivos(chat)) return false
  const file = path.join(gifsDir, `${name}.mp4`)
  if (!fs.existsSync(file)) return false

  try {
    await sock.sendMessage(
      chat,
      { video: { url: file }, gifPlayback: true, ...(caption ? { caption } : {}), ...extra },
      { quoted }
    )
    return true
  } catch (e) {
    console.error(`❌ No se pudo enviar el gif ${name}:`, e.message)
    return false
  }
}

export async function sendSticker(sock, chat, name, quoted) {
  if (!gifsActivos(chat)) return false
  const file = path.join(stickersDir, `${name}.webp`)
  if (!fs.existsSync(file)) return false

  try {
    if (!stickerCache.has(name)) stickerCache.set(name, addExif(fs.readFileSync(file)))
    await sock.sendMessage(chat, { sticker: stickerCache.get(name) }, { quoted })
    return true
  } catch (e) {
    console.error(`❌ No se pudo enviar el sticker ${name}:`, e.message)
    return false
  }
}

export async function sendResult(sock, m, name, texto, { sticker = false, wait = 2500, mentions, fallback } = {}) {
  const enviado = (sticker && await sendSticker(sock, m.chat, name, m)) ||
                  await sendGif(sock, m.chat, name, '', m)

  if (enviado) await sleep(wait)
  return m.reply(enviado ? texto : (fallback ?? texto), mentions ? { mentions } : {})
}

export const esImagen = x => x && (/^image\//.test(x.mimetype || '') || x.mtype === 'stickerMessage')

const tiempoReciente = 3 * 60_000
const recientes = new Map()

export function guardarReciente(m) {
  const ahora = Date.now()
  for (const [clave, r] of recientes) if (ahora - r.hora > tiempoReciente) recientes.delete(clave)
  recientes.set(`${m.chat}|${m.sender}`, { msg: m, hora: ahora })
}

function imagenReciente(m) {
  const r = recientes.get(`${m.chat}|${m.sender}`)
  return r && Date.now() - r.hora <= tiempoReciente ? r.msg : null
}

async function fotoPerfil(conn, jids) {
  for (const jid of [...new Set(jids.filter(Boolean))]) {
    try { return await getBuffer(await conn.profilePictureUrl(jid, 'image')) } catch {}
  }
  return null
}

export const perfilDe = (conn, m, jid) => fotoPerfil(conn, [jid, m.pn(jid), jid === m.sender && m.key.participant, jid === m.sender && m.key.participantAlt])

export async function bufferFoto(conn, m, objetivo, mencionado, lado = 512) {
  const src = esImagen(m) ? m : esImagen(m.quoted) ? m.quoted : !mencionado ? imagenReciente(m) : null
  const buffer = src ? await src.download() : await perfilDe(conn, m, objetivo)
  if (!buffer) return null
  return sharp(buffer).resize(lado, lado, { fit: 'inside', withoutEnlargement: true }).png().toBuffer()
}

export async function linkFoto(conn, m, objetivo, mencionado) {
  const png = await bufferFoto(conn, m, objetivo, mencionado)
  if (!png) return null
  return (await subirArchivo(png, 'foto.png', 'image/png')).url
}

export const comoArchivo = png => ({ buffer: png, mime: 'image/png', nombre: 'foto.png' })

export async function sinFoto(conn, m, objetivo, usedPrefix, command) {
  const who = m.pn(objetivo)
  const quien = objetivo === m.sender ? 'tu foto de perfil' : `la foto de perfil de *${nombreDe(conn, m, who) || who.split('@')[0]}*`
  await m.reply(`- _No pude ver ${quien}, puede que esté oculta._ 🙈\n- _Manda una imagen con *${usedPrefix + command}* o responde a una imagen._`)
  return false
}
