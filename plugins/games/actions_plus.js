import { getTarget, tag } from '../../lib/simple.js'
import { getJson } from '../../lib/helpers/http.js'
import { descargarMediaSegura, gifAMp4, normalizarMp4 } from '../../lib/helpers/media.js'

const pick = arr => arr[Math.floor(Math.random() * arr.length)]

const acciones = [
  {
    cmds: ['amar', 'teamo', 'love'],
    reaction: 'love',
    nekos: 'hug',
    reqTarget: true,
    frases: ['{a} le declaró todo su amor a {b} ❤️', '{a} ama con locura a {b} 💖', '{a} mira con corazones en los ojos a {b} 😍']
  },
  {
    cmds: ['acariciar', 'pat', 'caricia'],
    reaction: 'pat',
    nekos: 'pat',
    reqTarget: true,
    frases: ['{a} acarició tiernamente la cabeza de {b} 🥰', '{a} le dio mimos y caricias a {b} ✨']
  },
  {
    cmds: ['mimar', 'acurrucar', 'cuddle'],
    reaction: 'cuddle',
    nekos: 'cuddle',
    reqTarget: true,
    frases: ['{a} se acurrucó bien cerquita de {b} 🫂', '{a} está mimando muchísimo a {b} 💕']
  },
  {
    cmds: ['tomardelamano', 'mano', 'handhold'],
    reaction: 'handhold',
    nekos: 'handhold',
    reqTarget: true,
    frases: ['{a} tomó dulcemente de la mano a {b} 🤝❤️', '{a} y {b} caminan tomados de la mano ✨']
  },
  {
    cmds: ['besoaereo', 'airkiss', 'soplarbeso'],
    reaction: 'airkiss',
    nekos: 'kiss',
    reqTarget: true,
    frases: ['{a} le mandó un beso volado a {b} 😘', '{a} le sopló un beso lleno de cariño a {b} 💋']
  },
  {
    cmds: ['frotarse', 'nuzzle', 'cariño'],
    reaction: 'nuzzle',
    nekos: 'cuddle',
    reqTarget: true,
    frases: ['{a} frotó su carita con ternura contra {b} 🥹💕', '{a} busca mimitos de {b} ✨']
  },
  {
    cmds: ['sonrojarse', 'sonrojo', 'blush'],
    reaction: 'blush',
    nekos: 'blush',
    reqTarget: false,
    frasesSolo: ['{a} se sonrojó por completo 😳', '{a} se puso como un tomate 😳🍅'],
    frases: ['{a} se sonrojó por culpa de {b} 😳💕', '{b} hizo que {a} se sonrojara al instante 😳']
  },
  {
    cmds: ['coquetear', 'guiñar', 'guiño', 'wink'],
    reaction: 'wink',
    nekos: 'wink',
    reqTarget: false,
    frasesSolo: ['{a} lanzó un guiño coqueto 😉✨'],
    frases: ['{a} le guiñó el ojo de forma coqueta a {b} 😉🔥', '{a} está coqueteando sin disimulo con {b} 😏']
  },
  {
    cmds: ['morder', 'bite'],
    reaction: 'bite',
    nekos: 'bite',
    reqTarget: true,
    frases: ['{a} le dio un mordisquito travieso a {b} 😈', '{a} mordió suavemente a {b} 🦷✨']
  },
  {
    cmds: ['lamer', 'lick'],
    reaction: 'lick',
    nekos: 'pat',
    reqTarget: true,
    frases: ['{a} lamió la mejilla de {b} 😛', '{a} le dio una lamida inesperada a {b} 😜']
  },
  {
    cmds: ['cosquillas', 'tickle'],
    reaction: 'tickle',
    nekos: 'tickle',
    reqTarget: true,
    frases: ['{a} atacó a {b} con cosquillas sin piedad 😂', '{a} hace reír a carcajadas a {b} con cosquillas 🤣']
  },
  {
    cmds: ['pellizcar', 'pinch'],
    reaction: 'pinch',
    nekos: 'poke',
    reqTarget: true,
    frases: ['{a} le pellizcó las mejillas a {b} 🥺', '{a} pellizcó suavemente a {b} 😆']
  },
  {
    cmds: ['picar', 'poke'],
    reaction: 'poke',
    nekos: 'poke',
    reqTarget: true,
    frases: ['{a} picó a {b} para llamar su atención 👉👈', '{a} molesta cariñosamente a {b} 👉']
  },
  {
    cmds: ['saludar', 'hola', 'wave'],
    reaction: 'wave',
    nekos: 'wave',
    reqTarget: false,
    frasesSolo: ['{a} saluda alegremente a todos 👋✨'],
    frases: ['{a} saludó con una gran sonrisa a {b} 👋😊']
  },
  {
    cmds: ['chocarlas', 'choque', 'brofist'],
    reaction: 'brofist',
    nekos: 'highfive',
    reqTarget: true,
    frases: ['{a} y {b} chocaron los puños como verdaderos cracks 🤜🤛🔥']
  },
  {
    cmds: ['aplaudir', 'aplausos', 'clap'],
    reaction: 'clap',
    nekos: 'thumbsup',
    reqTarget: false,
    frasesSolo: ['{a} está aplaudiendo con entusiasmo 👏✨'],
    frases: ['{a} le aplaude de pie a {b} 👏🌟']
  },
  {
    cmds: ['felicitar', 'celebrar', 'celebrate'],
    reaction: 'celebrate',
    nekos: 'happy',
    reqTarget: false,
    frasesSolo: ['{a} está celebrando a lo grande 🥳🎉'],
    frases: ['{a} felicita con alegría a {b} 🥳🎊']
  },
  {
    cmds: ['brindar', 'salud', 'cheers'],
    reaction: 'cheers',
    nekos: 'happy',
    reqTarget: false,
    frasesSolo: ['{a} levantó su copa para brindar 🥂✨'],
    frases: ['{a} brindó junto a {b} 🥂🎉']
  },
  {
    cmds: ['bailar', 'baile', 'dance'],
    reaction: 'dance',
    nekos: 'dance',
    reqTarget: false,
    frasesSolo: ['{a} sacó los pasos prohibidos 💃🕺🔥'],
    frases: ['{a} se puso a bailar con {b} 💃🕺🎶']
  },
  {
    cmds: ['reir', 'risa', 'laugh'],
    reaction: 'laugh',
    nekos: 'laugh',
    reqTarget: false,
    frasesSolo: ['{a} no puede parar de reír 😂🤣'],
    frases: ['{a} se muere de la risa por {b} 🤣']
  },
  {
    cmds: ['llorar', 'llanto', 'cry'],
    reaction: 'cry',
    nekos: 'cry',
    reqTarget: false,
    frasesSolo: ['{a} está llorando a mares 😭💧'],
    frases: ['{a} está llorando por culpa de {b} 😭']
  },
  {
    cmds: ['consolar', 'animar'],
    reaction: 'hug',
    nekos: 'hug',
    reqTarget: true,
    frases: ['{a} consoló con un abrazo cálido a {b} 🫂💛', '{a} está animando a {b}: ¡todo va a estar bien! ✨']
  },
  {
    cmds: ['sonreir', 'sonrisa', 'smile'],
    reaction: 'smile',
    nekos: 'smile',
    reqTarget: false,
    frasesSolo: ['{a} regaló una hermosa sonrisa 😊✨'],
    frases: ['{a} le sonrió dulcemente a {b} 😊💕']
  },
  {
    cmds: ['dormir', 'sueño', 'sleep'],
    reaction: 'sleep',
    nekos: 'sleep',
    reqTarget: false,
    frasesSolo: ['{a} cayó rendido de sueño 😴💤'],
    frases: ['{a} se quedó dormido/a junto a {b} 😴💤']
  },
  {
    cmds: ['enojarse', 'enfadarse', 'mad'],
    reaction: 'mad',
    nekos: 'baka',
    reqTarget: false,
    frasesSolo: ['{a} está echando humo del enojo 😠💢'],
    frases: ['{a} se enojó muchísimo con {b} 😠💢']
  },
  {
    cmds: ['facepalm', 'verguenza'],
    reaction: 'facepalm',
    nekos: 'facepalm',
    reqTarget: false,
    frasesSolo: ['{a} no se lo puede creer... 🤦‍♂️'],
    frases: ['{a} se tapó la cara por lo que dijo {b} 🤦']
  },
  {
    cmds: ['feliz', 'happy'],
    reaction: 'happy',
    nekos: 'happy',
    reqTarget: false,
    frasesSolo: ['{a} irradia pura felicidad 🌟😄'],
    frases: ['{a} está súper feliz gracias a {b} 🥰✨']
  },
  {
    cmds: ['mirar', 'stare'],
    reaction: 'stare',
    nekos: 'stare',
    reqTarget: false,
    frasesSolo: ['{a} se quedó mirando fijamente 👀'],
    frases: ['{a} está mirando fijamente a {b} 👀']
  },
  {
    cmds: ['sorprenderse', 'sorpresa', 'surprised'],
    reaction: 'surprised',
    nekos: 'nod',
    reqTarget: false,
    frasesSolo: ['{a} quedó completamente en shock 😲'],
    frases: ['{a} se sorprendió muchísimo con {b} 😲✨']
  },
  {
    cmds: ['cachetadita', 'smack'],
    reaction: 'smack',
    nekos: 'slap',
    reqTarget: true,
    frases: ['{a} le dio un toque correctivo a {b} 😆👋']
  }
]

const cmdMap = {}
for (const a of acciones) {
  for (const c of a.cmds) cmdMap[c] = a
}

async function obtenerGifAccion(def) {
  try {
    const j = await getJson(`https://api.otakugifs.xyz/gif?reaction=${encodeURIComponent(def.reaction)}`, { timeout: 8_000 })
    if (j?.url) return j.url
  } catch {}
  try {
    const j = await getJson(`https://nekos.best/api/v2/${encodeURIComponent(def.nekos || 'hug')}`, {
      headers: { 'User-Agent': 'AdamBot/3.0' },
      timeout: 8_000
    })
    if (j?.results?.[0]?.url) return j.results[0].url
  } catch {}
  return null
}

let handler = async (m, { conn, command, usedPrefix }) => {
  const def = cmdMap[command.toLowerCase()]
  if (!def) return false

  const rawTarget = getTarget(m, '')
  const who = rawTarget ? m.pn(rawTarget) : null

  if (def.reqTarget && !who) {
    return m.reply(`_Menciona o responde a un usuario para usar *${usedPrefix + command}*._ 💫`)
  }

  const plantilla = who
    ? pick(def.frases)
    : pick(def.frasesSolo || def.frases)

  const texto = `_${plantilla.replaceAll('{a}', `*${tag(m.sender)}*`).replaceAll('{b}', who ? `*${tag(who)}*` : '')}_`
  const mentions = who ? [m.sender, who] : [m.sender]

  const url = await obtenerGifAccion(def)
  if (url) {
    try {
      const { buffer, contentType } = await descargarMediaSegura(url, { maxBytes: 15 * 1024 * 1024 })
      const esGif = /gif/.test(contentType) || /\.gif(\?|$)/i.test(url)
      const video = esGif ? await gifAMp4(buffer, 'gif') : await normalizarMp4(buffer)
      await conn.sendMessage(m.chat, { video, mimetype: 'video/mp4', gifPlayback: true, caption: texto, mentions }, { quoted: m })
      return
    } catch {}
  }

  return m.reply(texto, { mentions })
}

handler.command = Object.keys(cmdMap)
handler.group = true

export default handler
