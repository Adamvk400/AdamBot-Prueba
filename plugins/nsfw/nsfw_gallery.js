import { NSFW_EXTRA_CATEGORIES, obtenerListaNsfw } from '../../lib/helpers/nsfwApi.js'
import { categorias } from '../../lib/helpers/nsfw.js'
import { descargarMediaSegura, gifAMp4, normalizarMp4 } from '../../lib/helpers/media.js'
import { leerDatos, elegirSinRepetir } from '../../lib/simple.js'
import { precios, mensajeCobro } from '../../lib/economy.js'

const sleep = ms => new Promise(r => setTimeout(r, ms))

let handler = async (m, { conn, args, command, usedPrefix, user }) => {
  const cat = (args[0] || '').toLowerCase()
  const cantidad = Math.min(5, Math.max(2, Number(args[1]) || 3))

  const jsonCats = categorias()
  const esJson = Boolean(jsonCats[cat])
  const esApi = Boolean(NSFW_EXTRA_CATEGORIES[cat])

  if (!cat || (!esJson && !esApi)) {
    const lista = [...new Set([...Object.keys(NSFW_EXTRA_CATEGORIES), ...Object.keys(jsonCats)])].sort().slice(0, 35)
    return m.reply(
      `🔞 _Uso: *${usedPrefix + command} <categoría> [cantidad 2-5]*_\n` +
      `_Ejemplo: *${usedPrefix + command} hentai 3*_\n\n` +
      `_Categorías:_ ${lista.join(', ')}`
    )
  }

  const costoTotal = precios.nsfw * cantidad
  if (user.diamonds < costoTotal) {
    return m.reply(`_Necesitas *${costoTotal}* 💎 para una galería de ${cantidad} archivos (tienes ${user.diamonds} 💎)._`)
  }

  await m.espera('🔞')
  let poolApi = esApi ? await obtenerListaNsfw(cat) : []
  let enviados = 0

  for (let i = 0; i < cantidad; i++) {
    let url = null
    if (esApi) {
      if (poolApi.length > 1) {
        const idx = Math.floor(Math.random() * poolApi.length)
        url = poolApi.splice(idx, 1)[0]
      } else {
        const fresh = await obtenerListaNsfw(cat)
        url = fresh[Math.floor(Math.random() * fresh.length)] || null
      }
    } else {
      const links = leerDatos(`nsfw/${jsonCats[cat]}`, [])
      if (links.length) url = elegirSinRepetir(`${jsonCats[cat]}:${m.chat}`, links)
    }
    if (!url) continue

    try {
      const { buffer, contentType } = await descargarMediaSegura(url)
      const esGif = /gif/.test(contentType) || /\.gif(\?|$)/i.test(url)
      const esWebm = /webm/.test(contentType) || /\.webm(\?|$)/i.test(url)
      const esMp4 = /mp4|video/.test(contentType) || /\.(mp4|m4v)(\?|$)/i.test(url)
      const caption = i === 0 ? `🔞 *Galería ${cat}* (${cantidad} elementos)` : undefined

      if (esGif || esWebm) {
        const mp4 = await gifAMp4(buffer, esWebm ? 'webm' : 'gif')
        await conn.sendMessage(m.chat, { video: mp4, mimetype: 'video/mp4', gifPlayback: true, caption }, { quoted: m })
      } else if (esMp4) {
        const mp4 = await normalizarMp4(buffer)
        await conn.sendMessage(m.chat, { video: mp4, mimetype: 'video/mp4', caption }, { quoted: m })
      } else {
        await conn.sendMessage(m.chat, { image: buffer, caption }, { quoted: m })
      }
      enviados++
      await sleep(700)
    } catch {}
  }

  if (!enviados) return m.reply('_No se pudieron descargar archivos válidos de esa categoría. No se te cobró nada._')
  const cobro = enviados * precios.nsfw
  user.diamonds = Math.max(0, user.diamonds - cobro)
  return m.reply(mensajeCobro(cobro, user.diamonds))
}

handler.command = ['galeria18', 'pack18']
handler.group = true
handler.nsfw = true
handler.registered = true
handler.adult = true

export default handler
