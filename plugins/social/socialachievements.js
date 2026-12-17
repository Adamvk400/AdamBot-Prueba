import { ACHIEVEMENTS, evaluateAchievements } from '../../lib/helpers/achievements.js'
import { isBotJid, tag } from '../../lib/simple.js'
import { caja } from '../../lib/helpers/caja.js'

let handler = async (m, { conn, command, user }) => {
  const cmd = command.toLowerCase()

  if (cmd === 'socialrank') {
    const users = global.db.data.users || {}
    const socialIds = new Set(ACHIEVEMENTS.filter(a => a.categoria === 'social').map(a => a.id))
    const ranking = Object.entries(users)
      .filter(([jid, u]) => u?.registered && !isBotJid(conn, jid))
      .map(([jid, u]) => ({
        jid,
        name: u.name || tag(jid),
        count: (u.achievements || []).filter(id => socialIds.has(id)).length,
        rep: u.rep || 0
      }))
      .sort((a, b) => b.count - a.count || b.rep - a.rep)
      .slice(0, 10)

    if (!ranking.length) return m.reply('_No hay datos sociales suficientes todavía._')
    const lineas = ranking.map((r, i) => ` ${i + 1}. *${r.name}* — ${r.count} logros sociales | ${r.rep} ⭐`)
    return m.reply(caja(' 🌟 *「 RANKING SOCIAL 」* 🌟', lineas))
  }

  evaluateAchievements(user, 'social')
  const sociales = ACHIEVEMENTS.filter(a => a.categoria === 'social')
  const desbloqueados = user.achievements || []
  const count = sociales.filter(a => desbloqueados.includes(a.id)).length
  const lineas = sociales.map(a => {
    const ok = desbloqueados.includes(a.id)
    return ` ${ok ? '✅' : '🔒'} ${a.emoji} *${a.nombre}* — _${a.desc}_`
  })
  return m.reply(caja(` 🤝 *「 LOGROS SOCIALES (${count}/${sociales.length}) 」* 🤝`, lineas))
}

handler.command = ['logrossociales', 'socialrank']
handler.registered = true

export default handler
