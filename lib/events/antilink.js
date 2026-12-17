import sharp from 'sharp'
import { tag } from '../simple.js'
import { advertir } from '../helpers/warns.js'
import { lolhuman, hayLolhuman } from '../helpers/http.js'

const umbralPorno = 80

export async function antipornoEvent(sock, m) {
  try {
    if (!m.isGroup || m.isAdmin || m.isOwner || m.fromMe) return false
    if (!['imageMessage', 'stickerMessage'].includes(m.mtype)) return false
    const chat = global.db.data.chats[m.chat]
    if (!chat?.antiporno || !m.isBotAdmin || !hayLolhuman()) return false

    const foto = await sharp(await m.download()).resize(512, 512, { fit: 'inside' }).png().toBuffer()
    const resultado = await lolhuman('nsfwcheck', {}, { archivos: { img: { buffer: foto, mime: 'image/png', nombre: 'foto.png' } } })
    if (!(parseFloat(String(resultado)) >= umbralPorno)) return false

    await sock.sendMessage(m.chat, { delete: m.key })
    await advertir(sock, m, chat, { who: m.pn(m.sender), target: m.key.participant || m.sender, reason: 'contenido +18' })
    return true
  } catch (e) {
    console.error('❌ Error antiporno:', e.message)
    return false
  }
}


const linkRegex = /(?:https?:\/\/|www\.)\S+|(?:^|[\s([{])(?:[\w-]+\.)+[a-z]{2,}(?:\/\S*)?/gi

export default async function antilinkEvent(sock, m) {
  try {
    if (!m.isGroup || m.isAdmin || m.isOwner || m.fromMe) return false

    const chat = global.db.data.chats[m.chat]
    if (!chat?.antilink) return false

    const text = m.text || ''
    const enlaces = [...text.matchAll(linkRegex)].map(x => x[0].trim())

    if (!enlaces.length) return false

    if (!m.isBotAdmin) {
      await sock.sendMessage(m.chat, {
        text: global.messages.botAdmin,
        mentions: [m.sender]
      }, { quoted: m })
      return false
    }

    let codigoGrupo = null

    try {
      codigoGrupo = await sock.groupInviteCode(m.chat)
    } catch {}

    const enlacesProhibidos = enlaces.filter(enlace =>
      !codigoGrupo || !enlace.toLowerCase().includes(codigoGrupo.toLowerCase())
    )

    if (!enlacesProhibidos.length) return false

    try {
      await sock.sendMessage(m.chat, { delete: m.key })
    } catch (e) {
      console.error('[ANTILINK] No se pudo borrar el mensaje:', e)
    }

    await advertir(sock, m, chat, {
      who: m.pn(m.sender),
      target: m.key.participant || m.sender,
      reason: 'enviar enlaces no permitidos'
    })

    return true
  } catch (e) {
    console.error('[ANTILINK]', e)
    return false
  }
}

