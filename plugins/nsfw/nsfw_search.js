import { fetchBooru } from '../../lib/helpers/nsfwApi.js'
import { precios, mensajeCobro, mensajeSinDiamantes } from '../../lib/economy.js'
import { imagenConBotones } from '../../lib/helpers/media.js'

const esVideo = url => /\.(mp4|webm|gif)(\?|$)/i.test(url)

let handler = async (m, { conn, text, command, usedPrefix, user }) => {
  const cmd = command.toLowerCase()
  const query = text.trim()

  if (!query) {
    return m.reply(
      `🔞 _Escribe una etiqueta o categoría para buscar contenido +18._\n` +
      `_Ejemplo:_ *${usedPrefix + command} neko*\n` +
      `_Fuentes:_ \`buscarnsfw\`, \`yandere\`, \`konachan\`, \`danbooru\`, \`e621\``
    )
  }

  if (user.diamonds < precios.nsfw) {
    await m.reply(mensajeSinDiamantes(precios.nsfw, user, usedPrefix))
    return false
  }

  await m.espera('🔎')
  const tagFormatted = `${query.replace(/\s+/g, '_')} rating:explicit`
  const fuentes = cmd === 'yandere'
    ? ['yandere']
    : cmd === 'konachan'
      ? ['konachan']
      : cmd === 'danbooru'
        ? ['danbooru']
        : cmd === 'e621'
          ? ['e621']
          : ['danbooru', 'yandere', 'konachan']

  let urls = []
  let fuenteUsada = fuentes[0]
  for (const f of fuentes) {
    try {
      urls = await fetchBooru(f, tagFormatted, 25)
      if (!urls.length) urls = await fetchBooru(f, `${query.replace(/\s+/g, '_')} rating:questionable`, 25)
      if (urls.length) { fuenteUsada = f; break }
    } catch {}
  }

  if (!urls.length) {
    return m.reply(`_No encontré resultados +18 para *"${query}"* (usa etiquetas en inglés como \`neko\`, \`blonde_hair\`, \`maid\`)._`)
  }

  const pick = urls[Math.floor(Math.random() * urls.length)]
  const caption = `🔞 *Búsqueda +18:* ${query} (${fuenteUsada})\n${mensajeCobro(precios.nsfw, user.diamonds - precios.nsfw)}`

  try {
    if (esVideo(pick)) {
      await conn.sendMessage(m.chat, { video: { url: pick }, gifPlayback: true, caption }, { quoted: m })
    } else {
      await imagenConBotones(conn, m.chat, { url: pick }, caption, [['🔁 𝘖𝘛𝘙𝘈 🔁', `${usedPrefix + command} ${query}`]], m)
    }
    user.diamonds -= precios.nsfw
  } catch {
    await m.reply('_No se pudo enviar el archivo encontrado. No se te cobró nada._')
    return false
  }
}

handler.command = ['buscarnsfw', 'searchnsfw', 'hentaisearch', 'yandere', 'konachan', 'danbooru', 'e621']
handler.group = true
handler.nsfw = true
handler.registered = true
handler.adult = true

export default handler
