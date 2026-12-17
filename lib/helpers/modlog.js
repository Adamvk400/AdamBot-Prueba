import { jidNumber } from './jid.js'

const MAX_LOG = 100

export function ensureModData(chat) {
  if (!chat) return null
  chat.badwords = Array.isArray(chat.badwords) ? chat.badwords : []
  chat.blockedDomains = Array.isArray(chat.blockedDomains) ? chat.blockedDomains : []
  chat.blacklist = chat.blacklist && typeof chat.blacklist === 'object' ? chat.blacklist : {}
  chat.infractions = Array.isArray(chat.infractions) ? chat.infractions : []
  chat.expulsions = Array.isArray(chat.expulsions) ? chat.expulsions : []
  return chat
}

export function ensureGlobalBlacklist() {
  global.db.data.blacklist ||= {}
  return global.db.data.blacklist
}

export function registrarInfraccion(chat, { who, reason = 'sin especificar', type = 'warn', action = 'warn', by = 'system', count = 0 } = {}) {
  if (!chat || !who) return
  ensureModData(chat)
  const entry = {
    who: jidNumber(who),
    jid: who,
    reason: String(reason || 'sin especificar').slice(0, 200),
    type,
    action,
    by: by === 'system' ? 'system' : jidNumber(by),
    count,
    at: Date.now()
  }
  chat.infractions.push(entry)
  if (chat.infractions.length > MAX_LOG) chat.infractions = chat.infractions.slice(-MAX_LOG)

  if (action === 'kick') {
    chat.expulsions.push(entry)
    if (chat.expulsions.length > MAX_LOG) chat.expulsions = chat.expulsions.slice(-MAX_LOG)
  }
}
