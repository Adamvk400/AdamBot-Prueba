import { tag } from '../../lib/simple.js'
import { normalizeJid } from '../../lib/helpers/jid.js'
import { initUser } from '../../lib/database.js'
import { addExp } from '../../lib/level.js'
import { incrementarProgresoMision } from '../../lib/helpers/botMonitor.js'
import { evaluateAchievements } from '../../lib/helpers/achievements.js'

const mafiaGames = new Map()
const espiaGames = new Map()
const mentirosoGames = new Map()

global.juegosPrivados ??= {}
global.juegosPrivados.mafia = mafiaGames
global.juegosPrivados.espia = espiaGames
global.juegosPrivados.mentiroso = mentirosoGames

const barajar = arr => {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const enOtroJuego = (sender, excluir) => {
  const id = normalizeJid(sender)
  return Object.entries(global.juegosPrivados).some(([nombre, mapa]) =>
    nombre !== excluir && [...mapa.values()].some(g => g.estado !== 'terminada' && g.jugadores?.includes(id))
  )
}

async function enviarPrivado(conn, chatGroup, jid, texto, mentions = []) {
  try {
    await conn.sendMessage(jid, { text: texto, mentions })
    return true
  } catch {
    await conn.sendMessage(chatGroup, {
      text: `📩 _No pude escribirle al privado a ${tag(jid)}. Que me mande un "hola" por privado para recibir su rol/cartas._`,
      mentions: [jid]
    }).catch(() => {})
    return false
  }
}

const LUGARES_ESPIA = [
  '🏥 Hospital', '✈️ Aeropuerto', '🏦 Banco', '🚢 Crucero',
  '🚀 Estación Espacial', '🎰 Casino', '🎬 Cine', '🏖️ Playa',
  '🏫 Universidad', '🏰 Castillo Medieval', '🚓 Comisaría', '🎪 Circo'
]

const RANGOS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
const PALOS = ['♠️', '♥️', '♦️', '♣️']

const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').trim()

const aliasRango = {
  a: 'A', as: 'A', ases: 'A', '1': 'A',
  '2': '2', dos: '2', doses: '2',
  '3': '3', tres: '3', treses: '3',
  '4': '4', cuatro: '4', cuatros: '4',
  '5': '5', cinco: '5', cincos: '5',
  '6': '6', seis: '6', seises: '6',
  '7': '7', siete: '7', sietes: '7',
  '8': '8', ocho: '8', ochos: '8',
  '9': '9', nueve: '9', nueves: '9',
  '10': '10', diez: '10', dieces: '10',
  j: 'J', jota: 'J', jotas: 'J',
  q: 'Q', reina: 'Q', reinas: 'Q',
  k: 'K', rey: 'K', reyes: 'K'
}

const fmtManoDM = mano => mano.map((c, i) => `*${i + 1}.* ${c.r}${c.p}`).join('  |  ')

function premiar(jids, coins, exp) {
  for (const jid of jids) {
    const u = initUser(jid)
    u.coins += coins
    u.stats = u.stats || { messages: 0, commands: 0, gamesWon: 0 }
    u.stats.gamesWon += 1
    incrementarProgresoMision(u, 'games', 1)
    addExp(u, exp)
    evaluateAchievements(u)
  }
}

async function resolverNocheMafia(conn, g) {
  const victim = g.nightActions.kill
  const saved = g.nightActions.save
  let resumen = ''

  if (victim && victim === saved) {
    resumen = `🩺 _¡El Médico salvó a ${tag(victim)} del ataque nocturno! Nadie murió esta noche._`
  } else if (victim) {
    g.vivos = g.vivos.filter(j => j !== victim)
    resumen = `🐺💀 _Durante la noche, los lobos atacaron a ${tag(victim)} (${g.roles[victim]})._`
  } else {
    resumen = `🌙 _La noche pasó en calma sin víctimas._`
  }

  const lobosVivos = g.vivos.filter(j => g.roles[j] === 'Lobo')
  const aldeanosVivos = g.vivos.filter(j => g.roles[j] !== 'Lobo')

  if (!lobosVivos.length) {
    mafiaGames.delete(g.chat)
    const winners = g.jugadores.filter(j => g.roles[j] !== 'Lobo')
    premiar(winners, 200, 60)
    return conn.sendMessage(g.chat, {
      text: `${resumen}\n\n🎉 *¡GANÓ EL PUEBLO!* Todos los lobos cayeron.\n_Ganadores (+200 🪙):_ ${winners.map(tag).join(', ')}`,
      mentions: g.jugadores
    })
  }
  if (lobosVivos.length >= aldeanosVivos.length) {
    mafiaGames.delete(g.chat)
    const winners = g.jugadores.filter(j => g.roles[j] === 'Lobo')
    premiar(winners, 250, 70)
    return conn.sendMessage(g.chat, {
      text: `${resumen}\n\n🐺 *¡GANARON LOS LOBOS!* Superan al pueblo.\n_Ganadores (+250 🪙):_ ${winners.map(tag).join(', ')}`,
      mentions: g.jugadores
    })
  }

  g.fase = 'dia'
  g.votos = {}
  g.nightActions = {}
  const lista = g.vivos.map((j, i) => ` *${i + 1}.* ${tag(j)}`).join('\n')
  return conn.sendMessage(g.chat, {
    text: `${resumen}\n\n☀️ *FASE DE DÍA — Votación:*\n${lista}\n\n_Debatan y voten con *${g.prefix}mafia votar <número>*._`,
    mentions: g.vivos
  })
}

async function enviarAccionesNocheMafia(conn, g) {
  g.fase = 'noche'
  g.nightActions = {}
  const lista = g.vivos.map((j, i) => `${i + 1}. @${j.split('@')[0]}`).join('\n')

  for (const j of g.vivos) {
    const rol = g.roles[j]
    if (rol === 'Lobo') {
      await enviarPrivado(conn, g.chat, j,
        `🌙 *NOCHE (Eres Lobo 🐺)*\nElige a quién eliminar escribiendo aquí:\n*matar <número>*\n\n${lista}`,
        g.vivos
      )
    } else if (rol === 'Vidente') {
      await enviarPrivado(conn, g.chat, j,
        `🌙 *NOCHE (Eres Vidente 🔮)*\nInvestiga a alguien escribiendo aquí:\n*ver <número>*\n\n${lista}`,
        g.vivos
      )
    } else if (rol === 'Médico') {
      await enviarPrivado(conn, g.chat, j,
        `🌙 *NOCHE (Eres Médico 🩺)*\nProtege a alguien escribiendo aquí:\n*proteger <número>*\n\n${lista}`,
        g.vivos
      )
    }
  }
}

let handler = async (m, { conn, args, text, command, usedPrefix }) => {
  const cmd = command.toLowerCase()
  const sub = norm(args[0])

  // ==========================================
  // 1) LOBO / MAFIA (Roles y noche por DM)
  // ==========================================
  if (cmd === 'mafia' || cmd === 'lobo') {
    if (!m.isGroup) return m.reply(global.messages.group)
    let g = mafiaGames.get(m.chat)

    if (sub === 'cancelar' || sub === 'terminar') {
      if (!g) return m.reply('_No hay partida de Mafia activa._')
      if (g.creador !== m.sender && !m.isAdmin && !m.isOwner) return m.reply('_Solo el creador o admin puede cancelarla._')
      mafiaGames.delete(m.chat)
      return m.reply('❌ _Partida de Mafia cancelada._')
    }

    if (sub === 'unirme' || sub === 'unirse' || sub === 'entrar') {
      if (!g || g.estado !== 'sala') return m.reply(`_No hay sala abierta. Crea una con *${usedPrefix + command}*._`)
      if (g.jugadores.includes(m.sender)) return m.reply('_Ya estás dentro._')
      if (enOtroJuego(m.sender, 'mafia')) return m.reply('_Ya estás jugando otro juego privado._')
      if (g.jugadores.length >= 12) return m.reply('_Sala llena (máx. 12)._')
      g.jugadores.push(m.sender)
      return m.reply(`🐺 _${tag(m.sender)} se unió a Mafia (${g.jugadores.length}/12)._`, { mentions: [m.sender] })
    }

    if (sub === 'empezar' || sub === 'iniciar') {
      if (!g || g.estado !== 'sala') return m.reply('_No hay sala en espera._')
      if (g.creador !== m.sender && !m.isAdmin) return m.reply('_Solo quien abrió la sala puede iniciar._')
      if (g.jugadores.length < 4) return m.reply('_Se necesitan al menos *4 jugadores* para Mafia._')

      g.estado = 'jugando'
      g.vivos = [...g.jugadores]
      const n = g.jugadores.length
      const numLobos = n >= 8 ? 2 : 1
      const rolesPool = [
        ...Array(numLobos).fill('Lobo'),
        'Vidente',
        'Médico',
        ...Array(Math.max(0, n - numLobos - 2)).fill('Aldeano')
      ]
      const mezclados = barajar(rolesPool)
      g.roles = {}
      g.jugadores.forEach((j, i) => { g.roles[j] = mezclados[i] })

      for (const j of g.jugadores) {
        const r = g.roles[j]
        const desc = r === 'Lobo'
          ? 'Elimina aldeanos cada noche sin que te descubran.'
          : r === 'Vidente'
            ? 'Cada noche puedes ver el rol real de un jugador.'
            : r === 'Médico'
              ? 'Cada noche puedes salvar a un jugador.'
              : 'Descubre quién es el Lobo durante el día.'
        await enviarPrivado(conn, m.chat, j, `🎭 *Tu rol en Mafia:* *${r}*\n_${desc}_`)
      }

      await m.reply(`🌙 _¡Comienza *Mafia / Lobo*! He enviado a cada jugador su rol secreto al privado._\n_Los roles nocturnos (Lobo, Vidente, Médico) ya pueden actuar en privado._`)
      await enviarAccionesNocheMafia(conn, g)
      return
    }

    if (sub === 'votar') {
      if (!g || g.estado !== 'jugando' || g.fase !== 'dia') return m.reply('_No estamos en votación diurna._')
      if (!g.vivos.includes(m.sender)) return m.reply('_Solo los jugadores vivos pueden votar._')
      const idx = Number(args[1]) - 1
      if (!Number.isInteger(idx) || idx < 0 || idx >= g.vivos.length) {
        return m.reply(`_Elige un número del 1 al ${g.vivos.length}._`)
      }
      g.votos[m.sender] = g.vivos[idx]
      const totalVotos = Object.keys(g.votos).length
      if (totalVotos < g.vivos.length) {
        return m.reply(`🗳️ _${tag(m.sender)} votó por ${tag(g.vivos[idx])} (${totalVotos}/${g.vivos.length})._`, { mentions: [m.sender, g.vivos[idx]] })
      }

      const conteo = {}
      for (const v of Object.values(g.votos)) conteo[v] = (conteo[v] || 0) + 1
      const top = Object.entries(conteo).sort((a, b) => b[1] - a[1])
      const linchado = top[0][0]
      g.vivos = g.vivos.filter(j => j !== linchado)

      const lobosVivos = g.vivos.filter(j => g.roles[j] === 'Lobo')
      const aldeanosVivos = g.vivos.filter(j => g.roles[j] !== 'Lobo')
      if (!lobosVivos.length) {
        mafiaGames.delete(m.chat)
        const winners = g.jugadores.filter(j => g.roles[j] !== 'Lobo')
        premiar(winners, 200, 60)
        return m.reply(`⚖️ _El pueblo linchó a ${tag(linchado)} (*${g.roles[linchado]}*)._\n\n🎉 *¡GANÓ EL PUEBLO!* (+200 🪙)`, { mentions: g.jugadores })
      }
      if (lobosVivos.length >= aldeanosVivos.length) {
        mafiaGames.delete(m.chat)
        const winners = g.jugadores.filter(j => g.roles[j] === 'Lobo')
        premiar(winners, 250, 70)
        return m.reply(`⚖️ _El pueblo linchó a ${tag(linchado)} (*${g.roles[linchado]}*)._\n\n🐺 *¡GANARON LOS LOBOS!* (+250 🪙)`, { mentions: g.jugadores })
      }

      await m.reply(`⚖️ _El pueblo eliminó a ${tag(linchado)} (*${g.roles[linchado]}*)._\n🌙 _Cae la noche... revisen sus privados._`, { mentions: [linchado] })
      await enviarAccionesNocheMafia(conn, g)
      return
    }

    if (g) return m.reply(`_Ya hay una partida de Mafia aquí. Usa *${usedPrefix + command} unirme / empezar / votar / cancelar*._`)
    if (enOtroJuego(m.sender, 'mafia')) return m.reply('_Ya estás participando en otro juego._')
    mafiaGames.set(m.chat, { chat: m.chat, prefix: usedPrefix, creador: m.sender, estado: 'sala', jugadores: [m.sender], vivos: [], roles: {}, fase: 'sala', votos: {}, nightActions: {} })
    return m.reply(`🐺 *Sala de Mafia / Lobo abierta* (4–12 jugadores)\n- _Unirse:_ *${usedPrefix + command} unirme*\n- _Iniciar:_ *${usedPrefix + command} empezar*\n_(El bot enviará los roles y acciones nocturnas por privado)_`)
  }

  // ==========================================
  // 2) ESPÍA / SPYFALL (Ubicación por DM)
  // ==========================================
  if (cmd === 'espia' || cmd === 'spyfall') {
    if (!m.isGroup) return m.reply(global.messages.group)
    const g = espiaGames.get(m.chat)

    if (sub === 'cancelar') {
      if (!g) return m.reply('_No hay partida de Espía._')
      espiaGames.delete(m.chat)
      return m.reply('❌ _Partida de Espía cancelada._')
    }
    if (sub === 'unirme' || sub === 'unirse' || sub === 'entrar') {
      if (!g || g.estado !== 'sala') return m.reply(`_Crea una sala con *${usedPrefix + command}*._`)
      if (g.jugadores.includes(m.sender)) return m.reply('_Ya estás dentro._')
      g.jugadores.push(m.sender)
      return m.reply(`🕵️ _${tag(m.sender)} se unió a Espía (${g.jugadores.length})._`, { mentions: [m.sender] })
    }
    if (sub === 'empezar' || sub === 'iniciar') {
      if (!g || g.estado !== 'sala') return m.reply('_No hay sala en espera._')
      if (g.jugadores.length < 3) return m.reply('_Se necesitan al menos *3 jugadores*._')
      g.estado = 'jugando'
      g.lugar = LUGARES_ESPIA[Math.floor(Math.random() * LUGARES_ESPIA.length)]
      g.espia = g.jugadores[Math.floor(Math.random() * g.jugadores.length)]
      g.votos = {}

      for (const j of g.jugadores) {
        if (j === g.espia) {
          await enviarPrivado(conn, m.chat, j,
            `🕵️ *¡ERES EL ESPÍA!* 🕵️\nNo sabes dónde están los demás. Haz preguntas sutiles sin delatarte.\n\n*Posibles lugares:*\n${LUGARES_ESPIA.join('\n')}`
          )
        } else {
          await enviarPrivado(conn, m.chat, j,
            `📍 *Lugar secreto:* *${g.lugar}*\n_Descubre quién es el espía entre ustedes sin revelar el lugar directamente._`
          )
        }
      }
      const lista = g.jugadores.map((j, i) => ` *${i + 1}.* ${tag(j)}`).join('\n')
      return m.reply(
        `🕵️ *¡Partida de Espía iniciada!*\n_Ya envié el lugar secreto (o el rol de Espía) por privado a cada jugador._\n\n${lista}\n\n` +
        `- _Votar sospechoso:_ *${usedPrefix + command} votar <número>*\n` +
        `- _Si eres el espía y ya lo sabes:_ *${usedPrefix + command} adivinar <lugar>*`,
        { mentions: g.jugadores }
      )
    }
    if (sub === 'adivinar') {
      if (!g || g.estado !== 'jugando') return m.reply('_No hay partida en curso._')
      if (m.sender !== g.espia) return m.reply('_Solo el espía puede intentar adivinar el lugar._')
      const intento = norm(args.slice(1).join(' '))
      const real = norm(g.lugar.replace(/^[^\p{L}]+/u, ''))
      espiaGames.delete(m.chat)
      if (intento && real.includes(intento)) {
        premiar([g.espia], 220, 60)
        return m.reply(`🕵️🏆 _¡${tag(g.espia)} era el espía y adivinó el lugar (*${g.lugar}*)! Gana *+220 🪙*._`, { mentions: [g.espia] })
      }
      const inocentes = g.jugadores.filter(j => j !== g.espia)
      premiar(inocentes, 120, 40)
      return m.reply(`❌ _${tag(g.espia)} falló al adivinar. El lugar era *${g.lugar}*. Ganan los inocentes (+120 🪙)!_`, { mentions: g.jugadores })
    }
    if (sub === 'votar') {
      if (!g || g.estado !== 'jugando') return m.reply('_No hay partida en curso._')
      const idx = Number(args[1]) - 1
      if (!Number.isInteger(idx) || idx < 0 || idx >= g.jugadores.length) return m.reply('_Número inválido._')
      g.votos[m.sender] = g.jugadores[idx]
      const tot = Object.keys(g.votos).length
      if (tot < g.jugadores.length) {
        return m.reply(`🗳️ _${tag(m.sender)} votó (${tot}/${g.jugadores.length})._`, { mentions: [m.sender] })
      }
      const conteo = {}
      for (const v of Object.values(g.votos)) conteo[v] = (conteo[v] || 0) + 1
      const acusado = Object.entries(conteo).sort((a, b) => b[1] - a[1])[0][0]
      espiaGames.delete(m.chat)
      if (acusado === g.espia) {
        const inocentes = g.jugadores.filter(j => j !== g.espia)
        premiar(inocentes, 140, 45)
        return m.reply(`🎉 _¡Atraparon al espía ${tag(g.espia)}! El lugar era *${g.lugar}*. (+140 🪙 cada inocente)_`, { mentions: g.jugadores })
      }
      premiar([g.espia], 220, 60)
      return m.reply(`😈 _Acusaron a ${tag(acusado)}, pero el verdadero espía era ${tag(g.espia)} (*${g.lugar}*). Gana el espía +220 🪙!_`, { mentions: [acusado, g.espia] })
    }

    if (g) return m.reply(`_Ya hay una partida de Espía aquí. Usa *${usedPrefix + command} unirme / empezar / votar / cancelar*._`)
    espiaGames.set(m.chat, { chat: m.chat, creador: m.sender, estado: 'sala', jugadores: [m.sender], votos: {} })
    return m.reply(`🕵️ *Sala de Espía (Spyfall) abierta* (3–12 jugadores)\n- _Unirse:_ *${usedPrefix + command} unirme*\n- _Iniciar:_ *${usedPrefix + command} empezar*`)
  }

  // ==========================================
  // 3) DESCONFÍO / BLUFF (Cartas por DM)
  // ==========================================
  if (cmd === 'desconfio' || cmd === 'bluff' || cmd === 'cartasmentira') {
    if (!m.isGroup) return m.reply(global.messages.group)
    const g = mentirosoGames.get(m.chat)

    if (sub === 'cancelar') {
      if (!g) return m.reply('_No hay partida de Desconfío._')
      mentirosoGames.delete(m.chat)
      return m.reply('❌ _Partida cancelada._')
    }
    if (sub === 'unirme' || sub === 'unirse' || sub === 'entrar') {
      if (!g || g.estado !== 'sala') return m.reply(`_Crea una sala con *${usedPrefix}desconfio*._`)
      if (g.jugadores.includes(m.sender)) return m.reply('_Ya estás dentro._')
      if (g.jugadores.length >= 6) return m.reply('_Máximo 6 jugadores._')
      g.jugadores.push(m.sender)
      return m.reply(`🃏 _${tag(m.sender)} se unió a Desconfío (${g.jugadores.length}/6)._`, { mentions: [m.sender] })
    }
    if (sub === 'empezar' || sub === 'iniciar') {
      if (!g || g.estado !== 'sala') return m.reply('_No hay sala abierta._')
      if (g.jugadores.length < 2) return m.reply('_Se necesitan al menos *2 jugadores*._')
      const mazo = []
      for (const r of RANGOS) for (const p of PALOS) mazo.push({ r, p })
      const barajado = barajar(mazo)
      g.manos = {}
      g.jugadores.forEach(j => { g.manos[j] = [] })
      barajado.forEach((carta, i) => {
        g.manos[g.jugadores[i % g.jugadores.length]].push(carta)
      })
      g.estado = 'jugando'
      g.turno = 0
      g.pila = []
      g.ultimo = null

      for (const j of g.jugadores) {
        await enviarPrivado(conn, m.chat, j,
          `🃏 *Tus cartas en Desconfío (${g.manos[j].length}):*\n\n${fmtManoDM(g.manos[j])}`
        )
      }
      const primero = g.jugadores[0]
      return m.reply(
        `🃏 *¡Desconfío iniciado!* Cada jugador recibió sus cartas al privado.\n` +
        `- _Turno de:_ ${tag(primero)}\n` +
        `- _Para jugar:_ *${usedPrefix}desconfio jugar <números_de_carta> <rango>*\n  _(Ej: \`${usedPrefix}desconfio jugar 1 2 ases\`)_\n` +
        `- _Para acusar mentira:_ *${usedPrefix}desconfio acusar*`,
        { mentions: [primero] }
      )
    }
    if (sub === 'jugar') {
      if (!g || g.estado !== 'jugando') return m.reply('_No hay partida activa._')
      const actual = g.jugadores[g.turno]
      if (m.sender !== actual) return m.reply(`_Es el turno de ${tag(actual)}._`, { mentions: [actual] })
      if (args.length < 3) return m.reply(`_Uso: *${usedPrefix}desconfio jugar <índices> <rango>* (ej: \`1 2 ases\`)_`)

      const rangoRaw = norm(args[args.length - 1])
      const rangoDecl = aliasRango[rangoRaw]
      if (!rangoDecl) return m.reply('_Rango inválido. Usa: A/ases, 2..10, J, Q, K._')

      const idxs = [...new Set(args.slice(1, -1).map(n => Number(n) - 1))]
      const mano = g.manos[m.sender]
      if (!idxs.length || idxs.length > 4 || idxs.some(i => !Number.isInteger(i) || i < 0 || i >= mano.length)) {
        return m.reply(`_Índices inválidos. Tienes ${mano.length} cartas (mira tu privado)._`)
      }

      const jugadas = idxs.sort((a, b) => b - a).map(i => mano.splice(i, 1)[0])
      g.pila.push(...jugadas)
      g.ultimo = { jugador: m.sender, rango: rangoDecl, cartas: jugadas }

      if (!mano.length) {
        mentirosoGames.delete(m.chat)
        premiar([m.sender], 200, 55)
        return m.reply(`🏆 _¡${tag(m.sender)} se quedó sin cartas y ganó Desconfío! (+200 🪙)_`, { mentions: [m.sender] })
      }

      await enviarPrivado(conn, m.chat, m.sender, `🃏 *Tus cartas restantes (${mano.length}):*\n${fmtManoDM(mano)}`)
      g.turno = (g.turno + 1) % g.jugadores.length
      const sig = g.jugadores[g.turno]
      return m.reply(
        `🃏 _${tag(m.sender)} jugó *${jugadas.length}* carta(s) declarando *${rangoDecl}* (Mesa: ${g.pila.length} cartas)._\n` +
        `- _Turno de:_ ${tag(sig)} | _¿Miente? Usa *${usedPrefix}desconfio acusar*_`,
        { mentions: [m.sender, sig] }
      )
    }
    if (sub === 'acusar' || sub === 'dudar') {
      if (!g || g.estado !== 'jugando' || !g.ultimo) return m.reply('_No hay jugada reciente para acusar._')
      if (m.sender === g.ultimo.jugador) return m.reply('_No puedes acusarte a ti mismo._')
      const mintio = g.ultimo.cartas.some(c => c.r !== g.ultimo.rango)
      const castigado = mintio ? g.ultimo.jugador : m.sender
      g.manos[castigado].push(...g.pila)
      const reveladas = g.ultimo.cartas.map(c => `${c.r}${c.p}`).join(' ')
      const cantPila = g.pila.length
      g.pila = []
      g.ultimo = null

      await enviarPrivado(conn, m.chat, castigado,
        `🃏 *Te llevaste ${cantPila} cartas. Tu mano actual (${g.manos[castigado].length}):*\n${fmtManoDM(g.manos[castigado])}`
      )
      return m.reply(
        `🔍 _Las cartas eran: *${reveladas}*._\n` +
        `${mintio ? `🤥 _¡${tag(castigado)} MINTIÓ!_` : `😎 _¡Era verdad! ${tag(castigado)} se equivocó!_`}\n` +
        `_Se lleva las *${cantPila}* cartas de la mesa. Turno de ${tag(g.jugadores[g.turno])}._`,
        { mentions: [castigado, g.jugadores[g.turno]] }
      )
    }

    if (g) return m.reply(`_Ya hay una partida aquí. Usa *${usedPrefix}desconfio unirme / empezar / jugar / acusar*._`)
    mentirosoGames.set(m.chat, { chat: m.chat, creador: m.sender, estado: 'sala', jugadores: [m.sender], manos: {}, pila: [], turno: 0, ultimo: null })
    return m.reply(`🃏 *Sala de Desconfío abierta* (2–6 jugadores)\n- _Unirse:_ *${usedPrefix}desconfio unirme*\n- _Iniciar:_ *${usedPrefix}desconfio empezar*\n_(El bot repartirá las cartas por privado a cada jugador)_`)
  }
}

// Responder acciones nocturnas de Mafia directo desde el privado sin prefijo
handler.before = async (m, { conn }) => {
  if (m.isGroup || m.fromMe || !m.text) return false
  const t = norm(m.text)
  const match = t.match(/^(matar|ver|proteger)\s+(\d+)$/)
  if (!match) return false

  const sender = normalizeJid(m.sender)
  const g = [...mafiaGames.values()].find(x => x.estado === 'jugando' && x.fase === 'noche' && x.vivos.includes(sender))
  if (!g) return false

  const [, accion, numStr] = match
  const idx = Number(numStr) - 1
  if (!Number.isInteger(idx) || idx < 0 || idx >= g.vivos.length) {
    await m.reply(`_Número inválido. Elige del 1 al ${g.vivos.length}._`)
    return true
  }
  const target = g.vivos[idx]
  const rol = g.roles[sender]

  if (accion === 'matar' && rol === 'Lobo') {
    g.nightActions.kill = target
    await m.reply(`🐺 _Elegiste eliminar a @${target.split('@')[0]} esta noche._`)
  } else if (accion === 'ver' && rol === 'Vidente') {
    g.nightActions.investigated = true
    await m.reply(`🔮 _El rol de @${target.split('@')[0]} es:_ *${g.roles[target]}*`)
  } else if (accion === 'proteger' && rol === 'Médico') {
    g.nightActions.save = target
    await m.reply(`🩺 _Protegerás a @${target.split('@')[0]} esta noche._`)
  } else {
    return false
  }

  const hayLobo = g.vivos.some(j => g.roles[j] === 'Lobo')
  const hayMedico = g.vivos.some(j => g.roles[j] === 'Médico')
  const listoLobo = !hayLobo || Boolean(g.nightActions.kill)
  const listoMedico = !hayMedico || Boolean(g.nightActions.save)

  if (listoLobo && listoMedico) {
    await resolverNocheMafia(conn, g)
  }
  return true
}

handler.command = ['mafia', 'lobo', 'espia', 'spyfall', 'desconfio', 'bluff', 'cartasmentira']

export default handler
