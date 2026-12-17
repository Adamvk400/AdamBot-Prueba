import { getTarget, tag, formatTime, isBotJid } from '../../lib/simple.js'
import { initUser, cuentaDe } from '../../lib/database.js'
import { evaluateAchievements } from '../../lib/helpers/achievements.js'
import { caja } from '../../lib/helpers/caja.js'

const CD_REP = 12 * 60 * 60_000

let handler = async (m, { conn, text, command, usedPrefix, user }) => {
  const cmd = command.toLowerCase()

  if (cmd === 'toprep') {
    const users = global.db.data.users || {}
    const ranking = Object.entries(users)
      .filter(([jid, u]) => u?.registered && !isBotJid(conn, jid) && (u.rep || 0) > 0)
      .map(([jid, u]) => ({ jid, name: u.name || tag(jid), rep: u.rep || 0 }))
      .sort((a, b) => b.rep - a.rep)
      .slice(0, 10)

    if (!ranking.length) return m.reply('_Nadie tiene puntos de reputación todavía._ ⭐')
    const medallas = ['🥇', '🥈', '🥉']
    const lineas = ranking.map((r, i) => ` ${medallas[i] || `${i + 1}.`} *${r.name}* — ⭐ *${r.rep}* rep`)
    return m.reply(caja(' ⭐ *「 TOP REPUTACIÓN 」* ⭐', lineas))
  }

  if (cmd === 'reputacion') {
    const target = m.pn(getTarget(m, text)) || m.sender
    const u = cuentaDe(target)
    if (!u?.registered) return m.reply(`_${tag(target)} no está registrado._`, { mentions: [target] })
    const hist = (u.repHistory || []).slice(-5).reverse()
    const lineas = [
      ` _Usuario:_ ${tag(target)}`,
      ` _Reputación total:_ *${u.rep || 0}* ⭐`,
      ` _Veces que dio rep:_ *${u.repGiven || 0}*`
    ]
    if (hist.length) {
      lineas.push(' _Últimos comentarios:_')
      for (const h of hist) lineas.push(` • ${h.delta > 0 ? '+1' : '-1'} de @${h.by.split('@')[0]}: _${h.reason}_`)
    }
    return m.reply(caja(' 🌟 *「 REPUTACIÓN 」* 🌟', lineas), {
      mentions: [target, ...hist.map(h => h.by)]
    })
  }

  // rep / darrep / +rep / -rep
  const target = getTarget(m, text)
  if (!target) {
    return m.reply(`_Menciona o responde a un usuario para darle reputación._\n_Ej: *${usedPrefix + command} @usuario buen amigo*_`)
  }
  const who = m.pn(target)
  if (who === m.sender) return m.reply('_No puedes darte reputación a ti mismo._')
  if (isBotJid(conn, target)) return m.reply('_¡Gracias! Pero mejor dásela a otro usuario._ 🤖')

  const falta = CD_REP - (Date.now() - (user.lastRep || 0))
  if (falta > 0) return m.reply(`_Podrás volver a dar reputación en *${formatTime(falta)}*._ ⏳`)

  const dest = initUser(who)
  if (!dest.registered) return m.reply(`_${tag(who)} debe estar registrado para recibir reputación._`, { mentions: [who] })

  const esNegativo = cmd === '-rep' || cmd === 'quitarrep'
  const delta = esNegativo ? -1 : 1
  const reason = text.replace(/@\d+/g, '').trim().slice(0, 80) || 'sin comentario'

  user.lastRep = Date.now()
  user.repGiven = (user.repGiven || 0) + 1
  dest.rep = (dest.rep || 0) + delta
  dest.repHistory = Array.isArray(dest.repHistory) ? dest.repHistory : []
  dest.repHistory.push({ by: m.sender, delta, reason, at: Date.now() })
  if (dest.repHistory.length > 20) dest.repHistory = dest.repHistory.slice(-20)

  evaluateAchievements(dest, 'social')
  return m.reply(
    `${delta > 0 ? '⭐' : '💢'} _${tag(m.sender)} le dio *${delta > 0 ? '+1' : '-1'} de reputación* a ${tag(who)}!_\n- _Comentario:_ ${reason}\n- _Reputación actual de ${tag(who)}:_ *${dest.rep}* ⭐`,
    { mentions: [m.sender, who] }
  )
}

handler.command = ['rep', 'darrep', '+rep', '-rep', 'quitarrep', 'reputacion', 'toprep']
handler.registered = true

export default handler
