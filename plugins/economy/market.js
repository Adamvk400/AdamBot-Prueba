import { getTarget, tag } from '../../lib/simple.js'
import { initUser } from '../../lib/database.js'
import { ITEMS, findItem, giveItem, removeItem } from '../../lib/helpers/rpg.js'
import { caja } from '../../lib/helpers/caja.js'

const ensureMarket = () => {
  global.db.data.market ||= []
  global.db.data.trades ||= {}
  return global.db.data.market
}

let handler = async (m, { args, text, command, usedPrefix, user }) => {
  const market = ensureMarket()
  const trades = global.db.data.trades
  const cmd = command.toLowerCase()

  if (cmd === 'mercado' || cmd === 'market') {
    if (!market.length) {
      return m.reply(
        `🏪 _El mercado entre jugadores está vacío._\n` +
        `- _Publicar objeto:_ *${usedPrefix}publicar <item> <cantidad> <precio>*\n` +
        `- _Intercambio directo:_ *${usedPrefix}intercambiar @usuario <miItem> | <suItem>*`
      )
    }
    const lineas = market.slice(-15).map(l => {
      const it = ITEMS[l.itemId]
      return ` #${l.id} | ${it?.emoji || '📦'} *${it?.nombre || l.itemId}* ×${l.qty} — *${l.price}* 🪙 (por ${tag(l.seller)})`
    })
    return m.reply(
      `${caja(' 🏪 *「 MERCADO DE USUARIOS 」* 🏪', lineas)}\n\n` +
      `- _Comprar:_ *${usedPrefix}comprarmarket <id>*\n` +
      `- _Publicar:_ *${usedPrefix}publicar <item> <cantidad> <precio>*\n` +
      `- _Retirar:_ *${usedPrefix}retirarmarket <id>*`,
      { mentions: [...new Set(market.slice(-15).map(l => l.seller))] }
    )
  }

  if (cmd === 'publicar' || cmd === 'vendermercado') {
    if (args.length < 3) {
      return m.reply(`_Uso: *${usedPrefix + command} <item> <cantidad> <precio_total>*_\n_Ej: *${usedPrefix + command} pico_oro 1 800*_`)
    }
    const price = Number(args[args.length - 1])
    const qty = Number(args[args.length - 2])
    const query = args.slice(0, -2).join(' ')
    if (!Number.isInteger(qty) || qty <= 0 || !Number.isInteger(price) || price <= 0) {
      return m.reply('_La cantidad y el precio deben ser números enteros positivos._')
    }
    const item = findItem(query)
    if (!item) return m.reply('_Objeto no encontrado._')
    if (!removeItem(user, item.id, qty)) {
      return m.reply(`_No tienes *${qty}x ${item.nombre}* en tu inventario._`)
    }
    const id = (market.reduce((max, l) => Math.max(max, l.id || 0), 0)) + 1
    market.push({ id, seller: m.sender, itemId: item.id, qty, price, at: Date.now() })
    return m.reply(`✅ _Publicación *#${id}* creada: *${qty}x ${item.emoji} ${item.nombre}* por *${price}* 🪙._`)
  }

  if (cmd === 'comprarmarket' || cmd === 'buymarket') {
    const id = Number(args[0])
    const idx = market.findIndex(l => l.id === id)
    if (idx === -1) return m.reply(`_No existe la publicación *#${args[0] || ''}* en el mercado._`)
    const oferta = market[idx]
    if (oferta.seller === m.sender) return m.reply(`_No puedes comprar tu propia publicación. Usa *${usedPrefix}retirarmarket ${id}*._`)
    if (user.coins < oferta.price) return m.reply(`_Necesitas *${oferta.price}* 🪙 para comprar esta oferta._`)

    user.coins -= oferta.price
    const sellerUser = initUser(oferta.seller)
    sellerUser.coins += oferta.price
    giveItem(user, oferta.itemId, oferta.qty)
    market.splice(idx, 1)

    const it = ITEMS[oferta.itemId]
    return m.reply(
      `✅ _Compraste *${oferta.qty}x ${it?.emoji || '📦'} ${it?.nombre || oferta.itemId}* a ${tag(oferta.seller)} por *${oferta.price}* 🪙._`,
      { mentions: [oferta.seller] }
    )
  }

  if (cmd === 'retirarmarket' || cmd === 'cancelmarket') {
    const id = Number(args[0])
    const idx = market.findIndex(l => l.id === id)
    if (idx === -1) return m.reply('_No se encontró esa publicación._')
    const oferta = market[idx]
    if (oferta.seller !== m.sender && !m.isOwner) return m.reply('_Solo el vendedor puede retirar su publicación._')
    const sellerUser = initUser(oferta.seller)
    giveItem(sellerUser, oferta.itemId, oferta.qty)
    market.splice(idx, 1)
    return m.reply(`✅ _Publicación *#${id}* retirada. El objeto volvió a tu inventario._`)
  }

  // --- INTERCAMBIO DIRECTO (P2P TRADE) ---
  if (cmd === 'intercambiar' || cmd === 'trade') {
    const target = getTarget(m, '')
    if (!target) {
      return m.reply(`_Menciona o responde a un usuario._\n_Ej: *${usedPrefix + command} @user pico_oro | pocion_suerte*_`)
    }
    const who = m.pn(target)
    if (who === m.sender) return m.reply('_No puedes intercambiar contigo mismo._')
    const limpio = text.replace(/@\d+/g, '').trim()
    const partes = limpio.split('|').map(s => s.trim())
    if (partes.length !== 2 || !partes[0] || !partes[1]) {
      return m.reply(`_Formato: *${usedPrefix + command} @usuario <tu_item> | <su_item>*_`)
    }
    const mio = findItem(partes[0])
    const suyo = findItem(partes[1])
    if (!mio || !suyo) return m.reply('_Alguno de los objetos especificados no existe._')
    if ((user.inventory?.[mio.id] || 0) < 1) return m.reply(`_No tienes *${mio.nombre}* en tu inventario._`)
    const dest = initUser(who)
    if ((dest.inventory?.[suyo.id] || 0) < 1) return m.reply(`_${tag(who)} no tiene *${suyo.nombre}* en su inventario._`, { mentions: [who] })

    trades[`${m.chat}|${who}`] = {
      from: m.sender,
      to: who,
      fromItem: mio.id,
      toItem: suyo.id,
      expires: Date.now() + 3 * 60_000
    }
    return m.reply(
      `🤝 _*Propuesta de intercambio* para ${tag(who)}:_\n` +
      `- _${tag(m.sender)} ofrece:_ *1x ${mio.emoji} ${mio.nombre}*\n` +
      `- _A cambio de:_ *1x ${suyo.emoji} ${suyo.nombre}*\n\n` +
      `_Responde con *${usedPrefix}aceptartrade* o *${usedPrefix}rechazartrade* (expira en 3m)._`,
      { mentions: [m.sender, who] }
    )
  }

  if (cmd === 'aceptartrade') {
    const key = `${m.chat}|${m.sender}`
    const tr = trades[key]
    if (!tr || tr.expires < Date.now()) {
      delete trades[key]
      return m.reply('_No tienes ninguna propuesta de intercambio pendiente._')
    }
    const fromUser = initUser(tr.from)
    if (!removeItem(fromUser, tr.fromItem, 1)) {
      delete trades[key]
      return m.reply('_El solicitante ya no tiene el objeto ofrecido._')
    }
    if (!removeItem(user, tr.toItem, 1)) {
      giveItem(fromUser, tr.fromItem, 1)
      delete trades[key]
      return m.reply('_Ya no tienes el objeto solicitado._')
    }
    giveItem(user, tr.fromItem, 1)
    giveItem(fromUser, tr.toItem, 1)
    delete trades[key]
    return m.reply(
      `✅ _¡Intercambio completado entre ${tag(tr.from)} y ${tag(m.sender)}!_ 🤝`,
      { mentions: [tr.from, m.sender] }
    )
  }

  if (cmd === 'rechazartrade') {
    const key = `${m.chat}|${m.sender}`
    if (!trades[key]) return m.reply('_No tienes intercambios pendientes._')
    delete trades[key]
    return m.reply('❌ _Intercambio rechazado._')
  }
}

handler.command = [
  'mercado', 'market', 'publicar', 'vendermercado',
  'comprarmarket', 'buymarket', 'retirarmarket', 'cancelmarket',
  'intercambiar', 'trade', 'aceptartrade', 'rechazartrade'
]
handler.registered = true

export default handler
