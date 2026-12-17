let handler = async (m, { chat, text }) => {
  const estado = text.trim().toLowerCase()

  if (estado === 'on') {
    chat.nsfw = true
    return m.reply('_🔞 El contenido NSFW se ha activado en este grupo._')
  }

  if (estado === 'off') {
    chat.nsfw = false
    return m.reply('_🔒 El contenido NSFW se ha desactivado en este grupo._')
  }

  return m.reply('_Usa `.nsfw on` para activar o `.nsfw off` para desactivar._')
}

handler.command = ['nsfw']
handler.registered = false
handler.group = true
handler.admin = true

export default handler