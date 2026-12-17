import { NSFW_EXTRA_CATEGORIES, obtenerMediaNsfw } from '../../lib/helpers/nsfwApi.js'
import { categorias } from '../../lib/helpers/nsfw.js'
import { leerDatos, elegirSinRepetir } from '../../lib/simple.js'
import { precios, mensajeCobro } from '../../lib/economy.js'

const sleep = ms => new Promise(r => setTimeout(r, ms))
const esVideo = url => /\.(mp4|webm|gif)(\?|$)/i.test(url)

let handler = async (m, { conn, args, command, usedPrefix, user }) => {
  const cat = (args[0] || '').toLowerCase()
  const cantidad = Math.min(5, Math.max(2, Number(args[1]) || 3))

  const jsonCats = categorias()
  const esJson = Boolean(jsonCats[cat])
  const esApi = Boolean(NSFW_EXTRA_CATEGORIES[cat])

  if (!cat || (!esJson && !esApi)) {
    const lista = [...new Set([...Object.keys(NSFW_EXTRA_CATEGORIES), ...Object.keys(jsonCats)])].sort().slice(0, 30)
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
  let enviados = 0
  for (let i = 0; i < cantidad; i++) {
    let url = null
    if (esApi) {
      url = await obtenerMediaNsfw(cat)
    } else {
      const links = leerDatos(`nsfw/${jsonCats[cat]}`, [])
      if (links.length) url = elegirSinRepetir(`${jsonCats[cat]}:${m.chat}`, links)
    }
    if (!url) continue
    try {
      await conn.sendMessage(m.chat, {
        ...(esVideo(url) ? { video: { url }, gifPlayback: true } : { image: { url } }),
        caption: i === 0 ? `🔞 *Galería ${cat}* (${cantidad} elementos)` : undefined
      }, { quoted: m })
      enviados++
      await sleep(700)
    } catch {}
  }

  if (!enviados) return m.reply('_No se pudieron descargar imágenes de esa categoría. No se te cobró nada._')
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
