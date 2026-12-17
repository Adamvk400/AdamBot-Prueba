import { incrementarProgresoMision } from '../../lib/helpers/botMonitor.js'
import { evaluateAchievements } from '../../lib/helpers/achievements.js'
import { addExp } from '../../lib/level.js'

const bjGames = new Map()
const minesGames = new Map()
const wordleGames = new Map()
const guessGames = new Map()

const WORDLE_WORDS = [
  'PERRO', 'GATOS', 'LIBRO', 'MUNDO', 'PLAYA', 'NOCHE', 'FUEGO', 'AGUA', 'TIERRA',
  'CAMPO', 'VERDE', 'NEGRO', 'ROJAS', 'LUCES', 'SONAR', 'VIVIR', 'CANTAR', 'AMIGO',
  'CIELO', 'NUBES', 'LLAVE', 'PLATA', 'BRISA', 'MONTE', 'SELVA', 'TIGRE', 'COBRA',
  'RELOJ', 'PIANO', 'LETRA', 'SUELO', 'SILLA', 'MESAS', 'FRUTA', 'LIMON', 'MANGO'
].filter(w => w.length === 5)

const barajaBJ = () => {
  const palos = ['♠️', '♥️', '♦️', '♣️']
  const vals = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
  const mazo = []
  for (const p of palos) for (const v of vals) mazo.push({ p, v })
  for (let i = mazo.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[mazo[i], mazo[j]] = [mazo[j], mazo[i]]
  }
  return mazo
}

const valorBJ = mano => {
  let total = 0, ases = 0
  for (const c of mano) {
    if (c.v === 'A') { total += 11; ases++ }
    else if (['J', 'Q', 'K'].includes(c.v)) total += 10
    else total += Number(c.v)
  }
  while (total > 21 && ases > 0) { total -= 10; ases-- }
  return total
}

const fmtMano = mano => mano.map(c => `[${c.v}${c.p}]`).join(' ')

const respuestas8Ball = [
  'Sí, definitivamente. ✅', 'Sin duda alguna. ✨', 'Es muy probable. 👍',
  'Las señales dicen que sí. 🔮', 'Pregunta de nuevo más tarde. ⏳',
  'No cuentes con ello. ❌', 'Mi respuesta es no. 🚫', 'Muy dudoso. 🤔',
  'Concéntrate y vuelve a preguntar. 🌀', '¡Por supuesto! 🔥'
]

let handler = async (m, { args, text, command, usedPrefix, user }) => {
  const cmd = command.toLowerCase()
  const key = `${m.chat}|${m.sender}`

  // ===== BOLA 8 =====
  if (cmd === 'bola8' || cmd === '8ball') {
    if (!text.trim()) return m.reply(`_Hazme una pregunta, ej: *${usedPrefix + command} ¿Voy a ganar hoy?*_ 🎱`)
    const resp = respuestas8Ball[Math.floor(Math.random() * respuestas8Ball.length)]
    return m.reply(`🎱 *Pregunta:* ${text.trim()}\n*Respuesta:* _${resp}_`)
  }

  // ===== BLACKJACK =====
  if (cmd === 'blackjack' || cmd === 'veintiuna') {
    const sub = (args[0] || '').toLowerCase()
    const g = bjGames.get(key)

    if (g && ['pedir', 'hit', 'carta', 'plantarse', 'stand', 'quedarme'].includes(sub)) {
      if (['pedir', 'hit', 'carta'].includes(sub)) {
        g.player.push(g.deck.pop())
        const pts = valorBJ(g.player)
        if (pts > 21) {
          bjGames.delete(key)
          return m.reply(`🃏 *Tus cartas:* ${fmtMano(g.player)} (*${pts}*)\n💥 _¡Te pasaste de 21! Perdiste *${g.bet}* monedas._`)
        }
        return m.reply(
          `🃏 *Tus cartas:* ${fmtMano(g.player)} (*${pts}*)\n` +
          `🎩 *Dealer:* ${fmtMano([g.dealer[0]])} [?]\n\n` +
          `_${usedPrefix}blackjack pedir | ${usedPrefix}blackjack plantarse_`
        )
      }

      // Plantarse
      while (valorBJ(g.dealer) < 17) g.dealer.push(g.deck.pop())
      const pPts = valorBJ(g.player)
      const dPts = valorBJ(g.dealer)
      bjGames.delete(key)
      incrementarProgresoMision(user, 'games', 1)

      let resTxt = ''
      if (dPts > 21 || pPts > dPts) {
        const win = g.bet * 2
        user.coins += win
        user.stats = user.stats || { messages: 0, commands: 0, gamesWon: 0 }
        user.stats.gamesWon += 1
        addExp(user, 25)
        evaluateAchievements(user)
        resTxt = `🏆 _¡Ganaste *${win}* monedas!_`
      } else if (pPts === dPts) {
        user.coins += g.bet
        resTxt = `🤝 _Empate. Recuperas tus *${g.bet}* monedas._`
      } else {
        resTxt = `😿 _Ganó el dealer. Perdiste *${g.bet}* monedas._`
      }

      return m.reply(
        `🃏 *Tus cartas:* ${fmtMano(g.player)} (*${pPts}*)\n` +
        `🎩 *Dealer:* ${fmtMano(g.dealer)} (*${dPts}*)\n\n${resTxt}`
      )
    }

    if (g) return m.reply(`_Ya tienes una partida de Blackjack activa. Usa *${usedPrefix}bj pedir* o *${usedPrefix}bj plantarse*._`)
    const bet = Number(args[0]) || 100
    if (!Number.isInteger(bet) || bet < 50) return m.reply(`_Apuesta mínima: 50 monedas. Ej: *${usedPrefix}bj 200*_`)
    if (user.coins < bet) return m.reply(`_No tienes *${bet}* monedas._`)

    user.coins -= bet
    const deck = barajaBJ()
    const player = [deck.pop(), deck.pop()]
    const dealer = [deck.pop(), deck.pop()]
    const pPts = valorBJ(player)
    if (pPts === 21) {
      const win = Math.round(bet * 2.5)
      user.coins += win
      incrementarProgresoMision(user, 'games', 1)
      return m.reply(`🃏 *BLACKJACK NATURAL!* ${fmtMano(player)} (*21*)\n🎉 _Ganaste *${win}* monedas!_`)
    }
    bjGames.set(key, { deck, player, dealer, bet })
    return m.reply(
      `🃏 *Blackjack (Apuesta: ${bet} 🪙)*\n` +
      `👤 *Tus cartas:* ${fmtMano(player)} (*${pPts}*)\n` +
      `🎩 *Dealer:* ${fmtMano([dealer[0]])} [?]\n\n` +
      `_${usedPrefix}bj pedir | ${usedPrefix}bj plantarse_`
    )
  }

  // ===== BUSCAMINAS =====
  if (cmd === 'buscaminas' || cmd === 'mines') {
    const sub = (args[0] || '').toLowerCase()
    const g = minesGames.get(key)

    if (g && sub === 'retirar') {
      minesGames.delete(key)
      const premio = Math.round(g.bet * g.mult)
      user.coins += premio
      incrementarProgresoMision(user, 'games', 1)
      return m.reply(`💎 _¡Te retiraste a tiempo y ganaste *${premio}* monedas (x${g.mult.toFixed(2)})!_`)
    }

    if (g && /^\d+$/.test(sub)) {
      const pos = Number(sub) - 1
      if (pos < 0 || pos >= 9) return m.reply('_Elige una casilla del *1* al *9*._')
      if (g.opened.includes(pos)) return m.reply('_Esa casilla ya está abierta._')
      if (g.bombs.includes(pos)) {
        minesGames.delete(key)
        return m.reply(`💣 _¡BOOM! Había una bomba en la casilla *${pos + 1}*. Perdiste *${g.bet}* monedas._`)
      }
      g.opened.push(pos)
      g.mult += 0.45
      const grid = Array.from({ length: 9 }, (_, i) => g.opened.includes(i) ? '💎' : `${i + 1}️⃣`)
      const tablero = `${grid.slice(0, 3).join('')}\n${grid.slice(3, 6).join('')}\n${grid.slice(6, 9).join('')}`
      if (g.opened.length >= 7) {
        minesGames.delete(key)
        const premio = Math.round(g.bet * g.mult)
        user.coins += premio
        return m.reply(`${tablero}\n\n🏆 _¡Despejaste todas las gemas y ganaste *${premio}* monedas!_`)
      }
      return m.reply(
        `${tablero}\n\n💎 _¡Gema encontrada! Multiplicador: *x${g.mult.toFixed(2)}*_\n` +
        `_${usedPrefix}mines <1-9> para seguir o *${usedPrefix}mines retirar* para cobrar *${Math.round(g.bet * g.mult)}* 🪙_`
      )
    }

    if (g) return m.reply(`_Ya tienes un Buscaminas activo. Usa *${usedPrefix}mines <1-9>* o *${usedPrefix}mines retirar*._`)
    const bet = Number(args[0]) || 100
    if (!Number.isInteger(bet) || bet < 50) return m.reply(`_Apuesta mínima: 50 monedas. Ej: *${usedPrefix}mines 150*_`)
    if (user.coins < bet) return m.reply(`_No tienes *${bet}* monedas._`)

    user.coins -= bet
    const indices = [0, 1, 2, 3, 4, 5, 6, 7, 8].sort(() => Math.random() - 0.5)
    minesGames.set(key, { bet, bombs: indices.slice(0, 2), opened: [], mult: 1 })
    return m.reply(
      `💣 *Buscaminas (Apuesta: ${bet} 🪙 | 2 bombas)*\n1️⃣2️⃣3️⃣\n4️⃣5️⃣6️⃣\n7️⃣8️⃣9️⃣\n\n` +
      `_Elige una casilla con *${usedPrefix}mines <1-9>*_`
    )
  }

  // ===== WORDLE ESPAÑOL =====
  if (cmd === 'wordle' || cmd === 'palabradeldia') {
    const intento = (args[0] || '').toUpperCase().normalize('NFD').replace(/\p{M}/gu, '')
    let g = wordleGames.get(key)

    if (!g) {
      const target = WORDLE_WORDS[Math.floor(Math.random() * WORDLE_WORDS.length)]
      g = { target, tries: [] }
      wordleGames.set(key, g)
      if (!intento) {
        return m.reply(`🟩 *WORDLE ESPAÑOL* 🟨\n_Adivina la palabra de *5 letras* en 6 intentos._\n_Escribe: *${usedPrefix}wordle PERRO*_`)
      }
    }

    if (!/^[A-Z]{5}$/.test(intento)) {
      return m.reply(`_Escribe una palabra de exactamente *5 letras*, ej: *${usedPrefix}wordle MUNDO*_`)
    }

    const res = []
    for (let i = 0; i < 5; i++) {
      if (intento[i] === g.target[i]) res.push('🟩')
      else if (g.target.includes(intento[i])) res.push('🟨')
      else res.push('⬛')
    }
    g.tries.push(`${res.join('')} \`${intento}\``)

    if (intento === g.target) {
      wordleGames.delete(key)
      const premio = 150
      user.coins += premio
      addExp(user, 35)
      incrementarProgresoMision(user, 'games', 1)
      return m.reply(`${g.tries.join('\n')}\n\n🎉 _¡Adivinaste *${g.target}*! Ganaste *+${premio}* monedas y *+35 XP*._`)
    }

    if (g.tries.length >= 6) {
      wordleGames.delete(key)
      return m.reply(`${g.tries.join('\n')}\n\n❌ _Se acabaron los intentos. La palabra era *${g.target}*._`)
    }

    return m.reply(`${g.tries.join('\n')}\n\n_Intentos: ${g.tries.length}/6_`)
  }

  // ===== ADIVINA EL NÚMERO =====
  if (cmd === 'adivinanumero' || cmd === 'guessnum') {
    const num = Number(args[0])
    let g = guessGames.get(key)
    if (!g) {
      g = { target: Math.floor(Math.random() * 100) + 1, tries: 0 }
      guessGames.set(key, g)
      if (!Number.isInteger(num)) {
        return m.reply(`🔢 _He pensado un número del *1 al 100*. Tienes 7 intentos._\n_Usa *${usedPrefix + command} <número>*_`)
      }
    }
    if (!Number.isInteger(num) || num < 1 || num > 100) return m.reply('_Ingresa un número del 1 al 100._')
    g.tries++
    if (num === g.target) {
      guessGames.delete(key)
      const coins = Math.max(40, 160 - g.tries * 15)
      user.coins += coins
      addExp(user, 25)
      return m.reply(`🎯 _¡Correcto! Era el *${g.target}* (en ${g.tries} intentos). Ganaste *+${coins}* monedas!_`)
    }
    if (g.tries >= 7) {
      guessGames.delete(key)
      return m.reply(`❌ _Sin intentos! El número era *${g.target}*._`)
    }
    return m.reply(`${num < g.target ? '⬆️ *Más alto*' : '⬇️ *Más bajo*'} _(${7 - g.tries} intentos restantes)_`)
  }
}

handler.command = [
  'bola8', '8ball',
  'blackjack', 'veintiuna',
  'buscaminas', 'mines',
  'wordle', 'palabradeldia',
  'adivinanumero', 'guessnum'
]
handler.registered = true

export default handler
