import { tag, isBotJid } from '../../lib/simple.js'
import { caja } from '../../lib/helpers/caja.js'

let handler = async (m, { conn, command, chat, participants }) => {
  const cmd = command.toLowerCase()
  const act = chat.activity || { totalMessages: 0, totalMedia: 0, totalCommands: 0, users: {}, hours: {} }
  const usersMap = act.users || {}

  if (cmd === 'actividad' || cmd === 'statsgrupo') {
    const horas = Object.entries(act.hours || {}).sort((a, b) => b[1] - a[1])
    const horaPico = horas[0] ? `${horas[0][0]}:00 (${horas[0][1]} msgs)` : 'Sin datos'
    const activosCount = Object.keys(usersMap).length

    const top = Object.entries(usersMap)
      .sort((a, b) => b[1].messages - a[1].messages)
      .slice(0, 5)

    const lineas = [
      ` _Mensajes registrados:_ *${act.totalMessages || 0}* 💬`,
      ` _Multimedia enviada:_ *${act.totalMedia || 0}* 🖼️`,
      ` _Comandos usados:_ *${act.totalCommands || 0}* ⚙️`,
      ` _Miembros activos:_ *${activosCount}* 👥`,
      ` _Hora más activa:_ *${horaPico}* ⏰`
    ]
    if (top.length) {
      lineas.push('', ' 🏆 *Top 5 más activos:*')
      top.forEach(([jid, st], i) => lineas.push(` ${i + 1}. ${tag(jid)} — *${st.messages}* msgs`))
    }
    return m.reply(caja(' 📊 *「 ACTIVIDAD DEL GRUPO 」* 📊', lineas), {
      mentions: top.map(([j]) => j)
    })
  }

  if (cmd === 'topactivos') {
    const top = Object.entries(usersMap)
      .filter(([jid]) => !isBotJid(conn, jid))
      .sort((a, b) => b[1].messages - a[1].messages)
      .slice(0, 15)
    if (!top.length) return m.reply('_Aún no hay suficientes datos de actividad en este grupo._')
    const medallas = ['🥇', '🥈', '🥉']
    const lineas = top.map(([jid, st], i) =>
      ` ${medallas[i] || `${i + 1}.`} ${tag(jid)} — *${st.messages}* msgs (${st.media || 0} media)`
    )
    return m.reply(caja(' 🔥 *「 USUARIOS MÁS ACTIVOS 」* 🔥', lineas), {
      mentions: top.map(([j]) => j)
    })
  }

  if (cmd === 'inactivos') {
    const miembros = participants
      .map(p => m.pn(p.phoneNumber || p.jid || p.id))
      .filter(j => j && !isBotJid(conn, j))
    const inactivos = miembros.filter(j => !usersMap[j] || (usersMap[j].messages || 0) === 0)
    if (!inactivos.length) return m.reply('🎉 _¡Todos los miembros han enviado mensajes recientemente!_')
    const muestra = inactivos.slice(0, 25)
    return m.reply(
      caja(` 👻 *「 MIEMBROS INACTIVOS (${inactivos.length}) 」* 👻`, muestra.map((j, i) => ` ${i + 1}. ${tag(j)}`)),
      { mentions: muestra }
    )
  }
}

handler.command = ['actividad', 'statsgrupo', 'topactivos', 'inactivos']
handler.group = true

export default handler
