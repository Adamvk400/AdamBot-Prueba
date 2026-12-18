import { getJson } from '../../lib/helpers/http.js'
import { descargar, publicacion, bloqueoYoutube, avisoBloqueo, avisoPrivado } from '../../lib/helpers/ytdlp.js'
import { normalizarMp4 } from '../../lib/helpers/media.js'
import { precios, siHayTexto } from '../../lib/economy.js'

const MAX_ZIP_BYTES = 100 * 1024 * 1024
const UA = 'AdamBot/3.0'

function parseGitHubUrl(input) {
  const clean = String(input || '').trim().replace(/\.git$/i, '')
  const mUrl = clean.match(/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)(?:\/tree\/([^/\s?#]+))?/i)
  if (mUrl) return { owner: mUrl[1], repo: mUrl[2], branch: mUrl[3] || null }
  const mShort = clean.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/)
  if (mShort) return { owner: mShort[1], repo: mShort[2], branch: null }
  return null
}

async function bajarGithubZip(conn, m, input, usedPrefix, command) {
  const parsed = parseGitHubUrl(input)
  if (!parsed) {
    return m.reply(
      `📦 _Uso: *${usedPrefix + command} <url_de_github o usuario/repo>*_\n` +
      `_Ejemplo:_ *${usedPrefix + command} https://github.com/WhiskeySockets/Baileys*`
    )
  }

  await m.espera('📦')
  const { owner, repo } = parsed
  let info = null
  try {
    info = await getJson(`https://api.github.com/repos/${owner}/${repo}`, {
      headers: { 'User-Agent': UA, Accept: 'application/vnd.github+json' },
      timeout: 12_000
    })
  } catch (e) {
    if (/HTTP 404/.test(e.message)) {
      return m.reply(`❌ _No encontré el repositorio *${owner}/${repo}* (puede ser privado o no existir)._`)
    }
  }

  const branch = parsed.branch || info?.default_branch || 'main'
  const zipUrls = [
    `https://github.com/${owner}/${repo}/archive/refs/heads/${encodeURIComponent(branch)}.zip`,
    `https://api.github.com/repos/${owner}/${repo}/zipball/${encodeURIComponent(branch)}`
  ]

  let zipBuf = null
  for (const url of zipUrls) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': UA },
        redirect: 'follow',
        signal: AbortSignal.timeout(60_000)
      })
      if (!res.ok) continue
      const len = Number(res.headers.get('content-length') || 0)
      if (len > MAX_ZIP_BYTES) return m.reply('_El repositorio pesa más de 100 MB._ 📦')
      const buf = Buffer.from(await res.arrayBuffer())
      if (buf.length > 100 && buf.length <= MAX_ZIP_BYTES) {
        zipBuf = buf
        break
      }
    } catch {}
  }

  if (!zipBuf) return m.reply('❌ _No se pudo descargar el archivo ZIP del repositorio._')

  const sizeMb = (zipBuf.length / (1024 * 1024)).toFixed(2)
  const caption = [
    `📦 *GitHub:* ${owner}/${repo} (${branch})`,
    info?.description ? `📝 _${info.description.slice(0, 140)}_` : null,
    info ? `⭐ ${info.stargazers_count ?? 0} | 🍴 ${info.forks_count ?? 0} | 💻 ${info.language || 'N/A'}` : null,
    `💾 _Tamaño:_ ${sizeMb} MB`
  ].filter(Boolean).join('\n')

  return conn.sendMessage(m.chat, {
    document: zipBuf,
    mimetype: 'application/zip',
    fileName: `${repo}-${branch}.zip`,
    caption
  }, { quoted: m })
}

let handler = async (m, { conn, args, text, command, usedPrefix }) => {
  const cmd = command.toLowerCase()
  const input = (args[0] || text || '').trim()

  if (['gitclone', 'github', 'gitzip', 'repogit'].includes(cmd)) {
    return bajarGithubZip(conn, m, input, usedPrefix, command)
  }

  // Descargador universal por enlace (.dl / .descargar / .linkdl)
  if (!/^https?:\/\/\S+/i.test(input)) {
    return m.reply(
      `⬇️ _Pega cualquier enlace compatible con *${usedPrefix + command} <link>*._\n\n` +
      `*Soporta:* YouTube, TikTok, Instagram, Twitter/X, Facebook, Pinterest, SoundCloud y GitHub (ZIP).\n` +
      `_También puedes usar los comandos directos:_ *${usedPrefix}play2*, *${usedPrefix}tt*, *${usedPrefix}ig*, *${usedPrefix}x*, *${usedPrefix}fb*, *${usedPrefix}pin*, *${usedPrefix}sc*, *${usedPrefix}mf*, *${usedPrefix}gitclone*.`
    )
  }

  if (/github\.com\//i.test(input)) {
    return bajarGithubZip(conn, m, input, usedPrefix, command)
  }

  await m.espera('⬇️')
  try {
    if (/instagram\.com|twitter\.com|x\.com/i.test(input)) {
      const items = await publicacion(input, { maximo: 6 })
      for (const { video, buffer } of items) {
        if (video) {
          const mp4 = await normalizarMp4(buffer)
          await conn.sendMessage(m.chat, { video: mp4, mimetype: 'video/mp4' }, { quoted: m })
        } else {
          await conn.sendMessage(m.chat, { image: buffer }, { quoted: m })
        }
      }
      return
    }

    const tipo = /youtube\.com|youtu\.be/i.test(input) ? 'videoYoutube' : 'video'
    const [{ buffer, info }] = await descargar(input, tipo)
    const mp4 = await normalizarMp4(buffer)
    await conn.sendMessage(m.chat, {
      video: mp4,
      mimetype: 'video/mp4',
      caption: info?.title ? `🎬 *${info.title}*` : undefined
    }, { quoted: m })
  } catch (e) {
    console.error('❌ dl:', e.message)
    if (e.bloqueo || bloqueoYoutube(e.message)) return m.reply(avisoBloqueo)
    if (e.privado) return m.reply(avisoPrivado('esa plataforma'))
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = ['gitclone', 'github', 'gitzip', 'repogit', 'dl', 'descargar', 'linkdl']
handler.descarga = true
handler.diamonds = (m, { args, command }) =>
  ['gitclone', 'github', 'gitzip', 'repogit'].includes(command.toLowerCase()) ? 0 : siHayTexto(precios.descarga)(m, { text: args[0] })

export default handler
