import { advertir } from '../helpers/warns.js'
import { ensureModData, ensureGlobalBlacklist, registrarInfraccion } from '../helpers/modlog.js'
import { DEFAULT_BADWORDS } from '../helpers/badwordsPreset.js'
import { initChat } from '../database.js'
import { jidFromEvent } from '../helpers/jid.js'
import { isOwnerJid } from '../permissions.js'
import { tag } from '../simple.js'

// Detección de flood y mensajes repetidos
const floodHistorial = new Map()
const repetidosHistorial = new Map()

setInterval(() => {
  const ahora = Date.now()
  for (const [k, hits] of floodHistorial) {
    if (!hits.some(t => ahora - t < 15_000)) floodHistorial.delete(k)
  }
  for (const [k, item] of repetidosHistorial) {
    if (ahora - item.last > 45_000) repetidosHistorial.delete(k)
  }
}, 60_000).unref()

const normalizar = t => String(t || '')
  .toLowerCase()
  .normalize('NFD')
  .replace(/\p{M}/gu, '')
  .replace(/[@4]/g, 'a')
  .replace(/[3]/g, 'e')
  .replace(/[1!|]/g, 'i')
  .replace(/[0]/g, 'o')
  .replace(/[$5]/g, 's')

const dominiosMaliciosos = [
  'iplogger.org', 'iplogger.com', 'iplogger.ru', '2no.co', 'yip.su', 'grabify.link',
  'blasze.com', 'ps3cfw.com', 'lovebird.guru', 'trulove.guru', 'dateing.club',
  'shrekis.life', 'headshot.monster', 'gaming-at-my.best', 'progaming.monster',
  'yourmy.monster', 'screenshare.host', 'imageshare.best', 'screenshot.best',
  'gamingfun.me', 'catsnthing.com', 'catsnthings.fun', 'curiouscat.club',
  'joinmy.site', 'fortnitechat.site', 'fortnight.space', 'freegiftcards.co',
  'stopify.co', 'leancoding.co', 'bit.do', 'shorte.st', 'adf.ly', 'bc.vc',
  'discord-nitro.com', 'discrod.gift', 'dlscord.com', 'steamcommunlty.com',
  'whatsapp-verify.com', 'whatsapp-hack.com'
]

const patronesMaliciosos = [
  /https?:\/\/\d{1,3}(?:\.\d{1,3}){3}/i, // IP directa
  /https?:\/\/xn--/i, // Punycode homograph attack
  /https?:\/\/\S+\.(?:exe|scr|bat|vbs|cmd|msi|apk)(?:[?#\s]|$)/i, // Ejecutables directos
  /https?:\/\/\S*(?:free-?nitro|discord-?nitro|claim-?nitro|whatsapp-?ban|hack-?whatsapp|robux-?free|phish|malware|stealer)\S*/i
]

const linkRegex = /https?:\/\/[^\s<>()]+|(?:^|\s)(?:[\w-]+\.)+[a-z]{2,}(?:\/\S*)?/gi

export function esUsuarioBloqueado(m) {
  if (!m || m.fromMe || m.isOwner) return false
  const who = m.pn(m.sender)
  const gbl = ensureGlobalBlacklist()
  if (gbl[who] || gbl[m.sender]) return true
  if (m.isGroup) {
    const chat = global.db?.data?.chats?.[m.chat]
    if (chat?.blacklist?.[who] || chat?.blacklist?.[m.sender]) return true
  }
  return false
}

export async function verificarListaNegraAlEntrar(sock, update) {
  try {
    const { id, participants, action } = update
    if (!id?.endsWith('@g.us') || action !== 'add' || !participants?.length) return
    const chat = ensureModData(initChat(id))
    const gbl = ensureGlobalBlacklist()

    for (const p of participants) {
      const target = jidFromEvent(p)
      if (!target || isOwnerJid(target)) continue
      const entrada = chat.blacklist?.[target] || gbl[target]
      if (!entrada) continue

      await sock.groupParticipantsUpdate(id, [target], 'remove').catch(() => {})
      registrarInfraccion(chat, {
        who: target,
        reason: `Lista negra: ${entrada.reason || 'usuario bloqueado'}`,
        type: 'blacklist',
        action: 'kick',
        by: 'system'
      })
      await sock.sendMessage(id, {
        text: `🚫 _${tag(target)} está en la *lista negra* (${entrada.reason || 'sin razón'}) y fue expulsado automáticamente._`,
        mentions: [target]
      }).catch(() => {})
    }
  } catch (e) {
    console.error('❌ Error verificarListaNegraAlEntrar:', e.message)
  }
}

async function borrarSilencioso(sock, m) {
  if (!m.isBotAdmin) return
  await sock.sendMessage(m.chat, { delete: m.key }).catch(() => {})
}

export async function moderationEvent(sock, m) {
  try {
    if (!m || m.fromMe) return false

    // Bloqueo por lista negra
    if (esUsuarioBloqueado(m)) {
      if (m.isGroup && m.isBotAdmin && !m.isAdmin && !m.isOwner) {
        const who = m.pn(m.sender)
        await borrarSilencioso(sock, m)
        await sock.groupParticipantsUpdate(m.chat, [m.key.participant || m.sender], 'remove').catch(() => {})
        const chat = ensureModData(global.db.data.chats[m.chat])
        registrarInfraccion(chat, { who, reason: 'Lista negra', type: 'blacklist', action: 'kick', by: 'system' })
      }
      return true
    }

    if (!m.isGroup || m.isAdmin || m.isOwner) return false

    const chat = ensureModData(global.db.data.chats[m.chat])
    if (!chat) return false
    const who = m.pn(m.sender)
    const target = m.key.participant || m.sender
    const text = (m.text || '').trim()

    // 1. Protección contra enlaces maliciosos
    if (chat.antimalicioso && text) {
      const links = [...text.matchAll(linkRegex)].map(x => x[0].trim().toLowerCase())
      if (links.length) {
        const personalizados = (chat.blockedDomains || []).map(d => d.toLowerCase())
        const lista = [...dominiosMaliciosos, ...personalizados]
        const malo = links.find(url =>
          lista.some(dom => url.includes(dom)) ||
          patronesMaliciosos.some(rx => { rx.lastIndex = 0; return rx.test(url) })
        )
        if (malo) {
          await borrarSilencioso(sock, m)
          await advertir(sock, m, chat, {
            who,
            target,
            reason: 'enlace malicioso o sospechoso',
            type: 'antimalicioso'
          })
          return true
        }
      }
    }

    // 2. Antipalabras configurables + filtro base automático
    if (chat.antipalabras && text) {
      const permitidas = new Set((chat.allowedWords || []).map(w => normalizar(w).trim()))
      const usarBase = chat.useDefaultBadwords !== false
      const diccionario = [
        ...(usarBase ? DEFAULT_BADWORDS : []),
        ...(chat.badwords || [])
      ].filter(p => p && !permitidas.has(normalizar(p).trim()))

      if (diccionario.length) {
        const limpio = normalizar(text)
        const encontrada = diccionario.find(p => {
          const np = normalizar(p).trim()
          if (!np) return false
          const esc = np.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
          return new RegExp(`(?:^|[^\\p{L}\\p{N}])${esc}(?:$|[^\\p{L}\\p{N}])`, 'iu').test(limpio)
        })
        if (encontrada) {
          await borrarSilencioso(sock, m)
          await advertir(sock, m, chat, {
            who,
            target,
            reason: `uso de palabra prohibida ("${encontrada}")`,
            type: 'antipalabras'
          })
          return true
        }
      }
    }

    // 3. Antiflood y detección de mensajes repetidos
    if (chat.antiflood || chat.antirepetidos) {
      const clave = `${m.chat}|${who}`
      const ahora = Date.now()

      if (chat.antiflood) {
        const maxMsgs = chat.floodLimit || 5
        const ventanaMs = chat.floodWindowMs || 5000
        const hits = (floodHistorial.get(clave) || []).filter(t => ahora - t < ventanaMs)
        hits.push(ahora)
        if (hits.length >= maxMsgs) {
          floodHistorial.delete(clave)
          await borrarSilencioso(sock, m)
          await advertir(sock, m, chat, {
            who,
            target,
            reason: 'flood (envío masivo de mensajes)',
            type: 'antiflood'
          })
          return true
        }
        floodHistorial.set(clave, hits)
      }

      if (chat.antirepetidos && text && text.length >= 4) {
        const norm = text.toLowerCase().replace(/\s+/g, ' ')
        const prev = repetidosHistorial.get(clave)
        if (prev && prev.text === norm && ahora - prev.last < 30_000) {
          prev.count += 1
          prev.last = ahora
          if (prev.count >= 3) {
            repetidosHistorial.delete(clave)
            await borrarSilencioso(sock, m)
            await advertir(sock, m, chat, {
              who,
              target,
              reason: 'mensajes repetidos (spam)',
              type: 'antirepetidos'
            })
            return true
          }
        } else {
          repetidosHistorial.set(clave, { text: norm, count: 1, last: ahora })
        }
      }
    }

    return false
  } catch (e) {
    console.error('❌ Error en moderationEvent:', e.message)
    return false
  }
}
