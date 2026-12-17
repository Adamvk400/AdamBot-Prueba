import { getTarget, tag } from '../../lib/simple.js'
import { initUser } from '../../lib/database.js'
import { incrementarProgresoMision } from '../../lib/helpers/botMonitor.js'
import { evaluateAchievements } from '../../lib/helpers/achievements.js'
import { addExp } from '../../lib/level.js'

const c4Partidas = new Map()
const duelos = new Map()
const papaPartidas = new Map()

// --- CONECTA 4 ---
const COLS = 7
const ROWS = 6
const EMPTY = '⚪'
const P1 = '🔴'
const P2 = '🟡'
const NUMS = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣']

const crearTablero = () => Array.from({ length: ROWS }, () => Array(COLS).fill(EMPTY))
const renderTablero = board => board.map(r => r.join('')).join('\n') + '\n' + NUMS.join('')

function hayGanadorC4(b, ficha) {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (b[r][c] !== ficha) continue
      if (c + 3 < COLS && b[r][c + 1] === ficha && b[r][c + 2] === ficha && b[r][c + 3] === ficha) return true
      if (r + 3 < ROWS && b[r + 1][c] === ficha && b[r + 2][c] === ficha && b[r + 3][c] === ficha) return true
      if (r + 3 < ROWS && c + 3 < COLS && b[r + 1][c + 1] === ficha && b[r + 2][c + 2] === ficha && b[r + 3][c + 3] === ficha) return true
      if (r + 3 < ROWS && c - 3 >= 0 && b[r + 1][c - 1] === ficha && b[r + 2][c - 2] === ficha && b[r + 3][c - 3] === ficha) return true
    }
  }
  return false
}

let handler = async (m, { conn, args, text, command, usedPrefix, user }) => {
  const cmd = command.toLowerCase()

  // ===== CONECTA 4 =====
  if (cmd === 'conecta4' || cmd === 'c4') {
    const sub = (args[0] || '').toLowerCase()

    if (sub === 'rendirse' || sub === 'cancelar') {
      const g = c4Partidas.get(m.chat)
      if (!g) return m.reply('_No hay ninguna partida de Conecta 4 activa._')
      if (g.p1 !== m.sender && g.p2 !== m.sender && !m.isAdmin) return m.reply('_No estás en esta partida._')
      c4Partidas.delete(m.chat)
      if (g.bet > 0 && g.started) {
        const winner = m.sender === g.p1 ? g.p2 : g.p1
        initUser(winner).coins += g.bet * 2
        return m.reply(`🏳️ _${tag(m.sender)} se rindió. ${tag(winner)} gana *${g.bet * 2}* monedas._`, { mentions: [m.sender, winner] })
      }
      if (g.bet > 0 && !g.started) initUser(g.p1).coins += g.bet
      return m.reply('❌ _Partida de Conecta 4 cancelada._')
    }

    const g = c4Partidas.get(m.chat)

    if (sub === 'aceptar') {
      if (!g || g.started) return m.reply('_No hay ningún reto de Conecta 4 pendiente._')
      if (g.p2 !== m.sender) return m.reply('_Este reto no es para ti._')
      if (g.bet > 0 && user.coins < g.bet) return m.reply(`_Necesitas *${g.bet}* monedas para aceptar._`)
      if (g.bet > 0) user.coins -= g.bet
      g.started = true
      return m.reply(
        `🔴 *¡Conecta 4 iniciado!* 🟡\n${renderTablero(g.board)}\n\n` +
        `_Turno de:_ ${tag(g.turn)} (${g.turn === g.p1 ? P1 : P2})\n` +
        `_Juega con *${usedPrefix}c4 <1-7>*_`,
        { mentions: [g.p1, g.p2] }
      )
    }

    if (g?.started && /^[1-7]$/.test(sub)) {
      if (g.turn !== m.sender) return m.reply(`_Es el turno de ${tag(g.turn)}._`, { mentions: [g.turn] })
      const col = Number(sub) - 1
      let row = -1
      for (let r = ROWS - 1; r >= 0; r--) {
        if (g.board[r][col] === EMPTY) { row = r; break }
      }
      if (row === -1) return m.reply('_Esa columna está llena, elige otra._')
      const ficha = m.sender === g.p1 ? P1 : P2
      g.board[row][col] = ficha

      if (hayGanadorC4(g.board, ficha)) {
        c4Partidas.delete(m.chat)
        const uWin = initUser(m.sender)
        uWin.stats = uWin.stats || { messages: 0, commands: 0, gamesWon: 0 }
        uWin.stats.gamesWon += 1
        incrementarProgresoMision(uWin, 'games', 1)
        const prize = g.bet > 0 ? g.bet * 2 : 120
        uWin.coins += prize
        addExp(uWin, 50)
        evaluateAchievements(uWin)
        return m.reply(
          `${renderTablero(g.board)}\n\n🏆 _¡${tag(m.sender)} ganó en Conecta 4! (+${prize} 🪙, +50 XP)_`,
          { mentions: [g.p1, g.p2] }
        )
      }

      if (g.board[0].every(c => c !== EMPTY)) {
        c4Partidas.delete(m.chat)
        if (g.bet > 0) {
          initUser(g.p1).coins += g.bet
          initUser(g.p2).coins += g.bet
        }
        return m.reply(`${renderTablero(g.board)}\n\n🤝 _¡Empate en Conecta 4!_`)
      }

      g.turn = m.sender === g.p1 ? g.p2 : g.p1
      return m.reply(
        `${renderTablero(g.board)}\n\n_Turno de:_ ${tag(g.turn)} (${g.turn === g.p1 ? P1 : P2})`,
        { mentions: [g.turn] }
      )
    }

    if (g) return m.reply(`_Ya hay una partida de Conecta 4 en este grupo. Usa *${usedPrefix}c4 <1-7>* o *${usedPrefix}c4 cancelar*._`)

    const target = getTarget(m, '')
    if (!target) return m.reply(`_Menciona a un rival: *${usedPrefix}conecta4 @usuario [apuesta]*_`)
    const p2 = m.pn(target)
    if (p2 === m.sender) return m.reply('_No puedes jugar contra ti mismo._')

    const betArg = Number(text.replace(/@\d+/g, '').trim())
    const bet = Number.isInteger(betArg) && betArg > 0 ? betArg : 0
    if (bet > 0 && user.coins < bet) return m.reply(`_No tienes *${bet}* monedas para apostar._`)
    if (bet > 0) user.coins -= bet

    c4Partidas.set(m.chat, {
      p1: m.sender,
      p2,
      turn: m.sender,
      bet,
      started: false,
      board: crearTablero()
    })

    return m.reply(
      `🎮 _${tag(m.sender)} reta a ${tag(p2)} a *Conecta 4*${bet ? ` por *${bet}* monedas` : ''}!_\n` +
      `_${tag(p2)}, escribe *${usedPrefix}c4 aceptar* para comenzar._`,
      { mentions: [m.sender, p2] }
    )
  }

  // ===== DUELO RPG PVP =====
  if (cmd === 'duelo' || cmd === 'pvp') {
    const sub = (args[0] || '').toLowerCase()
    const d = duelos.get(m.chat)

    if (sub === 'cancelar' || sub === 'huir') {
      if (!d) return m.reply('_No hay ningún duelo activo._')
      if (d.p1 !== m.sender && d.p2 !== m.sender && !m.isAdmin) return m.reply('_No participas en este duelo._')
      duelos.delete(m.chat)
      if (d.bet > 0 && d.started) {
        const win = m.sender === d.p1 ? d.p2 : d.p1
        initUser(win).coins += d.bet * 2
        return m.reply(`🏃 _${tag(m.sender)} huyó del duelo. ${tag(win)} gana *${d.bet * 2}* monedas!_`, { mentions: [m.sender, win] })
      }
      if (d.bet > 0 && !d.started) initUser(d.p1).coins += d.bet
      return m.reply('❌ _Duelo cancelado._')
    }

    if (sub === 'aceptar') {
      if (!d || d.started) return m.reply('_No hay ningún duelo pendiente._')
      if (d.p2 !== m.sender) return m.reply('_Este reto no es para ti._')
      if (d.bet > 0 && user.coins < d.bet) return m.reply(`_Necesitas *${d.bet}* monedas._`)
      if (d.bet > 0) user.coins -= d.bet
      d.started = true
      return m.reply(
        `⚔️ *¡DUELO INICIADO!* ⚔️\n` +
        `${tag(d.p1)}: ❤️ ${d.hp[d.p1]} HP\n` +
        `${tag(d.p2)}: ❤️ ${d.hp[d.p2]} HP\n\n` +
        `_Turno de:_ ${tag(d.turn)}\n` +
        `_Acciones:_ *${usedPrefix}duelo atacar*, *${usedPrefix}duelo especial*, *${usedPrefix}duelo curar*`,
        { mentions: [d.p1, d.p2] }
      )
    }

    if (d?.started && ['atacar', 'especial', 'curar'].includes(sub)) {
      if (d.turn !== m.sender) return m.reply(`_Es el turno de ${tag(d.turn)}._`, { mentions: [d.turn] })
      const rival = m.sender === d.p1 ? d.p2 : d.p1
      let log = ''
      if (sub === 'atacar') {
        const dmg = Math.floor(Math.random() * 15) + 15
        d.hp[rival] = Math.max(0, d.hp[rival] - dmg)
        log = `🗡️ _${tag(m.sender)} atacó e hizo *${dmg}* de daño!_`
      } else if (sub === 'especial') {
        if (Math.random() < 0.65) {
          const dmg = Math.floor(Math.random() * 20) + 25
          d.hp[rival] = Math.max(0, d.hp[rival] - dmg)
          log = `💥 _¡Golpe crítico de ${tag(m.sender)}! *${dmg}* de daño!_`
        } else {
          log = `💨 _${tag(m.sender)} falló su ataque especial!_`
        }
      } else if (sub === 'curar') {
        const heal = Math.floor(Math.random() * 14) + 12
        d.hp[m.sender] = Math.min(100, d.hp[m.sender] + heal)
        log = `💚 _${tag(m.sender)} recuperó *+${heal} HP*._`
      }

      if (d.hp[rival] <= 0) {
        duelos.delete(m.chat)
        const uWin = initUser(m.sender)
        uWin.stats = uWin.stats || { messages: 0, commands: 0, gamesWon: 0 }
        uWin.stats.gamesWon += 1
        incrementarProgresoMision(uWin, 'games', 1)
        const prize = d.bet > 0 ? d.bet * 2 : 150
        uWin.coins += prize
        addExp(uWin, 55)
        evaluateAchievements(uWin)
        return m.reply(
          `${log}\n\n🏆 _¡${tag(m.sender)} venció a ${tag(rival)} y ganó *${prize}* monedas (+55 XP)!_`,
          { mentions: [m.sender, rival] }
        )
      }

      d.turn = rival
      return m.reply(
        `${log}\n\n` +
        `${tag(d.p1)}: ❤️ ${d.hp[d.p1]} HP | ${tag(d.p2)}: ❤️ ${d.hp[d.p2]} HP\n` +
        `_Turno de:_ ${tag(rival)}`,
        { mentions: [d.p1, d.p2] }
      )
    }

    if (d) return m.reply(`_Ya hay un duelo activo. Usa *${usedPrefix}duelo atacar/especial/curar* o *${usedPrefix}duelo cancelar*._`)

    const target = getTarget(m, '')
    if (!target) return m.reply(`_Menciona a un rival: *${usedPrefix + command} @usuario [apuesta]*_`)
    const p2 = m.pn(target)
    if (p2 === m.sender) return m.reply('_No puedes retarte a ti mismo._')

    const betArg = Number(text.replace(/@\d+/g, '').trim())
    const bet = Number.isInteger(betArg) && betArg > 0 ? betArg : 0
    if (bet > 0 && user.coins < bet) return m.reply(`_No tienes *${bet}* monedas para apostar._`)
    if (bet > 0) user.coins -= bet

    duelos.set(m.chat, {
      p1: m.sender,
      p2,
      turn: m.sender,
      bet,
      started: false,
      hp: { [m.sender]: 100, [p2]: 100 }
    })

    return m.reply(
      `⚔️ _${tag(m.sender)} desafía a ${tag(p2)} a un *Duelo PvP*${bet ? ` por *${bet}* monedas` : ''}!_\n` +
      `_${tag(p2)}, responde con *${usedPrefix}duelo aceptar*._`,
      { mentions: [m.sender, p2] }
    )
  }

  // ===== PAPA CALIENTE MULTIJUGADOR =====
  if (cmd === 'papacaliente' || cmd === 'hotpotato') {
    const sub = (args[0] || '').toLowerCase()
    const g = papaPartidas.get(m.chat)

    if (sub === 'unirme' || sub === 'entrar') {
      if (!g || g.started) return m.reply('_No hay sala abierta de Papa Caliente._')
      if (g.players.includes(m.sender)) return m.reply('_Ya estás en la sala._')
      g.players.push(m.sender)
      return m.reply(`🥔 _${tag(m.sender)} se unió a la Papa Caliente! (${g.players.length} jugadores)_`, { mentions: [m.sender] })
    }

    if (sub === 'pasar') {
      if (!g || !g.started) return m.reply('_No hay una partida activa._')
      if (g.holder !== m.sender) return m.reply(`_La papa la tiene ${tag(g.holder)}!_`, { mentions: [g.holder] })
      const otros = g.players.filter(p => p !== m.sender)
      if (!otros.length) return m.reply('_No hay a quién pasarla._')
      const siguiente = otros[Math.floor(Math.random() * otros.length)]
      g.holder = siguiente
      return m.reply(`🔥 _${tag(m.sender)} le pasó la papa caliente a ${tag(siguiente)}! Escribe *${usedPrefix}papacaliente pasar* rápido!_`, { mentions: [m.sender, siguiente] })
    }

    if (sub === 'empezar') {
      if (!g || g.started) return m.reply('_No hay sala lista para iniciar._')
      if (g.players.length < 2) return m.reply('_Se necesitan al menos 2 jugadores._')
      g.started = true
      g.holder = g.players[Math.floor(Math.random() * g.players.length)]
      const tiempo = (Math.floor(Math.random() * 16) + 15) * 1000
      g.timer = setTimeout(async () => {
        const cur = papaPartidas.get(m.chat)
        if (!cur) return
        papaPartidas.delete(m.chat)
        const perdedor = cur.holder
        const ganadores = cur.players.filter(p => p !== perdedor)
        for (const w of ganadores) {
          const uw = initUser(w)
          uw.coins += 80
          incrementarProgresoMision(uw, 'games', 1)
        }
        await conn.sendMessage(m.chat, {
          text: `💥 *¡BOOM!* 💥\n_La papa explotó en las manos de ${tag(perdedor)}!_\n_Los supervivientes ganan *+80 monedas* cada uno!_ 🎉`,
          mentions: cur.players
        }).catch(() => {})
      }, tiempo)

      return m.reply(
        `🥔🔥 _¡Comenzó la Papa Caliente!_\n` +
        `_La tiene ${tag(g.holder)} — ¡pásala rápido con *${usedPrefix}papacaliente pasar*!_`,
        { mentions: [g.holder] }
      )
    }

    if (g) return m.reply(`_Ya hay una partida de Papa Caliente. Usa *${usedPrefix}papacaliente unirme/empezar/pasar*._`)
    papaPartidas.set(m.chat, { players: [m.sender], started: false, holder: null, timer: null })
    return m.reply(
      `🥔 _*Sala de Papa Caliente abierta!*_\n` +
      `- _Únanse con *${usedPrefix}papacaliente unirme*_\n` +
      `- _Cuando haya 2+ jugadores, inicia con *${usedPrefix}papacaliente empezar*_`
    )
  }
}

handler.command = ['conecta4', 'c4', 'duelo', 'pvp', 'papacaliente', 'hotpotato']
handler.group = true
handler.registered = true

export default handler
