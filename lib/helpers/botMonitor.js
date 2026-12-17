import os from 'os'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { initUser } from '../database.js'
import { addExp } from '../level.js'
import { tag } from '../simple.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dbPath = path.join(__dirname, '..', 'database', 'database.json')

const MAX_ERRORS = 60
const MAX_ACTIVITY = 120
const XP_COOLDOWN_MS = 35_000

const xpCooldowns = new Map()

export function ensureMonitorData() {
  const data = global.db?.data
  if (!data) return null
  data.errorLog = Array.isArray(data.errorLog) ? data.errorLog : []
  data.activityLog = Array.isArray(data.activityLog) ? data.activityLog : []
  data.botStats = data.botStats && typeof data.botStats === 'object'
    ? data.botStats
    : { totalMessages: 0, totalCommands: 0, startedAt: Date.now() }
  if (typeof data.botStats.totalMessages !== 'number') data.botStats.totalMessages = 0
  if (typeof data.botStats.totalCommands !== 'number') data.botStats.totalCommands = 0
  if (typeof data.botStats.startedAt !== 'number') data.botStats.startedAt = Date.now()
  return data
}

export function registrarErrorBot(origen, err) {
  try {
    const data = ensureMonitorData()
    if (!data) return
    const message = err?.stack ? String(err.stack).split('\n').slice(0, 2).join(' | ') : String(err?.message || err || 'Error desconocido')
    data.errorLog.push({
      origen: String(origen || 'bot').slice(0, 80),
      mensaje: message.slice(0, 350),
      at: Date.now()
    })
    if (data.errorLog.length > MAX_ERRORS) {
      data.errorLog = data.errorLog.slice(-MAX_ERRORS)
    }
  } catch {}
}

export function registrarActividadBot(tipo, detalle, extra = {}) {
  try {
    const data = ensureMonitorData()
    if (!data) return
    data.activityLog.push({
      tipo: String(tipo || 'evento'),
      detalle: String(detalle || '').slice(0, 180),
      ...extra,
      at: Date.now()
    })
    if (data.activityLog.length > MAX_ACTIVITY) {
      data.activityLog = data.activityLog.slice(-MAX_ACTIVITY)
    }
  } catch {}
}

export function pluginDesactivado(plugin, settings) {
  const disabled = settings?.disabledPlugins
  if (!Array.isArray(disabled) || !disabled.length) return false
  for (const [name, p] of Object.entries(global.plugins || {})) {
    if (p === plugin && disabled.includes(name)) return true
  }
  return false
}

export function modoMantenimiento(settings, m) {
  return Boolean(settings?.maintenance && !m.isOwner)
}

export const recompensasNivelHitos = {
  5: { coins: 500, diamonds: 5, item: 'cofre_comun', title: 'Iniciado' },
  10: { coins: 1200, diamonds: 10, item: 'cofre_raro', title: 'Aventurero' },
  15: { coins: 2200, diamonds: 15, item: 'pocion_suerte', title: 'Veterano Dorado' },
  20: { coins: 3500, diamonds: 25, item: 'cofre_epico', title: 'Maestro Supremo' },
  30: { coins: 6000, diamonds: 40, item: 'cofre_legendario', title: 'Leyenda Viviente' },
  50: { coins: 12000, diamonds: 80, item: 'cofre_legendario', title: 'Inmortal' },
  100: { coins: 30000, diamonds: 200, item: 'cofre_legendario', title: 'Dios de AdamBot' }
}

export function aplicarHitosNivel(user, nivelAnterior, nivelActual) {
  if (!user) return []
  user.claimedLevelRewards = Array.isArray(user.claimedLevelRewards) ? user.claimedLevelRewards : []
  user.inventory = user.inventory && typeof user.inventory === 'object' ? user.inventory : {}
  const otorgados = []
  for (const [lvlStr, premio] of Object.entries(recompensasNivelHitos)) {
    const lvl = Number(lvlStr)
    if (lvl > nivelAnterior && lvl <= nivelActual && !user.claimedLevelRewards.includes(lvl)) {
      user.claimedLevelRewards.push(lvl)
      user.coins += premio.coins
      user.diamonds += premio.diamonds
      if (premio.item) {
        user.inventory[premio.item] = (user.inventory[premio.item] || 0) + 1
      }
      if (premio.title) user.title = premio.title
      otorgados.push({ level: lvl, ...premio })
    }
  }
  return otorgados
}

export function incrementarProgresoMision(user, clave, cantidad = 1) {
  if (!user || !user.registered) return
  const hoy = new Date().toISOString().slice(0, 10)
  const ahora = new Date()
  const inicioAnio = new Date(ahora.getFullYear(), 0, 1)
  const semana = `${ahora.getFullYear()}-W${Math.ceil((((ahora - inicioAnio) / 86400000) + inicioAnio.getDay() + 1) / 7)}`

  user.quests = user.quests && typeof user.quests === 'object' ? user.quests : {}
  if (user.quests.dailyDate !== hoy) {
    user.quests.dailyDate = hoy
    user.quests.daily = {}
    user.quests.dailyClaimed = []
  }
  if (user.quests.weeklyId !== semana) {
    user.quests.weeklyId = semana
    user.quests.weekly = {}
    user.quests.weeklyClaimed = []
  }
  user.quests.daily[clave] = (user.quests.daily[clave] || 0) + cantidad
  user.quests.weekly[clave] = (user.quests.weekly[clave] || 0) + cantidad
}

export function registrarActividadGrupo(m, esComando = false) {
  if (!m?.isGroup || m.fromMe) return
  const chat = global.db?.data?.chats?.[m.chat]
  if (!chat) return
  chat.activity = chat.activity && typeof chat.activity === 'object'
    ? chat.activity
    : { totalMessages: 0, totalMedia: 0, totalCommands: 0, users: {}, hours: {} }

  chat.activity.users ||= {}
  chat.activity.hours ||= {}

  const who = m.pn(m.sender)
  const entry = chat.activity.users[who] ||= { messages: 0, media: 0, commands: 0, lastSeen: 0 }
  entry.messages += 1
  entry.lastSeen = Date.now()
  chat.activity.totalMessages += 1

  if (/image|video|sticker|audio|document/i.test(m.mtype || '')) {
    entry.media += 1
    chat.activity.totalMedia += 1
  }
  if (esComando) {
    entry.commands += 1
    chat.activity.totalCommands += 1
  }

  const h = String(new Date().getHours()).padStart(2, '0')
  chat.activity.hours[h] = (chat.activity.hours[h] || 0) + 1
}

export async function procesarActividad(sock, m, { chat, isCommand = false } = {}) {
  try {
    if (!m || m.fromMe) return
    const data = ensureMonitorData()
    if (data) {
      data.botStats.totalMessages += 1
      if (isCommand) data.botStats.totalCommands += 1
    }

    registrarActividadGrupo(m, isCommand)

    const u = global.db?.data?.users?.[m.sender]
    if (!u) return

    u.stats = u.stats && typeof u.stats === 'object' ? u.stats : { messages: 0, commands: 0, gamesWon: 0 }
    u.stats.messages += 1
    if (isCommand) u.stats.commands += 1

    if (!u.registered) return
    incrementarProgresoMision(u, 'messages', 1)
    if (isCommand) incrementarProgresoMision(u, 'commands', 1)

    // XP pasivo por actividad en chat (con cooldown anti-spam)
    if (m.isGroup && chat && chat.xpactivo === false) return
    const key = `${m.chat}|${m.sender}`
    const now = Date.now()
    if (now - (xpCooldowns.get(key) || 0) < XP_COOLDOWN_MS) return
    xpCooldowns.set(key, now)

    const bonusMascota = u.pet?.level ? Math.min(10, Math.floor(u.pet.level / 2)) : 0
    const xpGanado = Math.floor(Math.random() * 9) + 8 + bonusMascota
    const nivelAntes = u.level

    if (!chat || chat.autolevelup || chat.autonivel !== false) {
      const lvl = addExp(u, xpGanado)
      if (lvl?.levelUp) {
        const hitos = aplicarHitosNivel(u, nivelAntes, u.level)
        if (chat?.anuncionivel !== false) {
          const lineas = [
            `🎉 _¡*${tag(m.sender)}* subió al nivel *${u.level}* por su actividad!_ 🔥`,
            `- _Recompensa: *+${lvl.monedas}* monedas y *+${lvl.diamantes}* diamantes._ 🪙`
          ]
          if (lvl.role) lineas.push(`- _Nuevo rango: *${lvl.role}*_ 🏷️`)
          for (const h of hitos) {
            lineas.push(`- _🏆 Hito Nivel ${h.level}: *+${h.coins}* monedas, *+${h.diamonds}* diamantes${h.item ? ` + 1x ${h.item}` : ''}_`)
          }
          await sock.sendMessage(m.chat, { text: lineas.join('\n'), mentions: [m.sender] }, { quoted: m }).catch(() => {})
        }
      }
    } else {
      u.exp += xpGanado
    }
  } catch (e) {
    registrarErrorBot('procesarActividad', e)
  }
}

export function infoSistema() {
  const mem = process.memoryUsage()
  const dbSize = fs.existsSync(dbPath) ? fs.statSync(dbPath).size : 0
  return {
    rssMb: (mem.rss / 1024 / 1024).toFixed(1),
    heapUsedMb: (mem.heapUsed / 1024 / 1024).toFixed(1),
    totalRamGb: (os.totalmem() / 1024 / 1024 / 1024).toFixed(2),
    freeRamGb: (os.freemem() / 1024 / 1024 / 1024).toFixed(2),
    cpus: os.cpus()?.length || 1,
    platform: `${os.platform()} (${os.arch()})`,
    node: process.version,
    dbKb: (dbSize / 1024).toFixed(1)
  }
}
