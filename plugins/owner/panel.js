import fs from 'fs'
import os from 'os'
import path from 'path'
import { fileURLToPath, pathToFileURL } from 'url'
import { getTarget, tag, formatTime } from '../../lib/simple.js'
import { initUser, saveDatabase, cuentaDe } from '../../lib/database.js'
import { ensureMonitorData, infoSistema } from '../../lib/helpers/botMonitor.js'
import { caja, separador } from '../../lib/helpers/caja.js'

const pluginsDir = fileURLToPath(new URL('../', import.meta.url))
const sleep = ms => new Promise(r => setTimeout(r, ms))
const fmtFecha = ts => {
  const d = new Date(ts)
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

let handler = async (m, { conn, args, text, command, usedPrefix, settings }) => {
  const cmd = command.toLowerCase()
  const data = ensureMonitorData()
  const users = global.db.data.users || {}
  const chats = global.db.data.chats || {}

  // --- PANEL PRINCIPAL / ESTADÍSTICAS GENERALES ---
  if (['ownerpanel', 'panel', 'botstats'].includes(cmd)) {
    const allUsers = Object.values(users)
    const regCount = allUsers.filter(u => u?.registered).length
    const bannedCount = allUsers.filter(u => u?.banned).length
    const groupsCount = Object.keys(chats).filter(k => k.endsWith('@g.us')).length
    const totalCoins = allUsers.reduce((s, u) => s + (u?.coins || 0) + (u?.bank || 0), 0)
    const totalDiamonds = allUsers.reduce((s, u) => s + (u?.diamonds || 0), 0)
    const sys = infoSistema()

    return m.reply(
      caja(' 👑 *「 PANEL DE PROPIETARIO 」* 👑', [
        ` _Bot:_ *${global.config.bot.name}* (v${global.config.bot.version})`,
        ` _Uptime:_ *${formatTime(process.uptime() * 1000)}*`,
        ` _Mantenimiento:_ ${settings.maintenance ? '🛠️ Activado' : '✅ Normal'}`,
        separador,
        ` _Usuarios totales:_ *${allUsers.length}* (Reg: ${regCount} | Ban: ${bannedCount})`,
        ` _Grupos registrados:_ *${groupsCount}*`,
        ` _Plugins activos:_ *${Object.keys(global.plugins).length}* (Deshab: ${(settings.disabledPlugins || []).length})`,
        ` _Mensajes vistos:_ *${data.botStats.totalMessages}* | _Comandos:_ *${data.botStats.totalCommands}*`,
        ` _Economía total:_ *${totalCoins}* 🪙 | *${totalDiamonds}* 💎`,
        ` _Memoria RAM:_ *${sys.rssMb} MB* | _BD:_ *${sys.dbKb} KB*`,
        separador,
        ` _${usedPrefix}estado_ | _${usedPrefix}listusers_ | _${usedPrefix}listgroups_`,
        ` _${usedPrefix}banuser_ | _${usedPrefix}unbanuser_ | _${usedPrefix}banlist_`,
        ` _${usedPrefix}plugins_ | _${usedPrefix}disableplugin_ | _${usedPrefix}enableplugin_`,
        ` _${usedPrefix}errores_ | _${usedPrefix}actlog_ | _${usedPrefix}broadcast_`,
        ` _${usedPrefix}mantenimiento_ | _${usedPrefix}limpiar_ | _${usedPrefix}limpiardb_`
      ])
    )
  }

  // --- ESTADO DEL BOT ---
  if (['estado', 'status', 'sysinfo'].includes(cmd)) {
    const sys = infoSistema()
    const state = conn.ws?.readyState === 1 ? '🟢 Conectado' : '🟡 Activo'
    return m.reply(caja(' 🖥️ *「 ESTADO DEL SISTEMA 」* 🖥️', [
      ` _Conexión:_ ${state}`,
      ` _Uptime:_ *${formatTime(process.uptime() * 1000)}*`,
      ` _Plataforma:_ ${sys.platform}`,
      ` _Node.js:_ ${sys.node}`,
      ` _CPUs:_ ${sys.cpus}`,
      ` _RAM Proceso (RSS):_ ${sys.rssMb} MB (Heap: ${sys.heapUsedMb} MB)`,
      ` _RAM Sistema Libre:_ ${sys.freeRamGb} GB / ${sys.totalRamGb} GB`,
      ` _Tamaño Base de Datos:_ ${sys.dbKb} KB`,
      ` _Plugins cargados:_ ${Object.keys(global.plugins).length}`,
      ` _Errores en historial:_ ${data.errorLog.length}`
    ]))
  }

  // --- USUARIOS Y GRUPOS REGISTRADOS ---
  if (cmd === 'listusers' || cmd === 'usuarios') {
    const page = Math.max(1, Number(args[0]) || 1)
    const perPage = 15
    const regs = Object.entries(users).filter(([, u]) => u?.registered)
    const totalPages = Math.max(1, Math.ceil(regs.length / perPage))
    const slice = regs.slice((page - 1) * perPage, page * perPage)
    if (!slice.length) return m.reply('_No hay usuarios en esa página._')
    const lineas = slice.map(([jid, u], i) =>
      ` ${(page - 1) * perPage + i + 1}. *${u.name || 'Sin nombre'}* (@${jid.split('@')[0]}) — Nv.${u.level || 1} | ${u.coins || 0}🪙${u.banned ? ' ⛔' : ''}`
    )
    return m.reply(
      `${caja(` 👥 *「 USUARIOS REGISTRADOS (${regs.length}) 」* 👥`, lineas)}\n_Página ${page}/${totalPages} — Usa *${usedPrefix + command} <pág>*_`,
      { mentions: slice.map(([j]) => j) }
    )
  }

  if (cmd === 'infousuario') {
    const target = getTarget(m, text)
    if (!target) return m.reply(`_Menciona, responde o indica el número del usuario._`)
    const who = m.pn(target)
    const u = cuentaDe(who)
    if (!u) return m.reply('_Usuario no encontrado en la base de datos._')
    return m.reply(caja(' 🔎 *「 INFO USUARIO (OWNER) 」* 🔎', [
      ` _JID:_ ${who}`,
      ` _Nombre:_ ${u.name || 'No registrado'}`,
      ` _Registrado:_ ${u.registered ? 'Sí' : 'No'} (Edad: ${u.age ?? 'N/A'})`,
      ` _Baneado:_ ${u.banned ? `⛔ Sí (${u.banReason || 'sin razón'})` : '✅ No'}`,
      ` _Nivel:_ ${u.level || 1} | _XP:_ ${u.exp || 0}`,
      ` _Monedas:_ ${u.coins || 0} (Banco: ${u.bank || 0}) | _Diamantes:_ ${u.diamonds || 0}`,
      ` _Mensajes:_ ${u.stats?.messages || 0} | _Comandos:_ ${u.stats?.commands || 0}`
    ]))
  }

 if (cmd === 'listgroups' || cmd === 'grupos') {
    let participando = {}
    try {
      participando = await conn.groupFetchAllParticipating()
    } catch {}
    const groupEntries = Object.entries(participando)
      .sort((a, b) => (b[1].participants?.length || 0) - (a[1].participants?.length || 0))
    if (!groupEntries.length) return m.reply('_El bot no está en ningún grupo ahora mismo._')
    const lineas = []
    for (const [i, [jid, meta]] of groupEntries.slice(0, 20).entries()) {
      const c = chats[jid] || {}
      const nombre = meta.subject || 'Sin nombre'
      const miembros = meta.participants?.length ?? meta.size ?? '?'
      if (lineas.length) lineas.push('')
      lineas.push(` ${i + 1}. *${nombre}*\n    👥 ${miembros} miembros · Bot ${c.bot === false ? '❌' : '✅'} \n    🆔 \`${jid}\``)
    }
    return m.reply(caja(` 🏘️ *「 GRUPOS (${groupEntries.length}) 」* 🏘️`, lineas))
  }

  // --- GESTIÓN DE USUARIOS BLOQUEADOS ---
  if (cmd === 'banuser') {
    const target = getTarget(m, text)
    if (!target) return m.reply(`_Menciona, responde o escribe el número a bloquear._\n_Ej: *${usedPrefix}banuser @user spam*_`)
    const who = m.pn(target)
    const u = initUser(who)
    const reason = text.replace(/@\d+/g, '').replace(/\d{8,15}/, '').trim() || 'Bloqueado por el propietario'
    u.banned = true
    u.banReason = reason
    u.bannedAt = Date.now()
    return m.reply(`⛔ _Usuario ${tag(who)} bloqueado del bot._\n- _Razón:_ ${reason}`, { mentions: [who] })
  }

  if (cmd === 'unbanuser') {
    const target = getTarget(m, text)
    if (!target) return m.reply(`_Menciona, responde o escribe el número a desbloquear._`)
    const who = m.pn(target)
    const u = initUser(who)
    if (!u.banned) return m.reply(`_${tag(who)} no está bloqueado._`, { mentions: [who] })
    u.banned = false
    delete u.banReason
    delete u.bannedAt
    return m.reply(`✅ _Usuario ${tag(who)} desbloqueado._`, { mentions: [who] })
  }

  if (cmd === 'banlist' || cmd === 'bloqueados') {
    const baneados = Object.entries(users).filter(([, u]) => u?.banned)
    if (!baneados.length) return m.reply('_No hay usuarios bloqueados en el bot._ ✅')
    const lineas = baneados.map(([jid, u], i) =>
      ` ${i + 1}. ${tag(jid)} (${u.name || 'Sin nombre'}) — _${u.banReason || 'sin razón'}_`
    )
    return m.reply(caja(` ⛔ *「 USUARIOS BLOQUEADOS (${baneados.length}) 」* ⛔`, lineas), {
      mentions: baneados.map(([j]) => j)
    })
  }

  // --- GESTIÓN DE PLUGINS ---
  if (cmd === 'plugins' || cmd === 'listplugins') {
    const disabled = settings.disabledPlugins || []
    const nombres = Object.keys(global.plugins).sort()
    const lineas = nombres.map(n => ` ${disabled.includes(n) ? '⛔' : '✅'} ${n}`)
    return m.reply(
      `${caja(` 🧩 *「 PLUGINS (${nombres.length}) 」* 🧩`, lineas)}\n\n` +
      `_Comandos:_ *${usedPrefix}disableplugin <ruta>*, *${usedPrefix}enableplugin <ruta>*, *${usedPrefix}reloadplugin <ruta>*`
    )
  }

  if (cmd === 'disableplugin') {
    const name = text.trim().replace(/\\/g, '/')
    if (!name || !global.plugins[name]) {
      return m.reply(`_Plugin no encontrado. Usa *${usedPrefix}plugins* para ver el nombre exacto (ej: games/dox.js)._`)
    }
    settings.disabledPlugins = Array.isArray(settings.disabledPlugins) ? settings.disabledPlugins : []
    if (!settings.disabledPlugins.includes(name)) settings.disabledPlugins.push(name)
    return m.reply(`⛔ _Plugin *${name}* desactivado._`)
  }

  if (cmd === 'enableplugin') {
    const name = text.trim().replace(/\\/g, '/')
    settings.disabledPlugins = Array.isArray(settings.disabledPlugins) ? settings.disabledPlugins : []
    if (!settings.disabledPlugins.includes(name)) {
      return m.reply(`_El plugin *${name}* no estaba desactivado._`)
    }
    settings.disabledPlugins = settings.disabledPlugins.filter(p => p !== name)
    return m.reply(`✅ _Plugin *${name}* reactivado._`)
  }

  if (cmd === 'reloadplugin') {
    const name = text.trim().replace(/\\/g, '/')
    if (!name) return m.reply(`_Indica la ruta del plugin, ej: *${usedPrefix}reloadplugin tools/calc.js*_`)
    const full = path.join(pluginsDir, name)
    if (!fs.existsSync(full)) return m.reply(`_No existe el archivo *plugins/${name}*._`)
    try {
      const mod = await import(`${pathToFileURL(full).href}?reload=${Date.now()}`)
      if (typeof mod.default !== 'function' || !mod.default.command) {
        return m.reply('_El archivo no exporta un handler válido con command._')
      }
      global.plugins[name] = mod.default
      return m.reply(`♻️ _Plugin *${name}* recargado correctamente._`)
    } catch (e) {
      return m.reply(`❌ _Error recargando *${name}*:*_\n${e.message}`)
    }
  }

  // --- HISTORIAL DE ERRORES ---
  if (cmd === 'errores' || cmd === 'errorlog') {
    if (!data.errorLog.length) return m.reply('✅ _No hay errores registrados en el historial._')
    const recientes = data.errorLog.slice(-15).reverse()
    const lineas = recientes.map((e, i) => ` ${i + 1}. [${fmtFecha(e.at)}] *${e.origen}*: ${e.mensaje.slice(0, 140)}`)
    return m.reply(caja(` 🐛 *「 HISTORIAL DE ERRORES (${data.errorLog.length}) 」* 🐛`, lineas))
  }

  if (cmd === 'clearerrores') {
    data.errorLog = []
    return m.reply('🗑️ _Historial de errores limpiado._')
  }

  // --- REGISTRO DE ACTIVIDAD ---
  if (cmd === 'actlog' || cmd === 'activitylog') {
    if (!data.activityLog.length) return m.reply('_No hay actividad registrada aún._')
    const recientes = data.activityLog.slice(-20).reverse()
    const lineas = recientes.map(a => ` [${fmtFecha(a.at)}] (${a.tipo}) ${a.detalle}`)
    return m.reply(caja(' 📋 *「 REGISTRO DE ACTIVIDAD 」* 📋', lineas))
  }

  if (cmd === 'clearactlog') {
    data.activityLog = []
    return m.reply('🗑️ _Registro de actividad limpiado._')
  }

  // --- ANUNCIOS GLOBALES ---
  if (['broadcast', 'bc', 'bcgrupos', 'bcprivados'].includes(cmd)) {
    const msgText = text.trim()
    const hasImage = m.quoted && /^image\//.test(m.quoted.mimetype || '')
    if (!msgText && !hasImage) {
      return m.reply(`_Escribe el mensaje del anuncio o responde a una imagen con *${usedPrefix + command} <texto>*._`)
    }

    const targets = []
    if (cmd === 'broadcast' || cmd === 'bc' || cmd === 'bcgrupos') {
      for (const jid of Object.keys(chats)) {
        if (jid.endsWith('@g.us') && chats[jid]?.bot !== false) targets.push(jid)
      }
    }
    if (cmd === 'broadcast' || cmd === 'bc' || cmd === 'bcprivados') {
      for (const [jid, u] of Object.entries(users)) {
        if (jid.endsWith('@s.whatsapp.net') && u?.registered && !u?.banned) targets.push(jid)
      }
    }

    const unicos = [...new Set(targets)]
    if (!unicos.length) return m.reply('_No hay destinatarios disponibles._')

    await m.reply(`📢 _Enviando anuncio a *${unicos.length}* chats..._`)
    const imgBuf = hasImage ? await m.quoted.download() : null
    const body = `📢 *「 ANUNCIO OFICIAL 」*\n\n${msgText}`
    let ok = 0, fail = 0
    for (const jid of unicos) {
      try {
        if (imgBuf) await conn.sendMessage(jid, { image: imgBuf, caption: body })
        else await conn.sendMessage(jid, { text: body })
        ok++
      } catch {
        fail++
      }
      await sleep(1200)
    }
    return m.reply(`✅ _Anuncio completado: *${ok}* enviados, *${fail}* fallidos._`)
  }

  // --- HERRAMIENTAS DE MANTENIMIENTO ---
  if (cmd === 'mantenimiento' || cmd === 'maintenance') {
    const opt = (args[0] || '').toLowerCase()
    if (opt === 'on') {
      settings.maintenance = true
      return m.reply('🛠️ _Modo mantenimiento *ACTIVADO*. Solo el propietario puede usar comandos._')
    }
    if (opt === 'off') {
      settings.maintenance = false
      return m.reply('✅ _Modo mantenimiento *DESACTIVADO*. El bot vuelve a responder normalmente._')
    }
    return m.reply(`_Estado actual:_ *${settings.maintenance ? 'Activado' : 'Desactivado'}*\n_Usa *${usedPrefix + command} on/off*._`)
  }

  if (cmd === 'limpiar' || cmd === 'cleanmemory' || cmd === 'limpiartmp') {
    let borrados = 0
    try {
      const tmp = os.tmpdir()
      for (const f of fs.readdirSync(tmp)) {
        if (/^(webp2mp4-|tomp3-|efecto-|pdf-|conv-)/.test(f)) {
          fs.rmSync(path.join(tmp, f), { recursive: true, force: true })
          borrados++
        }
      }
    } catch {}
    saveDatabase()
    if (typeof global.gc === 'function') global.gc()
    return m.reply(`🧹 _Limpieza completada: *${borrados}* archivos/carpetas temporales eliminados y base de datos guardada._`)
  }

  if (cmd === 'limpiardb') {
    let eliminados = 0
    for (const [jid, u] of Object.entries(users)) {
      if (!u?.registered && !u?.banned && (u?.coins || 0) === 0 && (u?.diamonds || 0) === 0 && (u?.exp || 0) < 10) {
        delete users[jid]
        eliminados++
      }
    }
    saveDatabase()
    return m.reply(`🧹 _Limpieza de base de datos: se eliminaron *${eliminados}* perfiles vacíos sin registro._`)
  }
}

handler.command = [
  'ownerpanel', 'panel', 'botstats',
  'estado', 'status', 'sysinfo',
  'listusers', 'usuarios', 'infousuario', 'listgroups', 'grupos',
  'banuser', 'unbanuser', 'banlist', 'bloqueados',
  'plugins', 'listplugins', 'disableplugin', 'enableplugin', 'reloadplugin',
  'errores', 'errorlog', 'clearerrores',
  'actlog', 'activitylog', 'clearactlog',
  'broadcast', 'bc', 'bcgrupos', 'bcprivados',
  'mantenimiento', 'maintenance', 'limpiar', 'cleanmemory', 'limpiartmp', 'limpiardb'
]
handler.owner = true
handler.allowPrivate = true
handler.exp = 0

export default handler
