import { ITEMS, giveItem, removeItem, openChestReward } from '../../lib/helpers/rpg.js'
import { addExp, mensajeNivel } from '../../lib/level.js'
import { formatTime } from '../../lib/simple.js'

const CD_COFRE_GRATIS = 4 * 60 * 60_000
const CD_RECOMPENSA_ALEATORIA = 2 * 60 * 60_000

let handler = async (m, { args, command, usedPrefix, user }) => {
  const cmd = command.toLowerCase()

  if (cmd === 'cofre' || cmd === 'abrircofre') {
    const tipo = (args[0] || '').toLowerCase()
    if (tipo) {
      const id = ITEMS[tipo] ? tipo : `cofre_${tipo}`
      if (!ITEMS[id] || ITEMS[id].tipo !== 'cofre') {
        return m.reply(`_Tipo de cofre inválido. Disponibles en tu inventario o tienda: \`cofre_comun\`, \`cofre_raro\`, \`cofre_epico\`, \`cofre_legendario\`, \`caja_misteriosa\`._`)
      }
      if (!removeItem(user, id, 1)) {
        return m.reply(`_No tienes *${ITEMS[id].nombre}* en tu inventario. Puedes comprarlo en *${usedPrefix}tienda*._`)
      }
      const loot = openChestReward(id)
      user.coins += loot.coins
      user.diamonds += loot.diamonds
      const lvl = addExp(user, loot.exp)
      if (loot.item) giveItem(user, loot.item, 1)
      const bonus = loot.item && ITEMS[loot.item] ? `\n- _Objeto:_ *1x ${ITEMS[loot.item].emoji} ${ITEMS[loot.item].nombre}*` : ''
      let msg = `${ITEMS[id].emoji} _Abriste un *${ITEMS[id].nombre}*!_\n- _*+${loot.coins}* monedas_ 🪙\n- _*+${loot.diamonds}* diamantes_ 💎\n- _*+${loot.exp}* XP_ ✨${bonus}`
      if (lvl?.levelUp) msg += `\n\n${mensajeNivel(user, lvl)}`
      return m.reply(msg)
    }

    // Cofre gratuito periódico
    const falta = CD_COFRE_GRATIS - (Date.now() - (user.lastChest || 0))
    if (falta > 0) {
      return m.reply(`_Tu próximo cofre gratuito estará listo en *${formatTime(falta)}*._ 📦\n_Si tienes cofres en tu inventario, usa *${usedPrefix}abrircofre comun/raro/epico/legendario*._`)
    }
    user.lastChest = Date.now()
    const pool = ['cofre_comun', 'cofre_comun', 'cofre_raro', 'caja_misteriosa']
    const elegido = pool[Math.floor(Math.random() * pool.length)]
    const loot = openChestReward(elegido)
    user.coins += loot.coins
    user.diamonds += loot.diamonds
    const lvl = addExp(user, loot.exp)
    if (loot.item) giveItem(user, loot.item, 1)
    const bonus = loot.item && ITEMS[loot.item] ? `\n- _Objeto extra:_ *1x ${ITEMS[loot.item].emoji} ${ITEMS[loot.item].nombre}*` : ''
    let msg = `🎁 _¡Abriste tu cofre gratuito (*${ITEMS[elegido].nombre}*)!_\n- _*+${loot.coins}* monedas_ 🪙\n- _*+${loot.diamonds}* diamantes_ 💎\n- _*+${loot.exp}* XP_ ✨${bonus}`
    if (lvl?.levelUp) msg += `\n\n${mensajeNivel(user, lvl)}`
    return m.reply(msg)
  }

  if (cmd === 'cajamisteriosa' || cmd === 'recompensaaleatoria') {
    const falta = CD_RECOMPENSA_ALEATORIA - (Date.now() - (user.lastMystery || 0))
    if (falta > 0) return m.reply(`_Vuelve a probar tu suerte en *${formatTime(falta)}*._ 🎲`)
    user.lastMystery = Date.now()

    const r = Math.random()
    if (r < 0.25) {
      const itemsPool = ['comida_mascota', 'pocion_suerte', 'escudo', 'cofre_comun']
      const id = itemsPool[Math.floor(Math.random() * itemsPool.length)]
      giveItem(user, id, 1)
      return m.reply(`🎲 _¡Recompensa aleatoria! Encontraste *1x ${ITEMS[id].emoji} ${ITEMS[id].nombre}*._`)
    }
    if (r < 0.45) {
      const diamonds = Math.floor(Math.random() * 4) + 1
      user.diamonds += diamonds
      return m.reply(`🎲 _¡Recompensa aleatoria! Encontraste *+${diamonds}* diamantes._ 💎`)
    }
    const coins = Math.floor(Math.random() * 300) + 100
    const exp = Math.floor(Math.random() * 50) + 20
    user.coins += coins
    const lvl = addExp(user, exp)
    let msg = `🎲 _¡Recompensa aleatoria! Ganaste *+${coins}* monedas y *+${exp}* XP._`
    if (lvl?.levelUp) msg += `\n\n${mensajeNivel(user, lvl)}`
    return m.reply(msg)
  }
}

handler.command = ['cofre', 'abrircofre', 'cajamisteriosa', 'recompensaaleatoria']
handler.registered = true

export default handler
