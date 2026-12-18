import fs from 'fs'
import { fileURLToPath } from 'url'
import { buildNsfwMenuBoxes } from '../../lib/helpers/nsfwMenu.js'

const banner18 = fileURLToPath(new URL('../../media/menus/menu-18.jpg', import.meta.url))

let handler = async (m, { conn, args, usedPrefix }) => {
  const cajas = buildNsfwMenuBoxes(usedPrefix, args[0] || '')
  const texto = cajas.join('\n\n')

  if (fs.existsSync(banner18) && !args[0]) {
    return conn.sendMessage(m.chat, { image: fs.readFileSync(banner18), caption: texto }, { quoted: m })
  }
  return m.reply(texto)
}

handler.command = ['menu18', 'menunsfw', 'nsfwmenu']
handler.group = true
handler.nsfw = true
handler.registered = true
handler.adult = true

export default handler
