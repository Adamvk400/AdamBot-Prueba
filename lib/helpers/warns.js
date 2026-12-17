import { tag } from '../simple.js'
import { registrarInfraccion } from './modlog.js'

export const maxWarns = 3

export async function advertir(conn, m, chat, { who, target, reason, type = 'warn', by = 'system' }) {
  chat.warns[who] = (chat.warns[who] || 0) + 1
  const count = chat.warns[who]

  registrarInfraccion(chat, { who, reason, type, action: 'warn', by, count })

  await m.reply(
    `- _¡${tag(who)} ha sido advertido!_\n- _*Razón:* ${reason}_\n- _*Advertencias:* ${count}/${maxWarns}_\n\n_Si alcanzas ${maxWarns} advertencias, serás expulsado del grupo._ ⚠️`,
    { mentions: [who] }
  )

  if (count < maxWarns) return
  if (!m.isBotAdmin) return m.reply(global.messages.botAdmin)

  try {
    await conn.groupParticipantsUpdate(m.chat, [target], 'remove')
    registrarInfraccion(chat, { who, reason: `${reason} (${maxWarns}/${maxWarns} advertencias)`, type, action: 'kick', by, count })
    await m.reply(
      `_¡${tag(who)} alcanzó el máximo de *${maxWarns}* advertencias y ha sido expulsado!_`,
      { mentions: [who] }
    )
    delete chat.warns[who]
  } catch (e) {
    console.error(e)
    await m.reply('_Ocurrió un error al intentar expulsar al usuario._')
  }
}
