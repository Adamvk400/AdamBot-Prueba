import { getTarget, tag } from '../../lib/simple.js'
import { initUser } from '../../lib/database.js'
import { ITEMS, ensureInventory, findItem, giveItem, removeItem } from '../../lib/helpers/rpg.js'
import { evaluateAchievements } from '../../lib/helpers/achievements.js'
import { caja } from '../../lib/helpers/caja.js'

let handler = async (m, { args, text, command, usedPrefix, user }) => {
  const cmd = command.toLowerCase()

  if (['inventario', 'inv', 'mochila'].includes(cmd)) {
    const target = getTarget(m, text)
    const who = target ? m.pn(target) : m.sender
    const u = who === m.sender ? user : initUser(who)
    const inv = ensureInventory(u)
    const entries = Object.entries(inv).filter(([, q]) => q > 0)

    if (!entries.length) {
      return m.reply(
        who === m.sender
          ? `_Tu inventario está vacío. Visita *${usedPrefix}tienda* para comprar objetos._ 🎒`
          : `_${tag(who)} tiene el inventario vacío._ 🎒`,
        { mentions: [who] }
      )
    }

    const lineas = entries.map(([id, qty]) => {
      const it = ITEMS[id]
      return it
        ? ` ${it.emoji} *${it.nombre}* (\`${id}\`) × *${qty}*`
        : ` 📦 ${id} × *${qty}*`
    })

    return m.reply(
      `${caja(` 🎒 *「 INVENTARIO DE ${tag(who)} 」* 🎒`, lineas)}\n\n_Usa *${usedPrefix}usar <id>* para activar un objeto._`,
      { mentions: [who] }
    )
  }

  if (cmd === 'daritem' || cmd === 'regalaritem') {
    const target = getTarget(m, '')
    if (!target) {
      return m.reply(`_Menciona o responde a un usuario._\n_Ej: *${usedPrefix + command} @usuario anillo_oro 1*_`)
    }
    const who = m.pn(target)
    if (who === m.sender) return m.reply('_No puedes regalarte objetos a ti mismo._')

    const limpio = text.replace(/@\d+/g, '').trim().split(/\s+/).filter(Boolean)
    if (!limpio.length) return m.reply(`_Indica el objeto a regalar, ej: *${usedPrefix + command} @user anillo_oro 1*_`)

    let qty = Number(limpio[limpio.length - 1])
    let query = limpio.join(' ')
    if (Number.isInteger(qty) && qty > 0 && limpio.length > 1) {
      query = limpio.slice(0, -1).join(' ')
    } else {
      qty = 1
    }

    const item = findItem(query)
    if (!item) return m.reply('_No encontré ese objeto._')
    if (!removeItem(user, item.id, qty)) {
      return m.reply(`_No tienes *${qty}x ${item.nombre}* en tu inventario._`)
    }

    const dest = initUser(who)
    giveItem(dest, item.id, qty)
    evaluateAchievements(dest)
    return m.reply(`🎁 _Regalaste *${qty}x ${item.emoji} ${item.nombre}* a ${tag(who)}._`, { mentions: [who] })
  }
}

handler.command = ['inventario', 'inv', 'mochila', 'daritem', 'regalaritem']
handler.registered = true

export default handler
