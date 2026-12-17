import { getTarget, tag, isBotJid } from '../../lib/simple.js'
import { cuentaDe } from '../../lib/database.js'
import { caja } from '../../lib/helpers/caja.js'

const pick = arr => arr[Math.floor(Math.random() * arr.length)]

const verdades18 = [
  '¿Cuál ha sido tu fantasía más atrevida hasta ahora?',
  '¿Alguna vez te ha atraído alguien de este grupo? ¿Quién?',
  '¿Cuál es el lugar más arriesgado donde has tenido intimidad?',
  '¿Qué es lo que más te excita que te digan al oído?',
  '¿Prefieres dominar o que te dominen?',
  '¿Has enviado fotos picantes a alguien alguna vez? ¿Te arrepientes?',
  '¿Qué parte de tu cuerpo te gusta más que te besen?',
  '¿Cuál fue tu sueño más subido de tono últimamente?',
  '¿Qué fetiche te da curiosidad probar?',
  'Si tuvieras que elegir a alguien del grupo para pasar una noche, ¿a quién elegirías?'
]

const retos18 = [
  'Manda un audio de 5 segundos gimiendo o susurrando algo provocativo.',
  'Etiqueta a alguien del grupo y dile qué le harías si estuvieran a solas.',
  'Envía un piropo bien subido de tono a la persona que respondió antes que tú.',
  'Confiesa tu mayor fetiche en este chat.',
  'Cambia tu estado o bio por algo picante durante 1 hora.',
  'Dile a alguien del grupo qué prenda le quitarías primero.',
  'Manda un mensaje coqueto al 3er miembro de la lista de conectados.',
  'Describe tu cita ideal de noche en 2 frases bien intensas.'
]

const yoNunca18 = [
  'Yo nunca he tenido sexo en un lugar público.',
  'Yo nunca he mandado nudes a la persona equivocada.',
  'Yo nunca me he quedado con ganas con alguien de un chat.',
  'Yo nunca he usado juguetes o disfraces en la cama.',
  'Yo nunca he tenido una fantasía con alguien cercano.',
  'Yo nunca he hecho un trío o he querido probar uno.',
  'Yo nunca he fingido un orgasmo.',
  'Yo nunca me he despertado sin recordar con quién estuve.'
]

const quePrefieres18 = [
  '¿Prefieres luces completamente apagadas o todo encendido frente a un espejo?',
  '¿Prefieres una noche intensa y salvaje o un encuentro lento y apasionado?',
  '¿Prefieres recibir un masaje con aceite o darlo tú primero?',
  '¿Prefieres en la ducha o en el sofá?',
  '¿Prefieres ropa interior sexy o nada desde el principio?',
  '¿Prefieres dominación suave (esposas/vendas) o puro contacto romántico?'
]

const posiciones = [
  { nombre: 'El Misionero Clásico 🔥', dificultad: 'Fácil', desc: 'Contacto visual directo, cercanía total e intimidad profunda.' },
  { nombre: 'La Amazona / Vaquera 🤠', dificultad: 'Media', desc: 'Quien está arriba marca el ritmo, la profundidad y el ángulo.' },
  { nombre: 'Perrito / Estilo Animal 🐾', dificultad: 'Fácil', desc: 'Penetración profunda y gran libertad para acariciar espalda y caderas.' },
  { nombre: 'La Cucharita Sensual 🥄', dificultad: 'Fácil', desc: 'Ideal para encuentros lentos, caricias en el cuello y comodidad.' },
  { nombre: 'El 69 Mutuo 🔄', dificultad: 'Media', desc: 'Placer oral simultáneo donde ambos llevan el ritmo al mismo tiempo.' },
  { nombre: 'La Flor de Loto 🪷', dificultad: 'Media', desc: 'Sentados frente a frente abrazados, máxima conexión y besos continuos.' },
  { nombre: 'La Carretilla Acrobática 🤸', dificultad: 'Alta', desc: 'Para los más atrevidos y con buena resistencia física.' },
  { nombre: 'De Pie Contra la Pared 🧱', dificultad: 'Alta', desc: 'Espontánea, intensa y llena de adrenalina.' }
]

const dadoAcciones = ['Besar', 'Morder suavemente', 'Lamer', 'Acariciar', 'Masajear', 'Chupar']
const dadoPartes = ['el cuello', 'los labios', 'el pecho', 'la cintura', 'el muslo interno', 'la oreja']
const dadoTiempo = ['10 segundos', '20 segundos', '30 segundos', '1 minuto']

const ruletaEventos = [
  '🔥 ¡Te tocó *Reto Atrevido*! Debes mandarle un piropo picante a {other}.',
  '💋 ¡Beso robado! {me} le debe un beso apasionado a {other}.',
  '🌶️ ¡Confesión obligatoria! {me} tiene que contar su fantasía favorita.',
  '🎲 ¡Suerte salvaje! {me} elige a {other} para una noche de pasión virtual.',
  '😈 ¡Castigo! {me} debe usar *verdad18* o *reto18* ahora mismo.',
  '🥂 ¡Brindis caliente! {me} y {other} son la pareja más hot de la ronda.'
]

let handler = async (m, { conn, text, command, usedPrefix, participants }) => {
  const cmd = command.toLowerCase()
  const adultosGrupo = participants
    .map(p => m.pn(p.phoneNumber || p.jid || p.id))
    .filter(j => j && j !== m.sender && !isBotJid(conn, j) && cuentaDe(j)?.age >= 18)

  const otroAdulto = adultosGrupo.length
    ? pick(adultosGrupo)
    : (() => {
        const otros = participants.map(p => m.pn(p.phoneNumber || p.jid || p.id)).filter(j => j && j !== m.sender && !isBotJid(conn, j))
        return otros.length ? pick(otros) : m.sender
      })()

  if (cmd === 'verdad18' || cmd === 'truth18') {
    const target = getTarget(m, '')
    const who = target ? m.pn(target) : m.sender
    return m.reply(`🔞 *VERDAD +18* para ${tag(who)}:\n\n_${pick(verdades18)}_ 🔥`, { mentions: [who] })
  }

  if (cmd === 'reto18' || cmd === 'dare18') {
    const target = getTarget(m, '')
    const who = target ? m.pn(target) : m.sender
    return m.reply(`🔞 *RETO +18* para ${tag(who)}:\n\n_${pick(retos18)}_ 😈`, { mentions: [who] })
  }

  if (cmd === 'vor18') {
    const target = getTarget(m, '')
    const who = target ? m.pn(target) : m.sender
    const esVerdad = Math.random() < 0.5
    const texto = esVerdad ? pick(verdades18) : pick(retos18)
    return m.reply(
      `🔞 *${esVerdad ? 'VERDAD +18' : 'RETO +18'}* para ${tag(who)}:\n\n_${texto}_`,
      { mentions: [who] }
    )
  }

  if (cmd === 'yonunca18' || cmd === 'yo_nunca18') {
    return m.reply(`🍺🔞 *YO NUNCA +18:*\n\n_${pick(yoNunca18)}_\n\n_¡Quien lo haya hecho que responda!_ 👀`)
  }

  if (cmd === 'queprefieres18' || cmd === 'que_prefieres18') {
    return m.reply(`🔥🔞 *¿QUÉ PREFIERES? (+18):*\n\n_${pick(quePrefieres18)}_`)
  }

  if (cmd === 'posicion18' || cmd === 'kamasutra') {
    const pos = pick(posiciones)
    return m.reply(caja(' 🔞 *「 POSICIÓN +18 」* 🔞', [
      ` *${pos.nombre}*`,
      ` _Dificultad:_ ${pos.dificultad}`,
      ` _Detalle:_ _${pos.desc}_`
    ]))
  }

  if (cmd === 'dado18' || cmd === 'dados18') {
    const target = getTarget(m, '')
    const who = target ? m.pn(target) : otroAdulto
    return m.reply(
      `🎲🔞 *DADO ERÓTICO (+18):*\n\n` +
      `${tag(m.sender)} debe *${pick(dadoAcciones).toLowerCase()}* *${pick(dadoPartes)}* de ${tag(who)} durante *${pick(dadoTiempo)}*! 🔥`,
      { mentions: [m.sender, who] }
    )
  }

  if (cmd === 'botella18' || cmd === 'spinbottle18') {
    return m.reply(
      `🍾🔞 *¡LA BOTELLA GIRÓ!*\n\n` +
      `_Señaló a ${tag(m.sender)} y a ${tag(otroAdulto)}!_\n` +
      `_Les toca cumplir un *${usedPrefix}reto18* o *${usedPrefix}verdad18* juntos._ 💋`,
      { mentions: [m.sender, otroAdulto] }
    )
  }

  if (cmd === 'ruleta18' || cmd === 'hotroulette') {
    const ev = pick(ruletaEventos)
      .replaceAll('{me}', tag(m.sender))
      .replaceAll('{other}', tag(otroAdulto))
    return m.reply(`🎰🔞 *RULETA PICANTE (+18):*\n\n${ev}`, { mentions: [m.sender, otroAdulto] })
  }

  if (cmd === 'nivelcalentura' || cmd === 'hornyrate') {
    const target = getTarget(m, text)
    const who = target ? m.pn(target) : m.sender
    const pct = Math.floor(Math.random() * 101)
    const barra = '🔥'.repeat(Math.max(1, Math.round(pct / 20)))
    const msg = pct >= 80
      ? '¡Peligro de incendio! Necesita agua fría urgente 🚒'
      : pct >= 50
        ? 'Bastante travieso/a hoy 😈'
        : pct >= 25
          ? 'Un poco tímido/a pero con intenciones 👀'
          : 'Modo santo... por ahora 😇'
    return m.reply(`🌡️🔞 *Medidor de Calentura*\n\n${tag(who)} está al *${pct}%* ${barra}\n_${msg}_`, { mentions: [who] })
  }

  if (cmd === 'match18' || cmd === 'compatibilidad18') {
    const target = getTarget(m, '')
    const who = target ? m.pn(target) : otroAdulto
    const pct = Math.floor(Math.random() * 101)
    const veredicto = pct >= 85
      ? '¡Química explosiva en la cama! 🔥💥'
      : pct >= 55
        ? 'Buena tensión sexual, podrían intentarlo 😏'
        : 'Mejor quédense solo como amigos 😅'
    return m.reply(
      `❤️‍🔥🔞 *Compatibilidad +18*\n` +
      `${tag(m.sender)} × ${tag(who)} → *${pct}%*\n_${veredicto}_`,
      { mentions: [m.sender, who] }
    )
  }

  if (cmd === 'confesion18' || cmd === 'confesar18') {
    if (!text.trim()) return m.reply(`_Escribe tu confesión picante, ej: *${usedPrefix + command} Me gusta...*_ 🤫`)
    return m.reply(`🤫🔞 *CONFESIÓN +18 DE ${tag(m.sender)}:*\n\n_"${text.trim()}"_ 🔥`, { mentions: [m.sender] })
  }
}

handler.command = [
  'verdad18', 'truth18',
  'reto18', 'dare18',
  'vor18',
  'yonunca18', 'yo_nunca18',
  'queprefieres18', 'que_prefieres18',
  'posicion18', 'kamasutra',
  'dado18', 'dados18',
  'botella18', 'spinbottle18',
  'ruleta18', 'hotroulette',
  'nivelcalentura', 'hornyrate',
  'match18', 'compatibilidad18',
  'confesion18', 'confesar18'
]
handler.group = true
handler.nsfw = true
handler.registered = true
handler.adult = true

export default handler
