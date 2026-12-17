import { DAILY_QUESTS, WEEKLY_QUESTS, ITEMS, giveItem } from '../../lib/helpers/rpg.js'
import { incrementarProgresoMision } from '../../lib/helpers/botMonitor.js'
import { addExp, mensajeNivel } from '../../lib/level.js'
import { caja, separador } from '../../lib/helpers/caja.js'

let handler = async (m, { command, usedPrefix, user }) => {
  incrementarProgresoMision(user, 'commands', 0)
  const q = user.quests || {}
  q.daily ||= {}
  q.weekly ||= {}
  q.dailyClaimed ||= []
  q.weeklyClaimed ||= []

  const cmd = command.toLowerCase()

  if (cmd === 'misiones' || cmd === 'quests') {
    const fmt = (list, prog, claimed) => list.map(mision => {
      const actual = Math.min(mision.goal, prog[mision.key] || 0)
      const done = claimed.includes(mision.id)
      const ready = !done && actual >= mision.goal
      const estado = done ? '✅ Reclamada' : ready ? '🎁 ¡Lista para reclamar!' : `⏳ ${actual}/${mision.goal}`
      const premio = `${mision.reward.coins}🪙 ${mision.reward.diamonds}💎 ${mision.reward.exp}XP` + (mision.reward.item ? ` + ${ITEMS[mision.reward.item]?.emoji || '📦'}` : '')
      return ` *${mision.title}* — ${estado}\n   _${mision.desc}_ (${premio})`
    })

    const lineas = [
      ' 📅 *Misiones Diarias:*',
      ...fmt(DAILY_QUESTS, q.daily, q.dailyClaimed),
      separador,
      ' 🗓️ *Misiones Semanales:*',
      ...fmt(WEEKLY_QUESTS, q.weekly, q.weeklyClaimed)
    ]

    return m.reply(`${caja(' 📜 *「 MISIONES 」* 📜', lineas)}\n\n_Usa *${usedPrefix}reclamarmision* para cobrar las completadas._`)
  }

  if (cmd === 'reclamarmision' || cmd === 'claimquest') {
    let coins = 0, diamonds = 0, exp = 0, items = [], reclamadas = 0

    for (const mision of DAILY_QUESTS) {
      if (!q.dailyClaimed.includes(mision.id) && (q.daily[mision.key] || 0) >= mision.goal) {
        q.dailyClaimed.push(mision.id)
        coins += mision.reward.coins || 0
        diamonds += mision.reward.diamonds || 0
        exp += mision.reward.exp || 0
        if (mision.reward.item) { giveItem(user, mision.reward.item, 1); items.push(mision.reward.item) }
        reclamadas++
      }
    }

    for (const mision of WEEKLY_QUESTS) {
      if (!q.weeklyClaimed.includes(mision.id) && (q.weekly[mision.key] || 0) >= mision.goal) {
        q.weeklyClaimed.push(mision.id)
        coins += mision.reward.coins || 0
        diamonds += mision.reward.diamonds || 0
        exp += mision.reward.exp || 0
        if (mision.reward.item) { giveItem(user, mision.reward.item, 1); items.push(mision.reward.item) }
        reclamadas++
      }
    }

    if (!reclamadas) {
      return m.reply(`_No tienes misiones listas para reclamar. Revisa tu progreso con *${usedPrefix}misiones*._`)
    }

    user.coins += coins
    user.diamonds += diamonds
    const lvl = addExp(user, exp)
    const extra = items.length ? `\n- _Objetos:_ ${items.map(id => `1x ${ITEMS[id]?.emoji || '📦'} ${ITEMS[id]?.nombre || id}`).join(', ')}` : ''
    let msg = `🎉 _¡Reclamaste *${reclamadas}* misión(es)!_\n- _*+${coins}* monedas_ 🪙\n- _*+${diamonds}* diamantes_ 💎\n- _*+${exp}* XP_ ✨${extra}`
    if (lvl?.levelUp) msg += `\n\n${mensajeNivel(user, lvl)}`
    return m.reply(msg)
  }
}

handler.command = ['misiones', 'quests', 'reclamarmision', 'claimquest']
handler.registered = true

export default handler
