import { tag } from '../../lib/simple.js'
import { caja } from '../../lib/helpers/caja.js'
import { chatFeatures } from '../../lib/features.js'

let handler = async (m, { conn, text, command, usedPrefix, chat, groupMetadata, participants }) => {
  const cmd = command.toLowerCase()

  if (cmd === 'infogrupo' || cmd === 'groupinfo' || cmd === 'gpinfo') {
    const admins = participants.filter(p => p.admin)
    const owner = groupMetadata?.ownerPn || groupMetadata?.owner
    const creado = groupMetadata?.creation ? new Date(groupMetadata.creation * 1000).toLocaleDateString('es-ES') : 'Desconocido'
    const activas = chatFeatures.filter(f => chat[f]).join(', ') || 'ninguna'
    const lineas = [
      ` _Nombre:_ *${groupMetadata?.subject || 'Sin nombre'}*`,
      ` _ID:_ ${m.chat}`,
      ` _Creador:_ ${owner ? tag(owner) : 'Desconocido'}`,
      ` _Creado el:_ ${creado}`,
      ` _Miembros:_ *${participants.length}*`,
      ` _Administradores:_ *${admins.length}*`,
      ` _Solo admins escriben:_ ${groupMetadata?.announce ? '🔒 Sí' : '🔓 No'}`,
      ` _NSFW:_ ${chat.nsfw ? '🔞 Activado' : '🔒 Desactivado'}`,
      ` _Funciones activas:_ ${activas}`
    ]
    return m.reply(caja(' 👥 *「 INFO DEL GRUPO 」* 👥', lineas), { mentions: owner ? [owner] : [] })
  }

  if (cmd === 'admins' || cmd === 'listadmins' || cmd === 'staff') {
    const admins = participants.filter(p => p.admin)
    if (!admins.length) return m.reply('_No se encontraron administradores._')
    const jids = admins.map(p => p.phoneNumber || p.jid || p.id)
    const lineas = admins.map((p, i) => {
      const j = p.phoneNumber || p.jid || p.id
      const rol = p.admin === 'superadmin' ? '👑 Creador' : '🛡️ Admin'
      return ` ${i + 1}. ${tag(j)} (${rol})`
    })
    return m.reply(caja(' 🛡️ *「 ADMINISTRADORES 」* 🛡️', lineas), { mentions: jids })
  }

  if (cmd === 'llamaradmins' || cmd === 'reportaradmin') {
    const admins = participants.filter(p => p.admin)
    const jids = admins.map(p => p.phoneNumber || p.jid || p.id)
    const motivo = text.trim() || 'Atención requerida en el grupo'
    return m.reply(
      `🚨 *¡Llamado a Administradores!* 🚨\n- _Solicitado por:_ ${tag(m.sender)}\n- _Motivo:_ ${motivo}\n\n${jids.map(j => tag(j)).join(' ')}`,
      { mentions: [m.sender, ...jids] }
    )
  }

  if (cmd === 'setreglas') {
    if (!(m.isAdmin || m.isOwner)) return m.reply(global.messages.admin)
    if (!text.trim()) return m.reply(`_Escribe las reglas del grupo, ej: *${usedPrefix}setreglas 1. Respeto\n2. No spam*_`)
    chat.rules = text.trim()
    return m.reply('✅ _Reglas del grupo actualizadas. Usa *' + usedPrefix + 'reglas* para verlas._')
  }

  if (cmd === 'reglas') {
    if (!chat.rules) {
      return m.reply(`_Este grupo aún no tiene reglas configuradas._\n_Un admin puede ponerlas con *${usedPrefix}setreglas <texto>*._`)
    }
    return m.reply(caja(' 📜 *「 REGLAS DEL GRUPO 」* 📜', chat.rules.split('\n').map(l => ` ${l}`)))
  }

  if (cmd === 'verconfig' || cmd === 'configgrupo') {
    const lineas = chatFeatures.map(f => ` _${f}_ → ${chat[f] ? '✅' : '❌'}`)
    return m.reply(caja(' ⚙️ *「 CONFIGURACIÓN DEL GRUPO 」* ⚙️', lineas))
  }
}

handler.command = [
  'infogrupo', 'groupinfo', 'gpinfo',
  'admins', 'listadmins', 'staff',
  'llamaradmins', 'reportaradmin',
  'reglas', 'setreglas',
  'verconfig', 'configgrupo'
]
handler.group = true

export default handler
