import { getJson } from './http.js'
import { precios, mensajeCobro, mensajeSinDiamantes } from '../economy.js'
import { imagenConBotones } from './media.js'

const UA = 'AdamBot/3.0 (WhatsApp Bot)'

export const NSFW_EXTRA_CATEGORIES = {
  // Real & GIFs +18
  porngif: { tipo: 'real', desc: 'GIFs animados para adultos', api: 'nekobot', param: 'pgif' },
  pgif: { tipo: 'real', desc: 'GIFs +18 aleatorios', api: 'nekobot', param: 'pgif' },
  nsfw4k: { tipo: 'real', desc: 'Contenido adulto en alta calidad', api: 'nekobot', param: '4k' },
  gonewild: { tipo: 'real', desc: 'Fotos amateur +18', api: 'nekobot', param: 'gonewild' },
  thigh: { tipo: 'real', desc: 'Muslos y piernas +18', api: 'nekobot', param: 'thigh' },
  muslos: { tipo: 'real', desc: 'Muslos y piernas +18', api: 'nekobot', param: 'thigh' },
  analreal: { tipo: 'real', desc: 'Contenido anal real +18', api: 'nekobot', param: 'anal' },
  bdsmreal: { tipo: 'real', desc: 'BDSM / bondage adulto', api: 'danbooru', param: 'bondage+rating:explicit' },
  furryreal: { tipo: 'real', desc: 'Furry adulto explícito', api: 'e621', param: 'rating:explicit' },
  cosplay18: { tipo: 'real', desc: 'Cosplay sensual +18', api: 'danbooru', param: 'cosplay+rating:questionable' },
  lingerie: { tipo: 'real', desc: 'Lencería +18', api: 'yandere', param: 'lingerie+rating:questionable' },
  bikini18: { tipo: 'real', desc: 'Bikini sensual +18', api: 'konachan', param: 'bikini+rating:questionable' },

  // Hentai & Anime +18
  hentai: { tipo: 'hentai', desc: 'Hentai variado explícito', api: 'nekobot', param: 'hentai' },
  boobsh: { tipo: 'hentai', desc: 'Pechos hentai', api: 'nekobot', param: 'hboobs' },
  hboobs: { tipo: 'hentai', desc: 'Pechos hentai', api: 'nekobot', param: 'hboobs' },
  pussyh: { tipo: 'hentai', desc: 'Pussy hentai', api: 'yandere', param: 'pussy+rating:explicit' },
  hpussy: { tipo: 'hentai', desc: 'Pussy hentai', api: 'yandere', param: 'pussy+rating:explicit' },
  hneko: { tipo: 'hentai', desc: 'Chicas gato hentai', api: 'nekobot', param: 'hneko' },
  lewdneko: { tipo: 'hentai', desc: 'Neko lasciva +18', api: 'nekobot', param: 'lewdneko' },
  hkitsune: { tipo: 'hentai', desc: 'Chicas zorro hentai', api: 'nekobot', param: 'hkitsune' },
  hthigh: { tipo: 'hentai', desc: 'Muslos anime +18', api: 'nekobot', param: 'hthigh' },
  hmidriff: { tipo: 'hentai', desc: 'Cintura / abdomen anime +18', api: 'nekobot', param: 'hmidriff' },
  hanal: { tipo: 'hentai', desc: 'Hentai anal', api: 'nekobot', param: 'hanal' },
  paizuri: { tipo: 'hentai', desc: 'Paizuri hentai', api: 'nekobot', param: 'paizuri' },
  tentacle: { tipo: 'hentai', desc: 'Tentáculos hentai', api: 'nekobot', param: 'tentacle' },
  kemonomimi18: { tipo: 'hentai', desc: 'Orejas de animal +18', api: 'nekobot', param: 'kemonomimi' },
  holo18: { tipo: 'hentai', desc: 'Holo +18', api: 'nekobot', param: 'holo' },
  ahegao: { tipo: 'hentai', desc: 'Expresiones ahegao +18', api: 'danbooru', param: 'ahegao+rating:explicit' },
  femboy: { tipo: 'hentai', desc: 'Femboy / trap +18', api: 'danbooru', param: 'otoko_no_ko+rating:explicit' },
  yaoi: { tipo: 'hentai', desc: 'Yaoi +18', api: 'danbooru', param: 'yaoi+rating:explicit' },
  milf18: { tipo: 'hentai', desc: 'MILF hentai +18', api: 'danbooru', param: 'milf+rating:explicit' },
  maids18: { tipo: 'hentai', desc: 'Maids hentai +18', api: 'yandere', param: 'maid+rating:explicit' },
  uniform18: { tipo: 'hentai', desc: 'Uniformes hentai +18', api: 'konachan', param: 'uniform+rating:explicit' },
  lewdanime: { tipo: 'hentai', desc: 'Anime ecchi/lewd', api: 'nekoslife', param: 'lewd' }
}

const isMediaUrl = url => typeof url === 'string' && /^https?:\/\/.+\.(jpg|jpeg|png|gif|webp|mp4|webm)(\?.*)?$/i.test(url)

async function fetchNekobot(type) {
  const j = await getJson(`https://nekobot.xyz/api/image?type=${encodeURIComponent(type)}`, { timeout: 10_000 })
  return j?.success && j?.message ? j.message : null
}

async function fetchNekosLife(ep) {
  const j = await getJson(`https://nekos.life/api/v2/img/${encodeURIComponent(ep)}`, { timeout: 10_000 })
  return j?.url || null
}

export async function fetchBooru(source, tags = 'rating:explicit', limit = 25) {
  const cleanTags = String(tags || 'rating:explicit').trim().replace(/\s+/g, '+')
  if (source === 'yandere') {
    const posts = await getJson(`https://yande.re/post.json?limit=${limit}&tags=${encodeURIComponent(cleanTags).replace(/%2B/g, '+')}`, {
      headers: { 'User-Agent': UA }, timeout: 12_000
    })
    return (Array.isArray(posts) ? posts : []).map(p => p.sample_url || p.file_url).filter(isMediaUrl)
  }
  if (source === 'konachan') {
    const posts = await getJson(`https://konachan.com/post.json?limit=${limit}&tags=${encodeURIComponent(cleanTags).replace(/%2B/g, '+')}`, {
      headers: { 'User-Agent': UA }, timeout: 12_000
    })
    return (Array.isArray(posts) ? posts : []).map(p => p.sample_url || p.file_url).filter(isMediaUrl)
  }
  if (source === 'danbooru') {
    const posts = await getJson(`https://danbooru.donmai.us/posts.json?limit=${limit}&tags=${encodeURIComponent(cleanTags).replace(/%2B/g, '+')}`, {
      headers: { 'User-Agent': UA }, timeout: 12_000
    })
    return (Array.isArray(posts) ? posts : []).map(p => p.large_file_url || p.file_url).filter(isMediaUrl)
  }
  if (source === 'e621') {
    const res = await getJson(`https://e621.net/posts.json?limit=${limit}&tags=${encodeURIComponent(cleanTags).replace(/%2B/g, '+')}`, {
      headers: { 'User-Agent': UA }, timeout: 12_000
    })
    const posts = res?.posts || []
    return posts.map(p => p.sample?.url || p.file?.url).filter(isMediaUrl)
  }
  return []
}

export async function obtenerMediaNsfw(catKey) {
  const def = NSFW_EXTRA_CATEGORIES[catKey]
  if (!def) return null
  try {
    if (def.api === 'nekobot') return await fetchNekobot(def.param)
    if (def.api === 'nekoslife') return await fetchNekosLife(def.param)
    const lista = await fetchBooru(def.api, def.param, 25)
    if (!lista.length) return null
    return lista[Math.floor(Math.random() * lista.length)]
  } catch {
    return null
  }
}

const esVideo = url => /\.(mp4|webm|gif)(\?|$)/i.test(url)

export async function enviarMediaNsfwApi(conn, m, catKey, user, usedPrefix = '.', command = '') {
  const precio = precios.nsfw
  if (user.diamonds < precio) {
    await m.reply(mensajeSinDiamantes(precio, user, usedPrefix))
    return false
  }

  await m.espera('🔞')
  for (let i = 0; i < 3; i++) {
    const url = await obtenerMediaNsfw(catKey)
    if (!url) continue
    const caption = `🔞 *Categoría:* ${catKey}\n${mensajeCobro(precio, user.diamonds - precio)}`
    try {
      if (esVideo(url) || !command) {
        await conn.sendMessage(m.chat, {
          ...(esVideo(url) ? { video: { url }, gifPlayback: true } : { image: { url } }),
          caption
        }, { quoted: m })
      } else {
        await imagenConBotones(conn, m.chat, { url }, caption, [['🔁 𝘚𝘐𝘎𝘜𝘐𝘌𝘕𝘛𝘌 🔁', usedPrefix + command]], m)
      }
      user.diamonds -= precio
      return true
    } catch {}
  }
  await m.reply('_No se pudo obtener contenido para esa categoría en este momento. No se te cobró nada._')
  return false
}
