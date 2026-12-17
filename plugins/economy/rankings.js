import { tag, isBotJid } from '../../lib/simple.js'
import { getNeedExp } from '../../lib/level.js'
import { recompensasNivelHitos } from '../../lib/helpers/botMonitor.js'
import { ITEMS } from '../../lib/helpers/rpg.js'
import { caja } from '../../lib/helpers/caja.js'

const medallas = ['🥇', '🥈', '🥉']

let handler = async (m, { conn, command, user }) => {
  const cmd = command.toLowerCase()
  const users = global.db.data.users || {}

  if (['topxp', 'rankxp', 'niveles'].includes(cmd)) {
    if (!m.isGroup) return m.reply(global.messages.group)
    const miembros = new Set((m.participants || []).flatMap(p => [p.id, p.jid, p.phoneNumber]).filter(Boolean).map(j => m.pn(j)))
    const ranking = [...miembros]
      .filter(jid => !isBotJid(conn, jid) && users[jid]?.registered)
      .map(jid => ({ jid, level: users[jid].level || 1, exp: users[jid].exp || 0, role: users[jid].role || 'Novato' }))
      .sort((a, b) => b.level - a.level || b.exp - a.exp)
      .slice(0, 10)

    if (!ranking.length) return m.reply('_No hay usuarios registrados en este grupo todavía._')
    const lineas = ranking.map((r, i) =>
      ` ${medallas[i] || `${i + 1}.`} ${tag(r.jid)} — Nv.*${r.level}* (${r.exp}/${getNeedExp(r.level)} XP) [${r.role}]`
    )
    return m.reply(caja(' 📈 *「 RANKING DE NIVELES (GRUPO) 」* 📈', lineas), {
      mentions: ranking.map(r => r.jid)
    })
  }

  if (['topglobal', 'rankglobal', 'lbglobal'].includes(cmd)) {
    const ranking = Object.entries(users)
      .filter(([jid, u]) => u?.registered && !isBotJid(conn, jid))
      .map(([jid, u]) => ({ jid, name: u.name || tag(jid), level: u.level || 1, exp: u.exp || 0, role: u.role || 'Novato' }))
      .sort((a, b) => b.level - a.level || b.exp - a.exp)
      .slice(0, 15)

    if (!ranking.length) return m.reply('_No hay usuarios registrados en el bot._')
    const lineas = ranking.map((r, i) =>
      ` ${medallas[i] || `${i + 1}.`} *${r.name}* — Nv.*${r.level}* (${r.role})`
    )
    return m.reply(caja(' 🌍 *「 RANKING GLOBAL DE NIVELES 」* 🌍', lineas))
  }

  if (cmd === 'topricosglobal' || cmd === 'ricosglobal') {
    const ranking = Object.entries(users)
      .filter(([jid, u]) => u?.registered && !isBotJid(conn, jid))
      .map(([jid, u]) => ({ jid, name: u.name || tag(jid), total: (u.coins || 0) + (u.bank || 0) }))
      .filter(r => r.total > 0)
      .sort((a, b) => b.total - a.total)
      .slice(0, 15)

    if (!ranking.length) return m.reply('_Nadie tiene monedas registradas aún._')
    const lineas = ranking.map((r, i) =>
      ` ${medallas[i] || `${i + 1}.`} *${r.name}* — 💰 *${r.total}* monedas`
    )
    return m.reply(caja(' 🏦 *「 TOP RICOS GLOBAL 」* 🏦', lineas))
  }

  if (cmd === 'premiosnivel' || cmd === 'levelrewards') {
    const claimed = user.claimedLevelRewards || []
    const lineas = Object.entries(recompensasNivelHitos).map(([lvl, p]) => {
      const ok = claimed.includes(Number(lvl))
      const itemTxt = p.item && ITEMS[p.item] ? ` + ${ITEMS[p.item].emoji} ${ITEMS[p.item].nombre}` : ''
      return ` ${ok ? '✅' : '🎯'} *Nivel ${lvl}* (${p.title}): ${p.coins}🪙 ${p.diamonds}💎${itemTxt}`
    })
    return m.reply(caja(' 🎁 *「 RECOMPENSAS POR NIVEL 」* 🎁', lineas))
  }
}

handler.command = [
  'topxp', 'rankxp', 'niveles',
  'topglobal', 'rankglobal', 'lbglobal',
  'topricosglobal', 'ricosglobal',
  'premiosnivel', 'levelrewards'
]
handler.registered = true

export default handler
