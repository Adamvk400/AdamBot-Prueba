import { getTarget, isBotJid, tag } from '../../lib/simple.js'
import { isOwnerJid, isParticipantAdmin } from '../../lib/permissions.js'
import { maxWarns } from '../../lib/helpers/warns.js'
import { ensureModData, ensureGlobalBlacklist } from '../../lib/helpers/modlog.js'
import { DEFAULT_BADWORDS } from '../../lib/helpers/badwordsPreset.js'
import { caja } from '../../lib/helpers/caja.js'

const fmtFecha = ts => {
  const d = new Date(ts)
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

let handler = async (m, { conn, text, args, usedPrefix, command, chat, participants }) => {
  ensureModData(chat)
  const cmd = command.toLowerCase()

  // --- ANTIPALABRAS ---
  if (cmd === 'antipalabras' || cmd === 'filtropalabras') {
    if (!(m.isAdmin || m.isOwner)) return m.reply(global.messages.admin)
    const opt = (args[0] || '').toLowerCase()
    if (opt === 'on') {
      chat.antipalabras = true
      return m.reply(`✅ _Bloqueador de malas palabras *ACTIVADO* (filtro automático ${chat.useDefaultBadwords !== false ? 'activo' : 'desactivado'} + ${chat.badwords.length} personalizadas)._${!m.isBotAdmin ? `\n⚠️ ${global.messages.botAdmin}` : ''}`)
    }
    if (opt === 'off') {
      chat.antipalabras = false
      return m.reply('🔒 _Bloqueador de malas palabras *DESACTIVADO*._')
    }
    if (opt === 'base' || opt === 'preset') {
      const sub = (args[1] || '').toLowerCase()
      if (sub === 'off') { chat.useDefaultBadwords = false; return m.reply('✅ _Diccionario base desactivado: solo se bloquearán tus palabras de *addpalabra*._') }
      if (sub === 'on') { chat.useDefaultBadwords = true; return m.reply('✅ _Diccionario base activado._') }
    }
    return m.reply(
      `🤬 _*Bloqueador de malas palabras:*_ ${chat.antipalabras ? '✅ ON' : '❌ OFF'}\n` +
      `- _Diccionario base:_ ${chat.useDefaultBadwords !== false ? `✅ ON (${DEFAULT_BADWORDS.length} palabras)` : '❌ OFF'}\n` +
      `- _Personalizadas:_ *${chat.badwords.length}*\n\n` +
      `_Comandos:_ *${usedPrefix}antipalabras on/off*, *${usedPrefix}antipalabras base on/off*, *${usedPrefix}addpalabra*, *${usedPrefix}delpalabra*, *${usedPrefix}palabras*`
    )
  }

  if (cmd === 'addpalabra') {
    if (!(m.isAdmin || m.isOwner)) return m.reply(global.messages.admin)
    const palabra = text.trim().toLowerCase()
    if (!palabra) return m.reply(`_Escribe la palabra a prohibir, ej: *${usedPrefix + command} grosería*_`)
    if (palabra.length < 2) return m.reply('_La palabra debe tener al menos 2 caracteres._')
    if (chat.badwords.includes(palabra)) return m.reply(`_La palabra *"${palabra}"* ya está en la lista._`)
    chat.allowedWords = (chat.allowedWords || []).filter(w => w !== palabra)
    chat.badwords.push(palabra)
    return m.reply(`✅ _Palabra *"${palabra}"* añadida al filtro antipalabras._\n${chat.antipalabras ? '' : `⚠️ _Actívalo con *${usedPrefix}antipalabras on*._`}`.trim())
  }

  if (cmd === 'delpalabra') {
    if (!(m.isAdmin || m.isOwner)) return m.reply(global.messages.admin)
    const palabra = text.trim().toLowerCase()
    if (!palabra) return m.reply(`_Escribe la palabra a eliminar, ej: *${usedPrefix + command} palabra*_`)
    const idx = chat.badwords.indexOf(palabra)
    if (idx !== -1) {
      chat.badwords.splice(idx, 1)
      return m.reply(`✅ _Palabra *"${palabra}"* eliminada de la lista._`)
    }
    if (DEFAULT_BADWORDS.includes(palabra)) {
      chat.allowedWords = Array.isArray(chat.allowedWords) ? chat.allowedWords : []
      if (!chat.allowedWords.includes(palabra)) chat.allowedWords.push(palabra)
      return m.reply(`✅ _Palabra *"${palabra}"* permitida (excluida del filtro base)._`)
    }
    return m.reply(`_La palabra *"${palabra}"* no está en la lista._`)
  }

  if (cmd === 'palabras' || cmd === 'listapalabras') {
    if (!(m.isAdmin || m.isOwner)) return m.reply(global.messages.admin)
    const baseTxt = chat.useDefaultBadwords !== false ? `✅ Diccionario base (${DEFAULT_BADWORDS.length} palabras)` : '❌ Diccionario base desactivado'
    if (!chat.badwords.length) {
      return m.reply(`🤬 _*Filtro antipalabras:*_ ${chat.antipalabras ? '✅' : '❌'}\n_${baseTxt}_\n_No hay palabras personalizadas. Usa *${usedPrefix}addpalabra <palabra>*._`)
    }
    return m.reply(caja(' 🤬 *「 PALABRAS PROHIBIDAS 」* 🤬', [
      ` _Estado:_ ${chat.antipalabras ? '✅ Activado' : '❌ Desactivado'}`,
      ` _Base:_ ${baseTxt}`,
      ...chat.badwords.map((p, i) => ` ${i + 1}. ${p}`)
    ]))
  }

  // --- CONSULTAR / REINICIAR ADVERTENCIAS ---
  if (cmd === 'verwarns' || cmd === 'miswarns') {
    const target = cmd === 'miswarns' ? m.sender : (getTarget(m, text) || m.sender)
    const who = m.pn(target)
    const count = chat.warns?.[who] || 0
    const ultimas = chat.infractions.filter(i => i.jid === who || i.who === who.split('@')[0]).slice(-5)
    const lineas = [
      ` _Usuario:_ ${tag(who)}`,
      ` _Advertencias actuales:_ *${count}/${maxWarns}* ⚠️`
    ]
    if (ultimas.length) {
      lineas.push(' _Últimas infracciones:_')
      for (const inf of ultimas) {
        lineas.push(` • [${fmtFecha(inf.at)}] (${inf.type}) ${inf.reason}`)
      }
    } else {
      lineas.push(' _Sin historial de infracciones._ ✨')
    }
    return m.reply(caja(' ⚠️ *「 ADVERTENCIAS 」* ⚠️', lineas), { mentions: [who] })
  }

  if (cmd === 'resetwarns' || cmd === 'limpiarwarns') {
    if (!(m.isAdmin || m.isOwner)) return m.reply(global.messages.admin)
    const target = getTarget(m, text)
    if (!target) return m.reply('_Menciona o responde a un usuario para reiniciar sus advertencias._')
    const who = m.pn(target)
    delete chat.warns[who]
    return m.reply(`✅ _Se reiniciaron todas las advertencias de ${tag(who)} (0/${maxWarns})._`, { mentions: [who] })
  }

  // --- REGISTRO DE INFRACCIONES Y EXPULSIONES ---
  if (cmd === 'infracciones' || cmd === 'modlog') {
    if (!(m.isAdmin || m.isOwner)) return m.reply(global.messages.admin)
    const target = getTarget(m, text)
    const who = target ? m.pn(target) : null
    const lista = who
      ? chat.infractions.filter(i => i.jid === who || i.who === who.split('@')[0])
      : chat.infractions
    if (!lista.length) return m.reply('_No hay infracciones registradas en este grupo._ ✅')
    const recientes = lista.slice(-15).reverse()
    const lineas = recientes.map(i =>
      ` [${fmtFecha(i.at)}] @${i.who} • *${i.action === 'kick' ? 'EXPULSIÓN' : 'WARN'}* (${i.type}): ${i.reason}`
    )
    return m.reply(caja(' 📋 *「 REGISTRO DE INFRACCIONES 」* 📋', lineas), {
      mentions: [...new Set(recientes.map(i => `${i.who}@s.whatsapp.net`))]
    })
  }

  if (cmd === 'expulsiones' || cmd === 'banlog') {
    if (!(m.isAdmin || m.isOwner)) return m.reply(global.messages.admin)
    if (!chat.expulsions.length) return m.reply('_No hay expulsiones registradas por el sistema en este grupo._')
    const recientes = chat.expulsions.slice(-15).reverse()
    const lineas = recientes.map(i =>
      ` [${fmtFecha(i.at)}] @${i.who} • (${i.type}) ${i.reason}`
    )
    return m.reply(caja(' 🚫 *「 REGISTRO DE EXPULSIONES 」* 🚫', lineas), {
      mentions: [...new Set(recientes.map(i => `${i.who}@s.whatsapp.net`))]
    })
  }

  // --- LISTA NEGRA ---
  if (['blacklist', 'listanegra', 'bladd', 'bldel', 'bllist'].includes(cmd)) {
    if (!(m.isAdmin || m.isOwner)) return m.reply(global.messages.admin)
    let sub = cmd === 'bladd' ? 'add' : cmd === 'bldel' ? 'del' : cmd === 'bllist' ? 'list' : (args[0] || '').toLowerCase()
    const isGlobal = args.includes('--global') && m.isOwner
    const store = isGlobal ? ensureGlobalBlacklist() : chat.blacklist

    if (!sub || sub === 'list' || sub === 'lista' || sub === 'ver') {
      const entries = Object.entries(store)
      if (!entries.length) {
        return m.reply(`_La lista negra ${isGlobal ? 'global' : 'del grupo'} está vacía._\n_Usa *${usedPrefix}blacklist add @user [razón]* para añadir._`)
      }
      const lineas = entries.map(([jid, info], i) =>
        ` ${i + 1}. ${tag(jid)} — _${info.reason || 'sin razón'}_ (${fmtFecha(info.at)})`
      )
      return m.reply(caja(` ⛔ *「 LISTA NEGRA ${isGlobal ? 'GLOBAL' : 'GRUPO'} 」* ⛔`, lineas), {
        mentions: entries.map(([j]) => j)
      })
    }

    if (sub === 'add' || sub === 'agregar' || sub === 'añadir') {
      const target = getTarget(m, text)
      if (!target) return m.reply(`_Menciona, responde o escribe el número del usuario._\n_Ej: *${usedPrefix}blacklist add @usuario spam*_`)
      const who = m.pn(target)
      if (who === m.sender) return m.reply('_No puedes agregarte a ti mismo._')
      if (isOwnerJid(who)) return m.reply('_No puedes añadir al dueño del bot._')
      if (isBotJid(conn, target) || (!isGlobal && isParticipantAdmin(participants, target))) {
        return m.reply('_No puedes añadir a un administrador o al bot._')
      }
      const reason = text.replace(/^(add|agregar|añadir)\s*/i, '').replace(/--\S+/g, '').replace(/@\d+/g, '').replace(/\d{8,15}/, '').trim() || 'sin especificar'
      store[who] = { reason, by: m.sender, at: Date.now() }
      if (!isGlobal && m.isBotAdmin) {
        await conn.groupParticipantsUpdate(m.chat, [target], 'remove').catch(() => {})
      }
      return m.reply(`⛔ _${tag(who)} añadido a la lista negra ${isGlobal ? 'global' : 'del grupo'}._\n- _*Razón:* ${reason}_`, { mentions: [who] })
    }

    if (sub === 'del' || sub === 'quitar' || sub === 'remove') {
      const target = getTarget(m, text)
      if (!target) return m.reply(`_Menciona, responde o escribe el número a quitar._`)
      const who = m.pn(target)
      if (!store[who]) return m.reply(`_${tag(who)} no está en la lista negra._`, { mentions: [who] })
      delete store[who]
      return m.reply(`✅ _${tag(who)} eliminado de la lista negra ${isGlobal ? 'global' : 'del grupo'}._`, { mentions: [who] })
    }

    return m.reply(`_Uso: *${usedPrefix}blacklist add/del/list @usuario [razón]*_`)
  }

  // --- DOMINIOS MALICIOSOS PERSONALIZADOS ---
  if (cmd === 'adddominio') {
    if (!(m.isAdmin || m.isOwner)) return m.reply(global.messages.admin)
    const dom = text.trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0]
    if (!dom || !dom.includes('.')) return m.reply(`_Escribe un dominio válido, ej: *${usedPrefix + command} spam-link.com*_`)
    if (chat.blockedDomains.includes(dom)) return m.reply(`_El dominio *${dom}* ya está bloqueado._`)
    chat.blockedDomains.push(dom)
    return m.reply(`✅ _Dominio *${dom}* añadido a la protección antimalicioso._`)
  }

  if (cmd === 'deldominio') {
    if (!(m.isAdmin || m.isOwner)) return m.reply(global.messages.admin)
    const dom = text.trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0]
    const idx = chat.blockedDomains.indexOf(dom)
    if (idx === -1) return m.reply(`_Ese dominio no está en la lista personalizada._`)
    chat.blockedDomains.splice(idx, 1)
    return m.reply(`✅ _Dominio *${dom}* eliminado._`)
  }

  if (cmd === 'dominios') {
    if (!(m.isAdmin || m.isOwner)) return m.reply(global.messages.admin)
    if (!chat.blockedDomains.length) {
      return m.reply(`_No hay dominios personalizados bloqueados (los dominios phishing/IP-logger conocidos ya vienen protegidos si activas *${usedPrefix}on antimalicioso*)._`)
    }
    return m.reply(caja(' 🛡️ *「 DOMINIOS BLOQUEADOS 」* 🛡️', chat.blockedDomains.map((d, i) => ` ${i + 1}. ${d}`)))
  }

  // --- CONFIGURAR ANTIFLOOD ---
  if (cmd === 'setflood') {
    if (!(m.isAdmin || m.isOwner)) return m.reply(global.messages.admin)
    const limite = Number(args[0])
    const segs = Number(args[1] || 5)
    if (!Number.isInteger(limite) || limite < 3 || limite > 20 || !Number.isInteger(segs) || segs < 2 || segs > 60) {
      return m.reply(`_Uso: *${usedPrefix}setflood <mensajes 3-20> [segundos 2-60]*_\n_Actual: *${chat.floodLimit || 5}* mensajes en *${(chat.floodWindowMs || 5000) / 1000}s*._`)
    }
    chat.floodLimit = limite
    chat.floodWindowMs = segs * 1000
    return m.reply(`✅ _Antiflood configurado: *${limite}* mensajes en *${segs}s*._`)
  }
}

handler.command = [
  'antipalabras', 'filtropalabras',
  'addpalabra', 'delpalabra', 'palabras', 'listapalabras',
  'verwarns', 'miswarns', 'resetwarns', 'limpiarwarns',
  'infracciones', 'modlog', 'expulsiones', 'banlog',
  'blacklist', 'listanegra', 'bladd', 'bldel', 'bllist',
  'adddominio', 'deldominio', 'dominios',
  'setflood'
]
handler.group = true

export default handler
