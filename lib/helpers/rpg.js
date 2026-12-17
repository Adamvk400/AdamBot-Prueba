export const ITEMS = {
  pocion_suerte: {
    id: 'pocion_suerte',
    nombre: 'Poción de Suerte',
    emoji: '🍀',
    precio: 350,
    moneda: 'coins',
    venta: 175,
    tipo: 'buff',
    duracionMs: 60 * 60_000,
    desc: 'Duplica las monedas en actividades (.pescar, .cazar, .cultivar) durante 1h.'
  },
  multiplicador_xp: {
    id: 'multiplicador_xp',
    nombre: 'Elixir de Sabiduría',
    emoji: '🧪',
    precio: 450,
    moneda: 'coins',
    venta: 220,
    tipo: 'buff',
    duracionMs: 60 * 60_000,
    desc: 'Otorga +150 XP instantáneo y activa racha de experiencia por 1h.'
  },
  escudo: {
    id: 'escudo',
    nombre: 'Escudo Protector',
    emoji: '🛡️',
    precio: 500,
    moneda: 'coins',
    venta: 250,
    tipo: 'consumible',
    desc: 'Activa protección anti-robo durante 12 horas.'
  },
  pico_oro: {
    id: 'pico_oro',
    nombre: 'Pico de Oro',
    emoji: '⛏️',
    precio: 900,
    moneda: 'coins',
    venta: 450,
    tipo: 'herramienta',
    desc: 'Al usarlo otorga entre 350 y 700 monedas y +50 XP extra.'
  },
  comida_mascota: {
    id: 'comida_mascota',
    nombre: 'Galleta de Mascota',
    emoji: '🍖',
    precio: 120,
    moneda: 'coins',
    venta: 60,
    tipo: 'mascota',
    desc: 'Alimenta y sube +30 de energía y +40 XP a tu mascota.'
  },
  llave_cofre: {
    id: 'llave_cofre',
    nombre: 'Llave Maestra',
    emoji: '🗝️',
    precio: 600,
    moneda: 'coins',
    venta: 300,
    tipo: 'llave',
    desc: 'Necesaria o potenciadora para abrir cofres especiales.'
  },
  cofre_comun: {
    id: 'cofre_comun',
    nombre: 'Cofre Común',
    emoji: '📦',
    precio: 400,
    moneda: 'coins',
    venta: 200,
    tipo: 'cofre',
    desc: 'Contiene monedas y algo de XP aleatoria.'
  },
  cofre_raro: {
    id: 'cofre_raro',
    nombre: 'Cofre Raro',
    emoji: '🧰',
    precio: 1000,
    moneda: 'coins',
    venta: 500,
    tipo: 'cofre',
    desc: 'Contiene más monedas, diamantes y posibles objetos.'
  },
  cofre_epico: {
    id: 'cofre_epico',
    nombre: 'Cofre Épico',
    emoji: '💎',
    precio: 15,
    moneda: 'diamonds',
    venta: 1200,
    tipo: 'cofre',
    desc: 'Gran botín de monedas, diamantes y objetos valiosos.'
  },
  cofre_legendario: {
    id: 'cofre_legendario',
    nombre: 'Cofre Legendario',
    emoji: '👑',
    precio: 35,
    moneda: 'diamonds',
    venta: 3000,
    tipo: 'cofre',
    desc: 'El cofre supremo con recompensas masivas.'
  },
  caja_misteriosa: {
    id: 'caja_misteriosa',
    nombre: 'Caja Misteriosa',
    emoji: '🎁',
    precio: 750,
    moneda: 'coins',
    venta: 375,
    tipo: 'cofre',
    desc: 'Puede darte desde monedas hasta objetos raros o diamantes.'
  },
  anillo_oro: {
    id: 'anillo_oro',
    nombre: 'Anillo de Oro',
    emoji: '💍',
    precio: 2500,
    moneda: 'coins',
    venta: 1250,
    tipo: 'coleccion',
    desc: 'Objeto de lujo coleccionable o regalo especial.'
  },
  trofeo_vip: {
    id: 'trofeo_vip',
    nombre: 'Trofeo Dorado',
    emoji: '🏆',
    precio: 5000,
    moneda: 'coins',
    venta: 2500,
    tipo: 'coleccion',
    desc: 'Demuestra tu estatus entre los más ricos.'
  }
}

export const PETS = {
  perro: { id: 'perro', nombre: 'Perro', emoji: '🐶', precio: 800, bono: 'Lealtad: +monedas al explorar' },
  gato: { id: 'gato', nombre: 'Gato', emoji: '🐱', precio: 800, bono: 'Agilidad: +suerte en cofres' },
  conejo: { id: 'conejo', nombre: 'Conejo', emoji: '🐰', precio: 950, bono: 'Velocidad: +XP por actividad' },
  zorro: { id: 'zorro', nombre: 'Zorro', emoji: '🦊', precio: 1500, bono: 'Astucia: encuentra objetos raros' },
  lobo: { id: 'lobo', nombre: 'Lobo', emoji: '🐺', precio: 2200, bono: 'Caza: recompensa extra al cazar' },
  dragon: { id: 'dragon', nombre: 'Dragón', emoji: '🐉', precio: 5000, bono: 'Fuego: gran botín en expediciones' },
  fenix: { id: 'fenix', nombre: 'Fénix', emoji: '🔥', precio: 7500, bono: 'Inmortal: monedas y diamantes raros' }
}

export const DAILY_QUESTS = [
  { id: 'd_msgs', key: 'messages', goal: 15, title: 'Charlatán Diario', desc: 'Envía 15 mensajes hoy', reward: { coins: 300, diamonds: 2, exp: 60 } },
  { id: 'd_cmds', key: 'commands', goal: 5, title: 'Explorador de Comandos', desc: 'Usa 5 comandos hoy', reward: { coins: 250, diamonds: 1, exp: 50 } },
  { id: 'd_act', key: 'activities', goal: 2, title: 'Trabajador Activo', desc: 'Realiza 2 actividades (.pescar/.cazar/.cultivar)', reward: { coins: 400, diamonds: 2, exp: 80 } },
  { id: 'd_games', key: 'games', goal: 2, title: 'Jugador Diario', desc: 'Juega 2 partidas o minijuegos hoy', reward: { coins: 350, diamonds: 2, exp: 70 } }
]

export const WEEKLY_QUESTS = [
  { id: 'w_msgs', key: 'messages', goal: 100, title: 'Alma de la Comunidad', desc: 'Envía 100 mensajes esta semana', reward: { coins: 1500, diamonds: 10, exp: 350, item: 'cofre_raro' } },
  { id: 'w_act', key: 'activities', goal: 10, title: 'Maestro del Oficio', desc: 'Completa 10 actividades esta semana', reward: { coins: 1800, diamonds: 12, exp: 400, item: 'llave_cofre' } },
  { id: 'w_cmds', key: 'commands', goal: 35, title: 'Usuario Veterano', desc: 'Usa 35 comandos esta semana', reward: { coins: 1200, diamonds: 8, exp: 300, item: 'pocion_suerte' } },
  { id: 'w_games', key: 'games', goal: 8, title: 'Campeón Semanal', desc: 'Juega 8 minijuegos esta semana', reward: { coins: 2000, diamonds: 15, exp: 450, item: 'cofre_epico' } }
]

export function ensureInventory(user) {
  user.inventory = user.inventory && typeof user.inventory === 'object' ? user.inventory : {}
  return user.inventory
}

export function giveItem(user, itemId, qty = 1) {
  const inv = ensureInventory(user)
  inv[itemId] = (inv[itemId] || 0) + qty
  return inv[itemId]
}

export function removeItem(user, itemId, qty = 1) {
  const inv = ensureInventory(user)
  if ((inv[itemId] || 0) < qty) return false
  inv[itemId] -= qty
  if (inv[itemId] <= 0) delete inv[itemId]
  return true
}

export function findItem(query) {
  const q = String(query || '').toLowerCase().trim().normalize('NFD').replace(/\p{M}/gu, '').replace(/\s+/g, '_')
  if (!q) return null
  if (ITEMS[q]) return ITEMS[q]
  return Object.values(ITEMS).find(it => {
    const n = it.nombre.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/\s+/g, '_')
    return it.id === q || n === q || n.includes(q) || it.id.includes(q)
  }) || null
}

export function hasActiveBuff(user, buffKey) {
  return Number(user?.buffs?.[buffKey] || 0) > Date.now()
}

export function activateBuff(user, buffKey, durationMs) {
  user.buffs = user.buffs && typeof user.buffs === 'object' ? user.buffs : {}
  const base = Math.max(Date.now(), Number(user.buffs[buffKey] || 0))
  user.buffs[buffKey] = base + durationMs
  return user.buffs[buffKey]
}

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min

export function openChestReward(chestId) {
  const configs = {
    cofre_comun: { coins: [200, 500], diamonds: [1, 3], exp: [30, 80], pool: ['comida_mascota', 'pocion_suerte'] },
    cofre_raro: { coins: [600, 1400], diamonds: [4, 9], exp: [80, 180], pool: ['pocion_suerte', 'escudo', 'multiplicador_xp', 'llave_cofre'] },
    cofre_epico: { coins: [1500, 3200], diamonds: [10, 22], exp: [180, 350], pool: ['pico_oro', 'llave_cofre', 'cofre_raro', 'anillo_oro'] },
    cofre_legendario: { coins: [3500, 7500], diamonds: [25, 55], exp: [400, 800], pool: ['anillo_oro', 'trofeo_vip', 'cofre_epico', 'pico_oro'] },
    caja_misteriosa: { coins: [100, 1800], diamonds: [0, 12], exp: [40, 250], pool: ['comida_mascota', 'pocion_suerte', 'escudo', 'cofre_raro', 'llave_cofre'] }
  }
  const cfg = configs[chestId] || configs.cofre_comun
  const coins = rand(...cfg.coins)
  const diamonds = rand(...cfg.diamonds)
  const exp = rand(...cfg.exp)
  const bonusItem = Math.random() < 0.65 ? cfg.pool[Math.floor(Math.random() * cfg.pool.length)] : null
  return { coins, diamonds, exp, item: bonusItem }
}
