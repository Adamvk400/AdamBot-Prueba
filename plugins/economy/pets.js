import { PETS, ITEMS, giveItem, removeItem } from '../../lib/helpers/rpg.js'
import { evaluateAchievements } from '../../lib/helpers/achievements.js'
import { formatTime } from '../../lib/simple.js'
import { caja } from '../../lib/helpers/caja.js'

const CD_PLAY = 30 * 60_000
const CD_EXPLORE = 60 * 60_000

function subirNivelMascota(pet, xp) {
  pet.exp = (pet.exp || 0) + xp
  let subio = false
  while (pet.exp >= pet.level * 100) {
    pet.exp -= pet.level * 100
    pet.level += 1
    subio = true
  }
  return subio
}

let handler = async (m, { args, text, command, usedPrefix, user }) => {
  const cmd = command.toLowerCase()

  if (cmd === 'adoptar') {
    if (user.pet?.id) {
      return m.reply(`_Ya tienes una mascota (*${user.pet.emoji} ${user.pet.name}*). Usa *${usedPrefix}mascota* para verla._`)
    }
    const tipo = (args[0] || '').toLowerCase()
    const petDef = PETS[tipo]
    if (!petDef) {
      const lista = Object.values(PETS).map(p => ` ${p.emoji} *${p.nombre}* (\`${p.id}\`) — *${p.precio}* 🪙\n   _${p.bono}_`)
      return m.reply(`${caja(' 🐾 *「 ADOPTAR MASCOTA 」* 🐾', lista)}\n\n_Usa: *${usedPrefix}adoptar <tipo> [nombre]*_`)
    }
    if (user.coins < petDef.precio) {
      return m.reply(`_Necesitas *${petDef.precio}* monedas para adoptar a ${petDef.emoji} *${petDef.nombre}*._`)
    }
    const nombre = args.slice(1).join(' ').trim().slice(0, 24) || petDef.nombre
    user.coins -= petDef.precio
    user.pet = {
      id: petDef.id,
      name: nombre,
      emoji: petDef.emoji,
      level: 1,
      exp: 0,
      hunger: 100,
      happiness: 100,
      lastPlay: 0,
      lastExplore: 0,
      adoptedAt: Date.now()
    }
    evaluateAchievements(user)
    return m.reply(`🎉 _¡Adoptaste a *${petDef.emoji} ${nombre}*! Cuídala con *${usedPrefix}mascota*, *${usedPrefix}alimentar* y *${usedPrefix}explorarmascota*._`)
  }

  if (!user.pet?.id) {
    return m.reply(`_Aún no tienes mascota. Adopta una con *${usedPrefix}adoptar*._ 🐾`)
  }

  const pet = user.pet

  if (cmd === 'mascota' || cmd === 'pet') {
    const def = PETS[pet.id] || {}
    return m.reply(caja(` ${pet.emoji} *「 TU MASCOTA 」* ${pet.emoji}`, [
      ` _Nombre:_ *${pet.name}* (${def.nombre || pet.id})`,
      ` _Nivel:_ *${pet.level}* (XP: ${pet.exp}/${pet.level * 100})`,
      ` _Energía:_ *${pet.hunger}%* 🍖`,
      ` _Felicidad:_ *${pet.happiness}%* 💖`,
      ` _Bono:_ ${def.bono || 'Compañero fiel'}`
    ]) + `\n\n_Comandos:_ *${usedPrefix}alimentar*, *${usedPrefix}jugarmascota*, *${usedPrefix}explorarmascota*, *${usedPrefix}renombrarmascota <nombre>*`)
  }

  if (cmd === 'renombrarmascota') {
    const nuevo = text.trim().slice(0, 24)
    if (!nuevo) return m.reply(`_Escribe el nuevo nombre, ej: *${usedPrefix + command} Firulais*_`)
    pet.name = nuevo
    return m.reply(`${pet.emoji} _Tu mascota ahora se llama *${nuevo}*._`)
  }

  if (cmd === 'alimentar' || cmd === 'feed') {
    if (removeItem(user, 'comida_mascota', 1)) {
      pet.hunger = Math.min(100, (pet.hunger ?? 50) + 40)
      pet.happiness = Math.min(100, (pet.happiness ?? 50) + 15)
      const subio = subirNivelMascota(pet, 40)
      return m.reply(`🍖 _Alimentaste a *${pet.name}* con una Galleta de Mascota (+40 XP)._${subio ? `\n🎉 _¡Subió al nivel *${pet.level}*!_` : ''}`)
    }
    const costo = 80
    if (user.coins < costo) return m.reply(`_No tienes Galletas de Mascota ni *${costo}* monedas para comprar comida._`)
    user.coins -= costo
    pet.hunger = Math.min(100, (pet.hunger ?? 50) + 30)
    const subio = subirNivelMascota(pet, 25)
    return m.reply(`🍖 _Compraste comida por *${costo}* 🪙 y alimentaste a *${pet.name}* (Energía: ${pet.hunger}%)._${subio ? `\n🎉 _¡Subió al nivel *${pet.level}*!_` : ''}`)
  }

  if (cmd === 'jugarmascota' || cmd === 'petplay') {
    const falta = CD_PLAY - (Date.now() - (pet.lastPlay || 0))
    if (falta > 0) return m.reply(`_Tu mascota está descansando. Juega de nuevo en *${formatTime(falta)}*._ 😴`)
    if ((pet.hunger ?? 0) < 15) return m.reply(`_*${pet.name}* tiene demasiada hambre para jugar. Usa *${usedPrefix}alimentar*._ 🍖`)
    pet.lastPlay = Date.now()
    pet.hunger = Math.max(0, pet.hunger - 15)
    pet.happiness = Math.min(100, (pet.happiness ?? 50) + 25)
    const coins = Math.floor(Math.random() * 80) + 40 + pet.level * 15
    user.coins += coins
    const subio = subirNivelMascota(pet, 35)
    return m.reply(`🎾 _Jugaste con *${pet.emoji} ${pet.name}*! Encontraron *${coins}* monedas y ganó *+35 XP*._${subio ? `\n🎉 _¡Subió al nivel *${pet.level}*!_` : ''}`)
  }

  if (cmd === 'explorarmascota' || cmd === 'petexplore') {
    const falta = CD_EXPLORE - (Date.now() - (pet.lastExplore || 0))
    if (falta > 0) return m.reply(`_*${pet.name}* volvió hace poco. Podrá explorar en *${formatTime(falta)}*._ 🗺️`)
    if ((pet.hunger ?? 0) < 25) return m.reply(`_*${pet.name}* necesita al menos 25% de energía. Usa *${usedPrefix}alimentar*._ 🍖`)
    pet.lastExplore = Date.now()
    pet.hunger = Math.max(0, pet.hunger - 25)
    const coins = Math.floor(Math.random() * 200) + 120 + pet.level * 30
    const diamonds = Math.random() < 0.35 || pet.id === 'fenix' ? Math.floor(Math.random() * 2) + 1 : 0
    user.coins += coins
    user.diamonds += diamonds
    let extra = ''
    if (Math.random() < 0.3) {
      const pool = ['comida_mascota', 'pocion_suerte', 'cofre_comun']
      const itemId = pool[Math.floor(Math.random() * pool.length)]
      giveItem(user, itemId, 1)
      extra = `\n- _Hallazgo:_ *1x ${ITEMS[itemId].emoji} ${ITEMS[itemId].nombre}*`
    }
    const subio = subirNivelMascota(pet, 60)
    return m.reply(
      `🗺️ _*${pet.emoji} ${pet.name}* regresó de explorar:_\n` +
      `- _Monedas:_ *+${coins}* 🪙\n` +
      (diamonds ? `- _Diamantes:_ *+${diamonds}* 💎\n` : '') +
      `- _XP Mascota:_ *+60*${extra}` +
      (subio ? `\n🎉 _¡*${pet.name}* subió al nivel *${pet.level}*!_` : '')
    )
  }
}

handler.command = ['mascota', 'pet', 'adoptar', 'alimentar', 'feed', 'jugarmascota', 'petplay', 'explorarmascota', 'petexplore', 'renombrarmascota']
handler.registered = true

export default handler
