import { responder, iaConfigurada, avisoSinIA, mensajeErrorIA, ocupadosIA } from '../../lib/helpers/ia.js'

const prompts = {
  corregir: txt => `Corrige ortografía, gramática y puntuación del siguiente texto en español y devuelve solo el texto corregido seguido de una lista breve de correcciones:\n\n${txt}`,
  explicar: txt => `Explica de forma clara, sencilla y estructurada en máximo 10 líneas el siguiente tema:\n\n${txt}`,
  codigo: txt => `Genera código limpio, funcional y bien explicado para la siguiente solicitud (usa formato de bloque de código):\n\n${txt}`,
  resumir: txt => `Resume en 4 a 6 puntos claros y concisos el siguiente texto:\n\n${txt}`,
  redactar: txt => `Redacta de forma profesional y bien estructurada lo siguiente:\n\n${txt}`,
  traduciria: txt => `Traduce de forma natural y precisa manteniendo el tono original. Si el usuario indica idioma destino al inicio, úsalo; si no, traduce al español:\n\n${txt}`
}

let handler = async (m, { text, command, usedPrefix }) => {
  if (!iaConfigurada()) return avisoSinIA(m)
  const cmd = command.toLowerCase()
  if (ocupadosIA.has(m.sender)) return m.reply('_Espera a que termine tu consulta anterior de IA._')

  const contenido = (text || m.quoted?.text || '').trim()

  if (cmd === 'analizar') {
    const src = /^image\//.test(m.mimetype || '') ? m : /^image\//.test(m.quoted?.mimetype || '') ? m.quoted : null
    if (!src && !contenido) {
      return m.reply(`_Responde a una imagen o texto con *${usedPrefix}analizar [pregunta]*._ 🔍`)
    }
    ocupadosIA.add(m.sender)
    await m.espera('🔍')
    try {
      const parts = []
      if (src) {
        const buf = await src.download()
        parts.push({ inline_data: { mime_type: src.mimetype.split(';')[0], data: buf.toString('base64') } })
      }
      parts.push({ text: contenido || 'Analiza en detalle el contenido y da tus conclusiones principales.' })
      const resp = await responder([{ role: 'user', parts }], 'Responde de forma objetiva, clara y en español.')
      return m.reply(resp.replace(/\*\*(.+?)\*\*/g, '*$1*'))
    } catch (e) {
      return m.reply(mensajeErrorIA(e))
    } finally {
      ocupadosIA.delete(m.sender)
    }
  }

  if (cmd === 'personajeia') {
    const [personaje, ...resto] = contenido.split('|')
    const msg = resto.join('|').trim()
    if (!personaje?.trim() || !msg) {
      return m.reply(`_Uso: *${usedPrefix}personajeia Goku | Hola, cómo entrenas?*_`)
    }
    ocupadosIA.add(m.sender)
    await m.espera('🎭')
    try {
      const resp = await responder(
        [{ role: 'user', parts: [{ text: msg }] }],
        `Interpreta exactamente al personaje "${personaje.trim()}" manteniendo su forma de hablar en español (máximo 6 líneas).`
      )
      return m.reply(`🎭 *${personaje.trim()}:*\n${resp.replace(/\*\*(.+?)\*\*/g, '*$1*')}`)
    } catch (e) {
      return m.reply(mensajeErrorIA(e))
    } finally {
      ocupadosIA.delete(m.sender)
    }
  }

  if (!contenido) {
    return m.reply(`_Escribe un texto o responde a un mensaje con *${usedPrefix + command} <texto>*._ 🤖`)
  }

  ocupadosIA.add(m.sender)
  await m.espera('🤖')
  try {
    const promptFn = prompts[cmd]
    const resp = await responder(
      [{ role: 'user', parts: [{ text: promptFn(contenido.slice(0, 3500)) }] }],
      'Responde en español usando formato compatible con WhatsApp (*negrita*, _cursiva_).'
    )
    return m.reply(resp.replace(/\*\*(.+?)\*\*/g, '*$1*'))
  } catch (e) {
    return m.reply(mensajeErrorIA(e))
  } finally {
    ocupadosIA.delete(m.sender)
  }
}

handler.command = ['corregir', 'explicar', 'codigo', 'resumir', 'redactar', 'traduciria', 'analizar', 'personajeia']

export default handler
