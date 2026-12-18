import {
  fetchBooru, fetchRedgifs, fetchEporner, buscarPornhub,
  descargarVideoAdulto, fetchPixiv, gelbooruConfigurado
} from '../../lib/helpers/nsfwApi.js'
import { precios, mensajeCobro, mensajeSinDiamantes } from '../../lib/economy.js'
import { enviarMediaConBotones, videoConBotones } from '../../lib/helpers/media.js'

const HENTAI_SOURCES = ['rule34', 'yandere', 'konachan', 'xbooru', 'gelbooru']
const esUrl = s => /^https?:\/\//i.test(s || '')

let handler = async (m, { conn, text, command, usedPrefix, user }) => {
  const cmd = command.toLowerCase()
  const query = text.trim()

  if (!query) {
    return m.reply(
      `🔞 _Escribe una etiqueta, búsqueda o enlace +18._\n\n` +
      `🎨 *Hentai (sin mezclar con real):*\n` +
      `• *${usedPrefix}r34 <tag>* — Global hentai\n` +
      `• *${usedPrefix}r34gif <tag>* — GIFs/videos hentai\n` +
      `• *${usedPrefix}yandere <tag>* · *${usedPrefix}konachan <tag>* · *${usedPrefix}xbooru <tag>*\n` +
      `• *${usedPrefix}pixiv18 <texto>* — Pixiv +18\n\n` +
      `🎬 *Real y Videos (+18):*\n` +
      `• *${usedPrefix}real18 <texto>* — Fotos, GIFs y clips reales\n` +
      `• *${usedPrefix}realvid <texto>* — Videos cortos/GIFs reales\n` +
      `• *${usedPrefix}pornhub <búsqueda o link>* — Videos de Pornhub\n` +
      `• *${usedPrefix}eporner <búsqueda o link>* — Videos de Eporner\n` +
      `• *${usedPrefix}xxxvid <link>* — Descargar video adulto por URL`
    )
  }

  if (user.diamonds < precios.nsfw) {
    await m.reply(mensajeSinDiamantes(precios.nsfw, user, usedPrefix))
    return false
  }

  await m.espera('🔎')

  // 1) PORNHUB / EPORNER / XXXVID — Descarga real de video MP4 con botón
  if (['pornhub', 'ph', 'eporner', 'pornovid', 'xxxvid'].includes(cmd)) {
    let videoUrl = esUrl(query) ? query : null
    let titulo = 'Video +18'
    let duracion = ''
    let thumb = null

    if (!videoUrl) {
      if (cmd === 'xxxvid') {
        return m.reply(`_Pega un enlace válido de Pornhub, Eporner, RedGIFs o XVideos con *${usedPrefix}xxxvid <link>*._`)
      }
      if (cmd === 'pornhub' || cmd === 'ph') {
        const res = await buscarPornhub(query, 8)
        if (!res.length) return m.reply(`_No encontré videos en Pornhub para *"${query}"*._`)
        const v = res[Math.floor(Math.random() * res.length)]
        videoUrl = v.url
        titulo = v.title
        duracion = v.duration ? `${Math.floor(v.duration / 60)}m ${v.duration % 60}s` : ''
        thumb = v.thumbnail
      } else {
        const res = await fetchEporner(query, 10)
        if (!res.length) return m.reply(`_No encontré videos en Eporner para *"${query}"*._`)
        const v = res[Math.floor(Math.random() * res.length)]
        videoUrl = v.url
        titulo = v.title
        duracion = v.length_min ? `${v.length_min} min` : ''
        thumb = v.default_thumb?.src || v.thumbs?.[0]?.src
      }
    }

    const botones = esUrl(query) ? [] : [['🔁 𝘖𝘛𝘙𝘖 🔁', `${usedPrefix + command} ${query}`]]
    const capBase =
      `🎬🔞 *${titulo}*\n` +
      (duracion ? `⏱️ _Duración:_ ${duracion}\n` : '') +
      `🔗 ${videoUrl}\n\n` +
      mensajeCobro(precios.nsfw, user.diamonds - precios.nsfw)

    try {
      const mp4 = await descargarVideoAdulto(videoUrl, { maxMb: 55 })
      await videoConBotones(conn, m.chat, mp4, capBase, botones, m, { gifPlayback: false })
      user.diamonds -= precios.nsfw
      return true
    } catch (e) {
      // Si el video pesa >55MB o tarda demasiado, enviamos miniatura + enlace directo sin dejar al usuario sin respuesta
      if (thumb) {
        try {
          await enviarMediaConBotones(conn, m.chat, thumb, `${capBase}\n\n⚠️ _El video superó el límite de 55 MB para WhatsApp, usa el enlace directo._`, botones, m)
          user.diamonds -= precios.nsfw
          return true
        } catch {}
      }
      await m.reply(`_No pude descargar ese video (${e.message}). Intenta otra búsqueda más corta. No se te cobró nada._`)
      return false
    }
  }

  const tagBase = query.replace(/\s+/g, '_')
  let candidatos = []
  let headersExtra = {}
  let fuenteUsada = cmd
  let customCaption = null

  // 2) PIXIV +18
  if (cmd === 'pixiv18') {
    const res = await fetchPixiv(query, { r18: true })
    if (!res.length) return m.reply(`_No encontré resultados en Pixiv para *"${query}"*._`)
    const item = res[0]
    candidatos = [item.url]
    headersExtra = item.headers || {}
    fuenteUsada = 'pixiv'
    customCaption = `🎨🔞 *Pixiv:* ${item.title} (${item.author})\n`
  }

  // 3) CONTENIDO REAL (+18) — RedGIFs (fotos, GIFs y videos MP4)
  else if (['real18', 'buscarreal', 'redgifs', 'realvid'].includes(cmd)) {
    const tipo = cmd === 'realvid' ? 'video' : 'all'
    candidatos = await fetchRedgifs(query, { type: tipo, count: 25 })
    if (!candidatos.length && tipo === 'video') {
      candidatos = await fetchRedgifs(query, { type: 'all', count: 25 })
    }
    fuenteUsada = 'redgifs (real)'
  }

  // 4) HENTAI GIFs / VIDEOS ANIMADOS
  else if (['r34gif', 'hentaigif', 'r34vid'].includes(cmd)) {
    candidatos = await fetchBooru('rule34', `${tagBase} animated`, 30)
    if (!candidatos.length) {
      candidatos = await fetchBooru('rule34', `${tagBase} video`, 30)
    }
    candidatos = candidatos.filter(u => /\.(mp4|webm|gif)(\?|$)/i.test(u))
    fuenteUsada = 'rule34 (animado)'
  }

  // 5) FUENTES HENTAI INDIVIDUALES (sin mezclar)
  else if (['yandere', 'konachan', 'xbooru', 'gelbooru', 'danbooru'].includes(cmd)) {
    if (cmd === 'gelbooru' && !gelbooruConfigurado()) {
      return m.reply('_Gelbooru ahora exige `global.gelbooru = { user_id, api_key }` en config.js. Usa *' + usedPrefix + 'r34 ' + query + '* mientras tanto._')
    }
    fuenteUsada = cmd
    candidatos = await fetchBooru(cmd, `${tagBase} rating:explicit`, 25)
    if (!candidatos.length) candidatos = await fetchBooru(cmd, `${tagBase} rating:questionable`, 25)
    if (!candidatos.length) candidatos = await fetchBooru(cmd, tagBase, 25)
  }

  // 6) R34 GLOBAL HENTAI (engloba Rule34, Yandere, Konachan, Xbooru y Gelbooru si está configurado)
  else {
    for (const src of HENTAI_SOURCES) {
      let urls = await fetchBooru(src, `${tagBase} rating:explicit`, 25)
      if (!urls.length) urls = await fetchBooru(src, tagBase, 25)
      if (urls.length) {
        candidatos = urls
        fuenteUsada = src
        break
      }
    }
  }

  if (!candidatos.length) {
    return m.reply(`_No encontré resultados +18 para *"${query}"* en ${fuenteUsada}. Prueba con etiquetas en inglés (ej: \`neko\`, \`maid\`, \`latina\`)._`)
  }

  const ordenados = [...candidatos].sort(() => Math.random() - 0.5).slice(0, 4)
  const botones = [['🔁 𝘖𝘛𝘙𝘈 🔁', `${usedPrefix + command} ${query}`]]

  for (const url of ordenados) {
    const caption =
      (customCaption || `🔞 *Búsqueda +18:* ${query} (${fuenteUsada})\n`) +
      mensajeCobro(precios.nsfw, user.diamonds - precios.nsfw)
    try {
      await enviarMediaConBotones(conn, m.chat, url, caption, botones, m, { headers: headersExtra })
      user.diamonds -= precios.nsfw
      return true
    } catch {}
  }

  await m.reply('_No se pudo descargar un archivo válido de esa búsqueda. No se te cobró nada._')
  return false
}

handler.command = [
  // Búsqueda global hentai (r34)
  'r34', 'rule34', 'buscarnsfw', 'searchnsfw', 'hentaisearch', 'buscarhentai',
  // Hentai animado (GIFs / MP4)
  'r34gif', 'hentaigif', 'r34vid',
  // Boorus individuales
  'yandere', 'konachan', 'xbooru', 'gelbooru', 'danbooru',
  // Pixiv +18
  'pixiv18',
  // Búsqueda real (+18) separada
  'real18', 'buscarreal', 'redgifs', 'realvid',
  // Videos largos reales MP4
  'pornhub', 'ph', 'eporner', 'pornovid', 'xxxvid'
]
handler.group = true
handler.nsfw = true
handler.registered = true
handler.adult = true

export default handler
