import fs from 'fs'
import os from 'os'
import path from 'path'
import sharp from 'sharp'
import { execFile } from 'child_process'
import { promisify } from 'util'

const run = promisify(execFile)
const maxMb = 80

const esImg = x => x && (/^image\//.test(x.mimetype || '') || x.mtype === 'stickerMessage')
const esVid = x => x && (x.mtype === 'videoMessage' || (x.mtype === 'documentMessage' && /^video\//.test(x.mimetype || '')))
const esAudio = x => x && (['audioMessage', 'videoMessage'].includes(x.mtype) || (x.mtype === 'documentMessage' && /^(audio|video)\//.test(x.mimetype || '')))

let handler = async (m, { conn, command, usedPrefix }) => {
  const cmd = command.toLowerCase()
  const q = m.quoted || m

  // --- CONVERSIÓN DE IMÁGENES ---
  if (['apng', 'ajpg', 'awebp'].includes(cmd)) {
    const src = esImg(m) ? m : esImg(m.quoted) ? m.quoted : null
    if (!src) return m.reply(`_Responde o manda una imagen/sticker con *${usedPrefix + command}*._ 🖼️`)
    await m.espera('🖼️')
    const buf = await src.download()
    if (cmd === 'apng') {
      const png = await sharp(buf).png().toBuffer()
      return conn.sendMessage(m.chat, { document: png, mimetype: 'image/png', fileName: 'imagen.png' }, { quoted: m })
    }
    if (cmd === 'ajpg') {
      const jpg = await sharp(buf).flatten({ background: '#ffffff' }).jpeg({ quality: 92 }).toBuffer()
      return conn.sendMessage(m.chat, { image: jpg }, { quoted: m })
    }
    if (cmd === 'awebp') {
      const webp = await sharp(buf).webp({ quality: 90 }).toBuffer()
      return conn.sendMessage(m.chat, { document: webp, mimetype: 'image/webp', fileName: 'imagen.webp' }, { quoted: m })
    }
  }

  // --- VIDEO -> GIF (WhatsApp gifPlayback) ---
  if (cmd === 'togif' || cmd === 'agif') {
    const src = esVid(m) ? m : esVid(m.quoted) ? m.quoted : null
    if (!src) return m.reply(`_Responde o manda un video corto con *${usedPrefix + command}* para convertirlo en GIF._ 🎞️`)
    await m.espera('🎞️')
    const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'conv-'))
    try {
      const buf = await src.download()
      if (buf.length > maxMb * 1024 * 1024) return m.reply(`_El archivo no puede superar ${maxMb} MB._`)
      const inp = path.join(dir, 'in.mp4')
      const out = path.join(dir, 'out.mp4')
      await fs.promises.writeFile(inp, buf)
      await run('ffmpeg', ['-y', '-i', inp, '-t', '12', '-an', '-vf', 'scale=480:-2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { timeout: 120_000, windowsHide: true })
      return conn.sendMessage(m.chat, { video: await fs.promises.readFile(out), gifPlayback: true }, { quoted: m })
    } finally {
      await fs.promises.rm(dir, { recursive: true, force: true })
    }
  }

  // --- COMPRIMIR VIDEO ---
  if (cmd === 'comprimir') {
    const src = esVid(m) ? m : esVid(m.quoted) ? m.quoted : esImg(m) ? m : esImg(m.quoted) ? m.quoted : null
    if (!src) return m.reply(`_Responde o manda una imagen o video con *${usedPrefix + command}* para comprimirlo._ 📦`)
    await m.espera('📦')
    if (esImg(src)) {
      const buf = await src.download()
      const comp = await sharp(buf).resize(1024, 1024, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 60 }).toBuffer()
      return conn.sendMessage(m.chat, { image: comp, caption: `📦 _Comprimida a ${(comp.length / 1024).toFixed(1)} KB_` }, { quoted: m })
    }
    const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'conv-'))
    try {
      const buf = await src.download()
      const inp = path.join(dir, 'in.mp4')
      const out = path.join(dir, 'out.mp4')
      await fs.promises.writeFile(inp, buf)
      await run('ffmpeg', ['-y', '-i', inp, '-vf', 'scale=640:-2', '-c:v', 'libx264', '-crf', '30', '-preset', 'veryfast', '-c:a', 'aac', '-b:a', '96k', out], { timeout: 180_000, windowsHide: true })
      const outBuf = await fs.promises.readFile(out)
      return conn.sendMessage(m.chat, { video: outBuf, caption: `📦 _Comprimido a ${(outBuf.length / (1024 * 1024)).toFixed(2)} MB_` }, { quoted: m })
    } finally {
      await fs.promises.rm(dir, { recursive: true, force: true })
    }
  }

  // --- CONVERSIÓN DE AUDIO (tovn/aptt, toogg, towav) ---
  if (['tovn', 'aptt', 'toogg', 'towav'].includes(cmd)) {
    const src = esAudio(m) ? m : esAudio(q) ? q : null
    if (!src) return m.reply(`_Responde a un audio o video con *${usedPrefix + command}*._ 🎧`)
    await m.espera('🎧')
    const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'conv-'))
    try {
      const buf = await src.download()
      if (buf.length > maxMb * 1024 * 1024) return m.reply(`_El archivo no puede superar ${maxMb} MB._`)
      const inp = path.join(dir, 'in')
      await fs.promises.writeFile(inp, buf)

      if (cmd === 'towav') {
        const out = path.join(dir, 'audio.wav')
        await run('ffmpeg', ['-y', '-i', inp, '-vn', '-acodec', 'pcm_s16le', '-ar', '44100', out], { timeout: 120_000, windowsHide: true })
        return conn.sendMessage(m.chat, { document: await fs.promises.readFile(out), mimetype: 'audio/wav', fileName: 'audio.wav' }, { quoted: m })
      }

      const out = path.join(dir, 'audio.ogg')
      await run('ffmpeg', ['-y', '-i', inp, '-vn', '-c:a', 'libopus', '-b:a', '64k', '-ac', '1', '-ar', '48000', out], { timeout: 120_000, windowsHide: true })
      const outBuf = await fs.promises.readFile(out)
      return conn.sendMessage(m.chat, {
        audio: outBuf,
        mimetype: 'audio/ogg; codecs=opus',
        ptt: cmd === 'tovn' || cmd === 'aptt'
      }, { quoted: m })
    } finally {
      await fs.promises.rm(dir, { recursive: true, force: true })
    }
  }
}

handler.command = ['apng', 'ajpg', 'awebp', 'togif', 'agif', 'comprimir', 'tovn', 'aptt', 'toogg', 'towav']

export default handler
