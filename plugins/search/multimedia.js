import { getJson, getBuffer } from '../../lib/helpers/http.js'
import { caja } from '../../lib/helpers/caja.js'

let handler = async (m, { conn, text, command, usedPrefix }) => {
  const cmd = command.toLowerCase()
  const q = text.trim()

  if (cmd === 'emisora' || cmd === 'emisoras' || cmd === 'radios') {
    if (!q) return m.reply(`_Busca una emisora de radio por nombre o género, ej: *${usedPrefix + command} rock*_ 📻`)
    await m.espera('📻')
    const data = await getJson(`https://de1.api.radio-browser.info/json/stations/search?name=${encodeURIComponent(q)}&limit=6&hidebroken=true&order=votes&reverse=true`)
    if (!Array.isArray(data) || !data.length) return m.reply('_No encontré emisoras para esa búsqueda._ 📻')
    const lineas = data.map((s, i) =>
      ` *${i + 1}. ${s.name.trim()}* (${s.country || 'Global'})\n   🏷️ ${s.tags?.split(',').slice(0, 3).join(', ') || 'Radio'}\n   🔗 ${s.url_resolved || s.url}`
    )
    return m.reply(caja(` 📻 *「 RADIOS: ${q.toUpperCase()} 」* 📻`, lineas))
  }

  if (cmd === 'itunes' || cmd === 'podcast') {
    if (!q) return m.reply(`_Escribe qué buscar, ej: *${usedPrefix + command} Daft Punk*_ 🎧`)
    await m.espera('🎧')
    const media = cmd === 'podcast' ? 'podcast' : 'music'
    const json = await getJson(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=${media}&limit=5`)
    const items = json?.results || []
    if (!items.length) return m.reply('_No se encontraron resultados._ 🎧')

    if (cmd === 'itunes') {
      const top = items[0]
      const cap = caja(' 🎵 *「 ITUNES MÚSICA 」* 🎵', [
        ` _Título:_ *${top.trackName || top.collectionName}*`,
        ` _Artista:_ *${top.artistName}*`,
        ` _Álbum:_ ${top.collectionName || 'N/A'}`,
        ` _Género:_ ${top.primaryGenreName || 'N/A'}`
      ])
      if (top.artworkUrl100) {
        const img = await getBuffer(top.artworkUrl100.replace('100x100bb', '600x600bb')).catch(() => null)
        if (img) await conn.sendMessage(m.chat, { image: img, caption: cap }, { quoted: m })
        else await m.reply(cap)
      } else await m.reply(cap)
      if (top.previewUrl) {
        const audio = await getBuffer(top.previewUrl).catch(() => null)
        if (audio) await conn.sendMessage(m.chat, { audio, mimetype: 'audio/mp4', fileName: 'preview.m4a' }, { quoted: m })
      }
      return
    }

    const lineas = items.map((p, i) => ` *${i + 1}. ${p.collectionName}* — _${p.artistName}_\n   🔗 ${p.collectionViewUrl || ''}`)
    return m.reply(caja(' 🎙️ *「 PODCASTS 」* 🎙️', lineas))
  }

  if (cmd === 'infopeli' || cmd === 'serie' || cmd === 'tvmaze') {
    if (!q) return m.reply(`_Escribe el nombre de una serie o película, ej: *${usedPrefix + command} Breaking Bad*_ 🎬`)
    await m.espera('🎬')
    const res = await getJson(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(q)}`)
    const show = res?.[0]?.show
    if (!show) return m.reply('_No encontré información para ese título._ 🎬')
    const resumen = (show.summary || 'Sin sinopsis.').replace(/<[^>]+>/g, '').slice(0, 500)
    const cap = caja(` 🎬 *「 ${show.name} 」* 🎬`, [
      ` _Estreno:_ ${show.premiered || 'N/A'}`,
      ` _Estado:_ ${show.status || 'N/A'}`,
      ` _Géneros:_ ${show.genres?.join(', ') || 'N/A'}`,
      ` _Nota:_ ⭐ ${show.rating?.average ?? 'N/A'}/10`,
      ` _Sinopsis:_ _${resumen}_`
    ])
    const imgUrl = show.image?.original || show.image?.medium
    if (imgUrl) {
      const img = await getBuffer(imgUrl).catch(() => null)
      if (img) return conn.sendMessage(m.chat, { image: img, caption: cap }, { quoted: m })
    }
    return m.reply(cap)
  }

  if (cmd === 'libro' || cmd === 'libros') {
    if (!q) return m.reply(`_Escribe el título o autor de un libro, ej: *${usedPrefix + command} Don Quijote*_ 📚`)
    await m.espera('📚')
    const json = await getJson(`https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=5`)
    const docs = json?.docs || []
    if (!docs.length) return m.reply('_No encontré libros con ese título._ 📚')
    const lineas = docs.map((d, i) =>
      ` *${i + 1}. ${d.title}* (${d.first_publish_year || '?'})\n   ✍️ ${d.author_name?.slice(0, 2).join(', ') || 'Desconocido'}`
    )
    return m.reply(caja(' 📚 *「 LIBROS 」* 📚', lineas))
  }
}

handler.command = ['emisora', 'emisoras', 'radios', 'itunes', 'podcast', 'infopeli', 'serie', 'tvmaze', 'libro', 'libros']

export default handler
