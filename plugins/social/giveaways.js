import { tag, formatTime } from '../../lib/simple.js'
import { initUser } from '../../lib/database.js'
import { caja } from '../../lib/helpers/caja.js'

const sorteosActivos = new Map()

function parseDuracion(str) {
  const m = String(str || '').trim().match(/^(\d+)(s|m|h)$/i)
  if (!m) return null
  const val = Number(m[1])
  const unit = m[2].toLowerCase()
  const mult = unit === 's' ? 1000 : unit === 'm' ? 60_000 : 3600_000
  const ms = val * mult
  if (ms < 10_000 || ms > 24 * 3600_000) return null
  return ms
}

async function cerrarSorteo(conn, chatId) {
  const s = sorteosActivos.get(chatId)
  if (!s) return
  clearTimeout(s.timer)
  sorteosActivos.delete(chatId)

  if (!s.participants.length) {
    return conn.sendMessage(chatId, {
      text: `🎉 _El sorteo de *${s.prize}* terminó sin participantes._ 😿`
    }).catch(() => {})
  }

  const pool = [...s.participants]
  const winners = []
  const count = Math.min(s.winners, pool.length)
  for (let i = 0; i < count; i++) {
    const idx = Math.floor(Math.random() * pool.length)
    winners.push(pool.splice(idx, 1)[0])
  }

  // Si el premio indica monedas o diamantes y el creador apostó de su saldo, ya se descontó al crear
  if (s.coinReward > 0) {
    const cada = Math.floor(s.coinReward / winners.length)
    for (const w of winners) {
      const u = initUser(w)
      u.coins += cada
    }
  }

  const lista = winners.map((w, i) => ` ${i + 1}. 🏆 ${tag(w)}`).join('\n')
  await conn.sendMessage(chatId, {
    text:
      `${caja(' 🎉 *「 GANADORES DEL SORTEO 」* 🎉', [
        ` _Premio:_ *${s.prize}*`,
        ` _Participantes:_ *${s.participants.length}*`,
        '',
        lista
      ])}\n\n_¡Felicidades a los ganadores!_ 🥳`,
    mentions: winners
  }).catch(() => {})
}

let handler = async (m, { conn, args, command, usedPrefix, user }) => {
  const cmd = command.toLowerCase()

  if (cmd === 'crearsorteo' || cmd === 'giveaway') {
    if (!(m.isAdmin || m.isOwner)) return m.reply(global.messages.admin)
    if (sorteosActivos.has(m.chat)) {
      return m.reply(`_Ya hay un sorteo activo en este grupo. Usa *${usedPrefix}versorteo* o *${usedPrefix}finalizarsorteo*._`)
    }
    const ms = parseDuracion(args[0])
    const winners = Number(args[1])
    const prize = args.slice(2).join(' ').trim()
    if (!ms || !Number.isInteger(winners) || winners < 1 || winners > 10 || !prize) {
      return m.reply(
        `_Uso: *${usedPrefix + command} <tiempo: 30s/5m/1h> <ganadores 1-10> <premio>*_\n` +
        `_Ejemplo: *${usedPrefix + command} 5m 1 500 monedas*_`
      )
    }

    let coinReward = 0
    const coinMatch = prize.match(/^(\d+)\s*monedas?$/i)
    if (coinMatch) {
      const amt = Number(coinMatch[1])
      if (amt > 0 && user.coins >= amt) {
        user.coins -= amt
        coinReward = amt
      }
    }

    const timer = setTimeout(() => cerrarSorteo(conn, m.chat), ms)
    sorteosActivos.set(m.chat, {
      prize,
      winners,
      coinReward,
      creator: m.sender,
      participants: [],
      endsAt: Date.now() + ms,
      timer
    })

    return m.reply(
      `${caja(' 🎁 *「 NUEVO SORTEO 」* 🎁', [
        ` _Premio:_ *${prize}*`,
        ` _Ganadores:_ *${winners}* 🏆`,
        ` _Duración:_ *${formatTime(ms)}* ⏳`,
        ` _Organizador:_ ${tag(m.sender)}`
      ])}\n\n_Escribe *${usedPrefix}participar* para entrar al sorteo!_ 🎉`,
      { mentions: [m.sender] }
    )
  }

  if (cmd === 'participar' || cmd === 'unirsesorteo' || cmd === 'entrar') {
    const s = sorteosActivos.get(m.chat)
    if (!s) return m.reply(`_No hay ningún sorteo activo en este momento._`)
    if (s.participants.includes(m.sender)) {
      return m.reply(`_Ya estás participando en el sorteo de *${s.prize}*!_ 🎟️`)
    }
    s.participants.push(m.sender)
    return m.reply(
      `🎟️ _¡${tag(m.sender)} se unió al sorteo de *${s.prize}*! (Total: *${s.participants.length}*)_`,
      { mentions: [m.sender] }
    )
  }

  if (cmd === 'versorteo' || cmd === 'listaparticipantes') {
    const s = sorteosActivos.get(m.chat)
    if (!s) return m.reply('_No hay ningún sorteo activo en este grupo._')
    const restante = Math.max(0, s.endsAt - Date.now())
    return m.reply(
      caja(' 🎁 *「 SORTEO ACTIVO 」* 🎁', [
        ` _Premio:_ *${s.prize}*`,
        ` _Ganadores:_ *${s.winners}*`,
        ` _Tiempo restante:_ *${formatTime(restante)}* ⏳`,
        ` _Participantes:_ *${s.participants.length}*`
      ]) + `\n\n_Únete con *${usedPrefix}participar*_`
    )
  }

  if (cmd === 'finalizarsorteo' || cmd === 'sortearahora') {
    const s = sorteosActivos.get(m.chat)
    if (!s) return m.reply('_No hay ningún sorteo activo._')
    if (s.creator !== m.sender && !m.isAdmin && !m.isOwner) {
      return m.reply('_Solo el organizador o un administrador puede finalizar el sorteo._')
    }
    return cerrarSorteo(conn, m.chat)
  }
}

handler.command = [
  'crearsorteo', 'giveaway',
  'participar', 'unirsesorteo', 'entrar',
  'versorteo', 'listaparticipantes',
  'finalizarsorteo', 'sortearahora'
]
handler.group = true
handler.registered = true

export default handler
