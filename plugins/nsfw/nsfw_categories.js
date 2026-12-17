import { NSFW_EXTRA_CATEGORIES, enviarMediaNsfwApi } from '../../lib/helpers/nsfwApi.js'

const claves = Object.keys(NSFW_EXTRA_CATEGORIES)

let handler = async (m, { conn, command, user, usedPrefix }) => {
  const cmd = command.toLowerCase()
  const cat = ['nsfwrandom', 'random18', 'hentairandom'].includes(cmd)
    ? (() => {
        const pool = cmd === 'hentairandom'
          ? claves.filter(k => NSFW_EXTRA_CATEGORIES[k].tipo === 'hentai')
          : claves
        return pool[Math.floor(Math.random() * pool.length)]
      })()
    : cmd

  if (!(await enviarMediaNsfwApi(conn, m, cat, user, usedPrefix, command))) return false
}

handler.command = [...claves, 'nsfwrandom', 'random18', 'hentairandom']
handler.group = true
handler.nsfw = true
handler.registered = true
handler.adult = true

export default handler
