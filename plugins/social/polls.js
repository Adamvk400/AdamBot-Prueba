import { tag } from '../../lib/simple.js'
import { caja } from '../../lib/helpers/caja.js'

const encuestas = new Map()

function formatoResultados(enc) {
  const total = Object.keys(enc.votes).length
  const conteos = enc.options.map((_, i) => Object.values(enc.votes).filter(v => v === i).length)
  const lineas = [
    ` _Pregunta:_ *${enc.question}*`,
    ` _Total de votos:_ *${total}*`,
    ''
  ]
  enc.options.forEach((op, i) => {
    const c = conteos[i]
    const pct = total ? Math.round((c / total) * 100) : 0
    const barra = '█'.repeat(Math.round(pct / 10)) + '░'.repeat(10 - Math.round(pct / 10))
    lineas.push(` *${i + 1}.* *${op}*\n    ${barra} ${pct}% · ${c} ${c === 1 ? 'voto' : 'votos'}`)
  })
  return caja(' 📊 *「 ENCUESTA 」* 📊', lineas)
}

let handler = async (m, { conn, text, args, command, usedPrefix }) => {
  const cmd = command.toLowerCase()

  // Encuesta nativa de WhatsApp
  if (cmd === 'encuesta' || cmd === 'poll') {
    const partes = text.split('|').map(s => s.trim()).filter(Boolean)
    if (partes.length < 3) {
      return m.reply(`_Uso: *${usedPrefix + command} Pregunta | Opción 1 | Opción 2 | ...*_\n_También puedes usar *${usedPrefix}votacion* para votación por comandos._`)
    }
    const [name, ...values] = partes
    try {
      await conn.sendMessage(m.chat, {
        poll: { name, values: values.slice(0, 12), selectableCount: 1 }
      }, { quoted: m })
      return
    } catch {
      // Fallback automático a votación gestionada por el bot si falla poll nativo
    }
  }

  // Votación gestionada por el bot
  if (cmd === 'votacion' || cmd === 'encuesta' || cmd === 'poll') {
    const partes = text.split('|').map(s => s.trim()).filter(Boolean)
    if (partes.length < 3) {
      return m.reply(`_Uso: *${usedPrefix + command} Pregunta | Opción 1 | Opción 2 | ...*_`)
    }
    const [question, ...options] = partes.slice(0, 11)
    const enc = {
      question,
      options,
      votes: {},
      creator: m.sender,
      createdAt: Date.now()
    }
    encuestas.set(m.chat, enc)
    return m.reply(
      `${formatoResultados(enc)}\n\n_Vota con *${usedPrefix}votar <número>* • Cierra con *${usedPrefix}cerrarencuesta*_`
    )
  }

  if (cmd === 'votar') {
    const enc = encuestas.get(m.chat)
    if (!enc) return m.reply(`_No hay ninguna votación activa en este chat. Crea una con *${usedPrefix}votacion*._`)
    const num = Number(args[0])
    if (!Number.isInteger(num) || num < 1 || num > enc.options.length) {
      return m.reply(`_Elige un número del *1* al *${enc.options.length}*._`)
    }
    enc.votes[m.sender] = num - 1
    return m.reply(`✅ _${tag(m.sender)} votó por la opción *${num}. ${enc.options[num - 1]}*._`, { mentions: [m.sender] })
  }

  if (cmd === 'resultados') {
    const enc = encuestas.get(m.chat)
    if (!enc) return m.reply('_No hay ninguna votación activa en este chat._')
    return m.reply(formatoResultados(enc))
  }

  if (cmd === 'cerrarencuesta') {
    const enc = encuestas.get(m.chat)
    if (!enc) return m.reply('_No hay ninguna votación activa para cerrar._')
    if (enc.creator !== m.sender && !m.isAdmin && !m.isOwner) {
      return m.reply('_Solo el creador de la votación o un administrador puede cerrarla._')
    }
    encuestas.delete(m.chat)
    return m.reply(`🔒 _*Votación cerrada!* Resultados finales:_\n\n${formatoResultados(enc)}`)
  }
}

handler.command = ['encuesta', 'poll', 'votacion', 'votar', 'resultados', 'cerrarencuesta']
handler.group = true

export default handler
