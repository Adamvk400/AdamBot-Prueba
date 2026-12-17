import { traducir } from '../../lib/helpers/http.js'
import { caja } from '../../lib/helpers/caja.js'

const idiomas = {
  es: 'Español', en: 'Inglés', fr: 'Francés', pt: 'Portugués', it: 'Italiano',
  de: 'Alemán', ja: 'Japonés', ko: 'Coreano', zh: 'Chino', ru: 'Ruso',
  ar: 'Árabe', hi: 'Hindi', nl: 'Neerlandés', pl: 'Polaco', tr: 'Turco'
}

let handler = async (m, { args, text, command, usedPrefix }) => {
  const cmd = command.toLowerCase()

  if (cmd === 'idiomas') {
    const lineas = Object.entries(idiomas).map(([cod, nom]) => ` \`${cod}\` → ${nom}`)
    return m.reply(caja(' 🌐 *「 IDIOMAS SOPORTADOS 」* 🌐', lineas))
  }

  let lang = 'es'
  let contenido = ''

  if (args[0] && /^[a-z]{2}(-[a-z]{2})?$/i.test(args[0]) && (args.length > 1 || m.quoted?.text)) {
    lang = args[0].toLowerCase()
    contenido = args.slice(1).join(' ').trim() || (m.quoted?.text || '').trim()
  } else {
    contenido = (text || m.quoted?.text || '').trim()
  }

  if (!contenido) {
    return m.reply(
      `_Uso: *${usedPrefix + command} <código_idioma> <texto>* (o responde a un mensaje)._\n` +
      `_Ejemplo: *${usedPrefix + command} en Hola mundo*_\n` +
      `_Ver códigos: *${usedPrefix}idiomas*_`
    )
  }

  await m.espera('🌐')
  const res = await traducir(contenido, lang)
  return m.reply(`🌐 *Traducción (${lang}):*\n\n${res}`)
}

handler.command = ['traducir', 'tr', 'translate', 'idiomas']

export default handler
