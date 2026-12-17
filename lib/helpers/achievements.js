import { giveItem } from './rpg.js'

export const ACHIEVEMENTS = [
  // Economía y Progreso
  {
    id: 'eco_first_reg',
    categoria: 'economia',
    nombre: 'Primer Paso',
    emoji: '🪪',
    desc: 'Regístrate en AdamBot',
    reward: { coins: 200, diamonds: 2, exp: 30 },
    check: u => Boolean(u.registered)
  },
  {
    id: 'eco_rich_1',
    categoria: 'economia',
    nombre: 'Ahorrador',
    emoji: '🪙',
    desc: 'Acumula 2,000 monedas en total (cartera + banco)',
    reward: { coins: 300, diamonds: 3, exp: 60 },
    check: u => (u.coins || 0) + (u.bank || 0) >= 2000
  },
  {
    id: 'eco_rich_2',
    categoria: 'economia',
    nombre: 'Magnate',
    emoji: '💰',
    desc: 'Acumula 15,000 monedas en total',
    reward: { coins: 1500, diamonds: 10, exp: 200, item: 'cofre_raro' },
    check: u => (u.coins || 0) + (u.bank || 0) >= 15000
  },
  {
    id: 'eco_collector',
    categoria: 'economia',
    nombre: 'Coleccionista',
    emoji: '🎒',
    desc: 'Ten al menos 5 objetos distintos en tu inventario',
    reward: { coins: 500, diamonds: 5, exp: 100 },
    check: u => Object.keys(u.inventory || {}).length >= 5
  },
  {
    id: 'eco_pet',
    categoria: 'economia',
    nombre: 'Amigo Fiel',
    emoji: '🐾',
    desc: 'Adopta una mascota virtual',
    reward: { coins: 300, diamonds: 2, exp: 50, item: 'comida_mascota' },
    check: u => Boolean(u.pet?.id)
  },
  {
    id: 'eco_lvl10',
    categoria: 'economia',
    nombre: 'Veterano Nivel 10',
    emoji: '⭐',
    desc: 'Alcanza el nivel 10',
    reward: { coins: 1000, diamonds: 8, exp: 150 },
    check: u => (u.level || 1) >= 10
  },
  // Logros Sociales
  {
    id: 'soc_chatter',
    categoria: 'social',
    nombre: 'Conversador',
    emoji: '💬',
    desc: 'Envía 100 mensajes en el bot',
    reward: { coins: 400, diamonds: 3, exp: 80 },
    check: u => (u.stats?.messages || 0) >= 100
  },
  {
    id: 'soc_influencer',
    categoria: 'social',
    nombre: 'Alma del Grupo',
    emoji: '🌟',
    desc: 'Envía 500 mensajes en el bot',
    reward: { coins: 1500, diamonds: 10, exp: 250, item: 'cofre_raro' },
    check: u => (u.stats?.messages || 0) >= 500
  },
  {
    id: 'soc_rep5',
    categoria: 'social',
    nombre: 'Respetado',
    emoji: '🏅',
    desc: 'Alcanza 5 puntos de reputación',
    reward: { coins: 600, diamonds: 5, exp: 120 },
    check: u => (u.rep || 0) >= 5
  },
  {
    id: 'soc_rep20',
    categoria: 'social',
    nombre: 'Ídolo Social',
    emoji: '👑',
    desc: 'Alcanza 20 puntos de reputación',
    reward: { coins: 2000, diamonds: 15, exp: 350, item: 'cofre_epico' },
    check: u => (u.rep || 0) >= 20
  },
  {
    id: 'soc_married',
    categoria: 'social',
    nombre: 'Amor Eterno',
    emoji: '💍',
    desc: 'Cásate o ten pareja en AdamBot',
    reward: { coins: 500, diamonds: 5, exp: 100 },
    check: u => Boolean(u.marry)
  },
  {
    id: 'soc_gamer',
    categoria: 'social',
    nombre: 'Jugador Competitivo',
    emoji: '🎮',
    desc: 'Gana 5 juegos o duelos',
    reward: { coins: 800, diamonds: 6, exp: 150 },
    check: u => (u.stats?.gamesWon || 0) >= 5
  }
]

export function evaluateAchievements(user, categoria = null) {
  if (!user || !user.registered) return []
  user.achievements = Array.isArray(user.achievements) ? user.achievements : []
  const unlockedNow = []
  for (const ach of ACHIEVEMENTS) {
    if (categoria && ach.categoria !== categoria) continue
    if (user.achievements.includes(ach.id)) continue
    if (ach.check(user)) {
      user.achievements.push(ach.id)
      user.coins += ach.reward.coins || 0
      user.diamonds += ach.reward.diamonds || 0
      user.exp += ach.reward.exp || 0
      if (ach.reward.item) giveItem(user, ach.reward.item, 1)
      unlockedNow.push(ach)
    }
  }
  return unlockedNow
}
