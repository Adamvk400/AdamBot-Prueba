import { getTarget, tag } from '../../lib/simple.js'
import { obtenerMediaNsfw } from '../../lib/helpers/nsfwApi.js'
import { descargarMediaSegura, gifAMp4, normalizarMp4 } from '../../lib/helpers/media.js'

const interacciones = {
  morder18: {
    alias: ['bite18'],
    cat: 'porngif',
    frases: ['{a} le mordió el cuello apasionadamente a {b} 🔥', '{a} mordió los labios de {b} sin soltarlos 😈']
  },
  lamer18: {
    alias: ['lick18'],
    cat: 'hentai',
    frases: ['{a} lamió lentamente el cuello y el pecho de {b} 👅', '{a} recorrió con su lengua a {b} dejándolo/a sin aliento 🥵']
  },
  desnudar18: {
    alias: ['undress18'],
    cat: 'gonewild',
    frases: ['{a} le quitó la ropa pieza por pieza a {b} 🔥', '{a} desvistió a {b} con la mirada y las manos 😈']
  },
  atar18: {
    alias: ['tie18'],
    cat: 'bdsmreal',
    frases: ['{a} ató las muñecas de {b} a la cama con una cinta ⛓️', '{a} dejó a {b} completamente inmovilizado/a bajo su control 😈']
  },
  dominar18: {
    alias: ['dominate18'],
    cat: 'bdsmreal',
    frases: ['{a} tomó el control total y dominó a {b} toda la noche 🔥', '{a} puso contra la pared a {b} demostrando quién manda 😈']
  },
  seducir18: {
    alias: ['seduce18'],
    cat: 'lingerie',
    frases: ['{a} sedujo a {b} con susurros y caricias irresistibles 💋', '{a} dejó caer los tirantes provocando a {b} 😉']
  },
  gemir18: {
    alias: ['moan18'],
    cat: 'ahegao',
    frases: ['{a} no pudo contener un gemido fuerte pensando en {b} 🥵', '{a} gimió el nombre de {b} al oído 💓']
  },
  besar18: {
    alias: ['frenchkiss'],
    cat: 'hentai',
    frases: ['{a} le dio un beso francés largo e intenso a {b} 💋', '{a} devoró los labios de {b} con pura pasión 🔥']
  },
  chupar18: {
    alias: ['suck18'],
    cat: 'porngif',
    frases: ['{a} chupó y besó cada centímetro de {b} 🥵', '{a} dejó marcas por todo el cuello de {b} 😈']
  },
  masaje18: {
    alias: ['massage18'],
    cat: 'thigh',
    frases: ['{a} le dio un masaje con aceite caliente a {b}... y la cosa subió de tono 🕯️', '{a} masajeó la espalda baja de {b} con intenciones muy claras 😏']
  },
  calentar18: {
    alias: ['tease18'],
    cat: 'boobsh',
    frases: ['{a} provocó a {b} rozando su cuerpo sin dejar que lo/la toque 🔥', '{a} jugó con la paciencia de {b} hasta volverlo/a loco/a 😈']
  },
  fantasia18: {
    alias: ['fantasy18'],
    cat: 'porngif',
    frases: ['{a} cumplió su fantasía más prohibida junto a {b} 🔞', '{a} llevó a {b} a una habitación secreta para cumplirlo todo 🔥']
  }
}

const cmdMap = {}
for (const [k, v] of Object.entries(interacciones)) {
  cmdMap[k] = k
  for (const a of v.alias) cmdMap[a] = k
}

const esVideo = url => /\.(mp4|webm|gif)(\?|$)/i.test(url)

let handler = async (m, { conn, command, usedPrefix }) => {
  const key = cmdMap[command.toLowerCase()]
  const def = interacciones[key]
  const target = getTarget(m, '')
  if (!target) {
    return m.reply(`🔞 _Menciona o responde a un usuario adulto para usar *${usedPrefix + command}*._`)
  }
  const who = m.pn(target)
  const frase = def.frases[Math.floor(Math.random() * def.frases.length)]
    .replaceAll('{a}', `*${tag(m.sender)}*`)
    .replaceAll('{b}', `*${tag(who)}*`)
  const caption = `🔞 _${frase}_`

  const url = await obtenerMediaNsfw(def.cat).catch(() => null)
  if (url) {
    try {
      const { buffer, contentType } = await descargarMediaSegura(url)
      const esGif = /gif/.test(contentType) || /\.gif(\?|$)/i.test(url)
      const esWebm = /webm/.test(contentType) || /\.webm(\?|$)/i.test(url)
      const esMp4 = /mp4|video/.test(contentType) || /\.(mp4|m4v)(\?|$)/i.test(url)

      if (esGif || esWebm) {
        const mp4 = await gifAMp4(buffer, esWebm ? 'webm' : 'gif')
        await conn.sendMessage(m.chat, { video: mp4, mimetype: 'video/mp4', gifPlayback: true, caption, mentions: [m.sender, who] }, { quoted: m })
      } else if (esMp4) {
        const mp4 = await normalizarMp4(buffer)
        await conn.sendMessage(m.chat, { video: mp4, mimetype: 'video/mp4', gifPlayback: true, caption, mentions: [m.sender, who] }, { quoted: m })
      } else {
        await conn.sendMessage(m.chat, { image: buffer, caption, mentions: [m.sender, who] }, { quoted: m })
      }
      return
    } catch {}
  }

  return m.reply(caption, { mentions: [m.sender, who] })
}

handler.command = Object.keys(cmdMap)
handler.group = true
handler.nsfw = true
handler.registered = true
handler.adult = true

export default handler
