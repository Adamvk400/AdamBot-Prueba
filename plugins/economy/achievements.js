import { ACHIEVEMENTS, evaluateAchievements } from '../../lib/helpers/achievements.js'
import { ITEMS } from '../../lib/helpers/rpg.js'
import { subirNivel, mensajeNivel } from '../../lib/level.js'
import { caja } from '../../lib/helpers/caja.js'

let handler = async (m, { command, usedPrefix, user }) => {
  const cmd = command.toLowerCase()
  const nuevos = evaluateAchievements(user)
  const lvl = subirNivel(user)

  if (cmd === 'reclamarlogros') {
    if (!nuevos.length) {
      return m.reply(`_No tienes nuevos logros desbloqueados en este momento. Usa *${usedPrefix}logros* para ver la lista._`)
    }
    const lineas = nuevos.map(a =>
      `- ${a.emoji} *${a.nombre}*: +${a.reward.coins || 0}🪙 +${a.reward.diamonds || 0}💎 +${a.reward.exp || 0}XP` +
      (a.reward.item ? ` + ${ITEMS[a.reward.item]?.emoji || '📦'}` : '')
    )
    let msg = `🏆 _¡Desbloqueaste *${nuevos.length}* logro(s)!_\n${lineas.join('\n')}`
    if (lvl?.levelUp) msg += `\n\n${mensajeNivel(user, lvl)}`
    return m.reply(msg)
  }

  const desbloqueados = user.achievements || []
  const lineas = ACHIEVEMENTS.map(a => {
    const ok = desbloqueados.includes(a.id)
    return ` ${ok ? '✅' : '🔒'} ${a.emoji} *${a.nombre}* — _${a.desc}_`
  })
  let extra = ''
  if (nuevos.length) {
    extra = `\n\n🎉 _¡Acabas de desbloquear ${nuevos.length} logro(s) nuevo(s) y recibiste tus recompensas!_`
  }
  return m.reply(
    `${caja(` 🏆 *「 LOGROS (${desbloqueados.length}/${ACHIEVEMENTS.length}) 」* 🏆`, lineas)}${extra}`
  )
}

handler.command = ['logros', 'achievements', 'reclamarlogros']
handler.registered = true

export default handler
