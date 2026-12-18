import { fetchPixiv } from '../../lib/helpers/nsfwApi.js'
import { enviarMediaConBotones } from '../../lib/helpers/media.js'

let handler = async (m, { conn, text, command, usedPrefix }) => {
  const query = text.trim()
  if (!query) {
    return m.reply(`🎨 _Escribe qué ilustración buscar en Pixiv, ej: *${usedPrefix + command} miku*_`)
  }

  await m.espera('🎨')
  const res = await fetchPixiv(query, { r18: false })
  if (!res.length) return m.reply(`_No encontré ilustraciones en Pixiv para *"${query}"*._`)

  const item = res[0]
  const caption = `🎨 *Pixiv:* ${item.title}\n👤 *Artista:* ${item.author}`
  try {
    await enviarMediaConBotones(
      conn,
      m.chat,
      item.url,
      caption,
      [['🔁 𝘖𝘛𝘙𝘈 🔁', `${usedPrefix + command} ${query}`]],
      m,
      { headers: item.headers || {} }
    )
  } catch {
    await m.reply('_No pude descargar esa ilustración de Pixiv, inténtalo de nuevo._')
    return false
  }
}

handler.command = ['pixiv']

export default handler
