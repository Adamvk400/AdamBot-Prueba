import { hasActiveBuff, giveItem, ITEMS } from '../../lib/helpers/rpg.js'
import { incrementarProgresoMision } from '../../lib/helpers/botMonitor.js'
import { addExp, mensajeNivel } from '../../lib/level.js'
import { formatTime } from '../../lib/simple.js'

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min
const pick = arr => arr[Math.floor(Math.random() * arr.length)]

const actividades = {
  pescar: {
    alias: ['fish'],
    cdKey: 'lastFish',
    cdMs: 30 * 60_000,
    coins: [70, 180],
    exp: [20, 40],
    lootChance: 0.25,
    pool: ['comida_mascota', 'cofre_comun'],
    mensajes: [
      'Pescaste un salmón gigante y lo vendiste en el mercado por *{coins}* monedas 🐟',
      'Sacaste una carpa dorada que valía *{coins}* monedas 🐠',
      'Atrapaste un pulpo curioso y ganaste *{coins}* monedas 🐙',
      'Pescaste una bota vieja... ¡pero dentro había *{coins}* monedas! 🥾'
    ]
  },
  cazar: {
    alias: ['hunt'],
    cdKey: 'lastHunt',
    cdMs: 45 * 60_000,
    coins: [110, 240],
    exp: [25, 50],
    lootChance: 0.3,
    pool: ['comida_mascota', 'pocion_suerte', 'cofre_comun'],
    mensajes: [
      'Cazaste un jabalí salvaje y obtuviste *{coins}* monedas 🐗',
      'Rastreaste un ciervo en el bosque y ganaste *{coins}* monedas 🦌',
      'Capturaste un zorro legendario y cobraste *{coins}* monedas 🦊'
    ]
  },
  cultivar: {
    alias: ['farm'],
    cdKey: 'lastFarm',
    cdMs: 35 * 60_000,
    coins: [80, 190],
    exp: [20, 38],
    lootChance: 0.22,
    pool: ['comida_mascota', 'pocion_suerte'],
    mensajes: [
      'Cosechaste maíz dorado y lo vendiste por *{coins}* monedas 🌽',
      'Tus cultivos de fresa fueron un éxito: +*{coins}* monedas 🍓',
      'Recogiste calabazas gigantes y ganaste *{coins}* monedas 🎃'
    ]
  },
  mendigar: {
    alias: ['beg'],
    cdKey: 'lastBeg',
    cdMs: 15 * 60_000,
    coins: [25, 75],
    exp: [8, 15],
    lootChance: 0.1,
    pool: ['comida_mascota'],
    mensajes: [
      'Un desconocido amable te dio *{coins}* monedas 🪙',
      'Tocaste música en la plaza y juntaste *{coins}* monedas 🎸',
      'Encontraste *{coins}* monedas tiradas en la acera ✨'
    ]
  },
  crimen: {
    alias: ['crime'],
    cdKey: 'lastCrime',
    cdMs: 60 * 60_000,
    coins: [180, 420],
    exp: [30, 60],
    failChance: 0.35,
    fine: [90, 200],
    lootChance: 0.3,
    pool: ['llave_cofre', 'escudo', 'cofre_raro'],
    mensajes: [
      'Hackeaste un cajero y conseguiste *{coins}* monedas 💻',
      'Asaltaste un camión blindado y escapaste con *{coins}* monedas 🕶️',
      'Vendiste información secreta por *{coins}* monedas 🕵️'
    ]
  }
}

const mapAlias = {}
for (const [k, v] of Object.entries(actividades)) {
  mapAlias[k] = k
  for (const a of v.alias) mapAlias[a] = k
}

let handler = async (m, { command, user }) => {
  const key = mapAlias[command.toLowerCase()]
  const cfg = actividades[key]
  if (!cfg) return false

  const falta = cfg.cdMs - (Date.now() - (user[cfg.cdKey] || 0))
  if (falta > 0) {
    return m.reply(`_Debes descansar un poco. Vuelve a intentar en *${formatTime(falta)}*._ ⏰`)
  }
  user[cfg.cdKey] = Date.now()
  incrementarProgresoMision(user, 'activities', 1)

  if (cfg.failChance && Math.random() < cfg.failChance) {
    const multa = Math.min(user.coins, rand(...cfg.fine))
    user.coins = Math.max(0, user.coins - multa)
    return m.reply(`🚨 _¡Te atrapó la policía! Tuviste que pagar una multa de *${multa}* monedas._ 💸`)
  }

  let coins = rand(...cfg.coins)
  if (hasActiveBuff(user, 'luckUntil')) coins *= 2
  if (key === 'cazar' && user.pet?.id === 'lobo') coins += 50

  const exp = rand(...cfg.exp)
  user.coins += coins
  const lvl = addExp(user, exp)

  let extra = ''
  if (cfg.lootChance && Math.random() < cfg.lootChance) {
    const itemId = pick(cfg.pool)
    giveItem(user, itemId, 1)
    extra = `\n- _Hallazgo extra:_ *1x ${ITEMS[itemId]?.emoji || '📦'} ${ITEMS[itemId]?.nombre || itemId}*`
  }

  let texto = `_${pick(cfg.mensajes).replace('{coins}', coins)}_\n- _XP:_ *+${exp}* ✨${extra}`
  if (hasActiveBuff(user, 'luckUntil')) texto += '\n🍀 _(Bono de Poción de Suerte x2 activo)_'
  if (lvl?.levelUp) texto += `\n\n${mensajeNivel(user, lvl)}`
  return m.reply(texto)
}

handler.command = Object.keys(mapAlias)
handler.registered = true
handler.exp = 0

export default handler
