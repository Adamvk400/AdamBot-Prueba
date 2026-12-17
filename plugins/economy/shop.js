import { ITEMS, findItem, giveItem, removeItem, openChestReward, activateBuff } from '../../lib/helpers/rpg.js'
import { addExp, mensajeNivel } from '../../lib/level.js'
import { evaluateAchievements } from '../../lib/helpers/achievements.js'
import { caja } from '../../lib/helpers/caja.js'

let handler = async (m, { args, text, command, usedPrefix, user }) => {
  const cmd = command.toLowerCase()

  if (cmd === 'tienda' || cmd === 'shop') {
    const lineas = Object.values(ITEMS).map(it =>
      ` ${it.emoji} *${it.nombre}* (\`${it.id}\`)\n   Precio: *${it.precio}* ${it.moneda === 'diamonds' ? '💎' : '🪙'} | Venta: *${it.venta}* 🪙\n   _${it.desc}_`
    )
    return m.reply(
      `${caja(' 🛒 *「 TIENDA AdamBot 」* 🛒', lineas)}\n\n` +
      `- _Comprar:_ *${usedPrefix}comprar <id/nombre> [cantidad]*\n` +
      `- _Usar:_ *${usedPrefix}usar <id/nombre>*`
    )
  }

  if (cmd === 'comprar' || cmd === 'buy') {
    if (!args.length) return m.reply(`_Indica el objeto a comprar. Usa *${usedPrefix}tienda* para ver el catálogo._`)
    let qty = Number(args[args.length - 1])
    let query = text
    if (Number.isInteger(qty) && qty > 0 && args.length > 1) {
      query = args.slice(0, -1).join(' ')
    } else {
      qty = 1
    }
    if (qty > 99) return m.reply('_Máximo 99 unidades por compra._')

    const item = findItem(query)
    if (!item) return m.reply(`_No encontré ese objeto. Revisa *${usedPrefix}tienda*._`)

    const total = item.precio * qty
    if (item.moneda === 'diamonds') {
      if (user.diamonds < total) return m.reply(`_Necesitas *${total}* 💎 (tienes ${user.diamonds} 💎)._`)
      user.diamonds -= total
    } else {
      if (user.coins < total) return m.reply(`_Necesitas *${total}* 🪙 (tienes ${user.coins} 🪙)._`)
      user.coins -= total
    }

    giveItem(user, item.id, qty)
    evaluateAchievements(user)
    return m.reply(
      `✅ _Compraste *${qty}x ${item.emoji} ${item.nombre}* por *${total}* ${item.moneda === 'diamonds' ? '💎' : '🪙'}._`
    )
  }

  if (cmd === 'vender' || cmd === 'sell') {
    if (!args.length) return m.reply(`_Indica el objeto a vender, ej: *${usedPrefix}vender pico_oro 1*_`)
    let qty = Number(args[args.length - 1])
    let query = text
    if (Number.isInteger(qty) && qty > 0 && args.length > 1) {
      query = args.slice(0, -1).join(' ')
    } else {
      qty = 1
    }

    const item = findItem(query)
    if (!item) return m.reply('_No encontré ese objeto._')
    if (!removeItem(user, item.id, qty)) {
      return m.reply(`_No tienes *${qty}x ${item.nombre}* en tu inventario._`)
    }
    const ganancia = item.venta * qty
    user.coins += ganancia
    return m.reply(`💰 _Vendiste *${qty}x ${item.emoji} ${item.nombre}* por *${ganancia}* monedas._`)
  }

  if (cmd === 'usar' || cmd === 'use') {
    if (!text.trim()) return m.reply(`_Indica el objeto a usar, ej: *${usedPrefix}usar cofre_comun*_`)
    const item = findItem(text)
    if (!item) return m.reply('_No encontré ese objeto._')
    if ((user.inventory?.[item.id] || 0) < 1) {
      return m.reply(`_No tienes *${item.emoji} ${item.nombre}* en tu inventario._`)
    }

    if (item.tipo === 'coleccion' || item.tipo === 'llave') {
      return m.reply(`_${item.emoji} *${item.nombre}* es un objeto de ${item.tipo === 'llave' ? 'apertura (úsalo al abrir cofres especiales)' : 'colección/regalo'}._`)
    }

    removeItem(user, item.id, 1)

    if (item.id === 'pocion_suerte') {
      activateBuff(user, 'luckUntil', item.duracionMs)
      return m.reply('🍀 _¡Bebiste una *Poción de Suerte*! Tus recompensas de actividades se duplican por 1 hora._')
    }

    if (item.id === 'multiplicador_xp') {
      activateBuff(user, 'xpUntil', item.duracionMs)
      const lvl = addExp(user, 150)
      let msg = '🧪 _¡Usaste *Elixir de Sabiduría*! Ganaste *+150 XP* y bono de experiencia por 1 hora._'
      if (lvl?.levelUp) msg += `\n\n${mensajeNivel(user, lvl)}`
      return m.reply(msg)
    }

    if (item.id === 'escudo') {
      activateBuff(user, 'shieldUntil', 12 * 60 * 60_000)
      return m.reply('🛡️ _¡Activaste tu *Escudo Protector* durante 12 horas!_')
    }

    if (item.id === 'pico_oro') {
      const coins = Math.floor(Math.random() * 351) + 350
      user.coins += coins
      const lvl = addExp(user, 50)
      let msg = `⛏️ _Usaste el *Pico de Oro* y encontraste *${coins}* monedas y *+50 XP*._`
      if (lvl?.levelUp) msg += `\n\n${mensajeNivel(user, lvl)}`
      return m.reply(msg)
    }

    if (item.id === 'comida_mascota') {
      if (!user.pet?.id) {
        giveItem(user, item.id, 1)
        return m.reply(`_No tienes una mascota. Adopta una con *${usedPrefix}adoptar*._`)
      }
      user.pet.hunger = Math.min(100, (user.pet.hunger ?? 50) + 35)
      user.pet.happiness = Math.min(100, (user.pet.happiness ?? 50) + 20)
      user.pet.exp = (user.pet.exp || 0) + 40
      while (user.pet.exp >= user.pet.level * 100) {
        user.pet.exp -= user.pet.level * 100
        user.pet.level += 1
      }
      return m.reply(`🍖 _Alimentaste a *${user.pet.name}*! Energía: ${user.pet.hunger}% | Nivel: ${user.pet.level}_`)
    }

    if (item.tipo === 'cofre') {
      const loot = openChestReward(item.id)
      user.coins += loot.coins
      user.diamonds += loot.diamonds
      const lvl = addExp(user, loot.exp)
      if (loot.item) giveItem(user, loot.item, 1)
      const bonus = loot.item && ITEMS[loot.item] ? `\n- _Objeto extra:_ *1x ${ITEMS[loot.item].emoji} ${ITEMS[loot.item].nombre}*` : ''
      let msg = `${item.emoji} _Abriste *${item.nombre}* y obtuviste:_\n- _*+${loot.coins}* monedas_ 🪙\n- _*+${loot.diamonds}* diamantes_ 💎\n- _*+${loot.exp}* XP_ ✨${bonus}`
      if (lvl?.levelUp) msg += `\n\n${mensajeNivel(user, lvl)}`
      return m.reply(msg)
    }
  }
}

handler.command = ['tienda', 'shop', 'comprar', 'buy', 'vender', 'sell', 'usar', 'use']
handler.registered = true

export default handler
