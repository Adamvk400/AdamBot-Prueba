import fs from 'fs'
import os from 'os'
import path from 'path'
import crypto from 'crypto'
import { execFile } from 'child_process'
import { promisify } from 'util'
import { getJson } from './http.js'
import { precios, mensajeCobro, mensajeSinDiamantes } from '../economy.js'
import { enviarMediaConBotones, normalizarMp4 } from './media.js'

const runExec = promisify(execFile)
const UA = 'AdamBot/3.0 (WhatsApp Bot)'
const browserUA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36'

const ffmpegDir = path.join(
  process.env.LOCALAPPDATA ?? '',
  'Microsoft', 'WinGet', 'Packages',
  'Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe',
  'ffmpeg-9.1-full_build', 'bin'
)
function ytdlpBin() {
  if (process.env.YTDLP_PATH) return process.env.YTDLP_PATH
  const winget = path.join(
    process.env.LOCALAPPDATA ?? '',
    'Microsoft', 'WinGet', 'Packages',
    'yt-dlp.yt-dlp_Microsoft.Winget.Source_8wekyb3d8bbwe',
    'yt-dlp.exe'
  )
  return fs.existsSync(winget) ? winget : 'yt-dlp'
}

export const gelbooruConfigurado = () => Boolean(global.gelbooru?.user_id && global.gelbooru?.api_key)

export const NSFW_EXTRA_CATEGORIES = {
  // Real & GIFs +18
  porngif: { tipo: 'real', desc: 'GIFs animados para adultos', api: 'nekobot', param: 'pgif' },
  pgif: { tipo: 'real', desc: 'GIFs +18 aleatorios', api: 'nekobot', param: 'pgif' },
  nsfw4k: { tipo: 'real', desc: 'Contenido adulto en alta calidad', api: 'nekobot', param: '4k' },
  gonewild: { tipo: 'real', desc: 'Fotos amateur +18', api: 'nekobot', param: 'gonewild' },
  thigh: { tipo: 'real', desc: 'Muslos y piernas +18', api: 'nekobot', param: 'thigh' },
  muslos: { tipo: 'real', desc: 'Muslos y piernas +18', api: 'nekobot', param: 'thigh' },
  analreal: { tipo: 'real', desc: 'Contenido anal real +18', api: 'nekobot', param: 'anal' },
  bdsmreal: { tipo: 'real', desc: 'BDSM / bondage adulto', api: 'redgifs', param: 'bdsm' },
  furryreal: { tipo: 'real', desc: 'Furry adulto explícito', api: 'rule34', param: 'furry rating:explicit' },
  cosplay18: { tipo: 'real', desc: 'Cosplay sensual +18', api: 'redgifs', param: 'cosplay' },
  lingerie: { tipo: 'real', desc: 'Lencería +18', api: 'yandere', param: 'lingerie rating:questionable' },
  bikini18: { tipo: 'real', desc: 'Bikini sensual +18', api: 'konachan', param: 'bikini rating:questionable' },
  milfreal: { tipo: 'real', desc: 'MILF real +18', api: 'redgifs', param: 'milf' },
  latina18: { tipo: 'real', desc: 'Latina real +18', api: 'redgifs', param: 'latina' },
  teen18: { tipo: 'real', desc: 'Amateur +18', api: 'redgifs', param: 'amateur' },
  lesbianreal: { tipo: 'real', desc: 'Lésbico real +18', api: 'redgifs', param: 'lesbian' },

  // Hentai & Anime +18
  hentai: { tipo: 'hentai', desc: 'Hentai variado explícito', api: 'nekobot', param: 'hentai' },
  boobsh: { tipo: 'hentai', desc: 'Pechos hentai', api: 'nekobot', param: 'hboobs' },
  hboobs: { tipo: 'hentai', desc: 'Pechos hentai', api: 'nekobot', param: 'hboobs' },
  pussyh: { tipo: 'hentai', desc: 'Pussy hentai', api: 'yandere', param: 'pussy rating:explicit' },
  hpussy: { tipo: 'hentai', desc: 'Pussy hentai', api: 'yandere', param: 'pussy rating:explicit' },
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
  ahegao: { tipo: 'hentai', desc: 'Expresiones ahegao +18', api: 'rule34', param: 'ahegao rating:explicit' },
  femboy: { tipo: 'hentai', desc: 'Femboy / trap +18', api: 'rule34', param: 'femboy rating:explicit' },
  yaoi: { tipo: 'hentai', desc: 'Yaoi +18', api: 'rule34', param: 'yaoi rating:explicit' },
  milf18: { tipo: 'hentai', desc: 'MILF hentai +18', api: 'rule34', param: 'milf rating:explicit' },
  maids18: { tipo: 'hentai', desc: 'Maids hentai +18', api: 'yandere', param: 'maid rating:explicit' },
  uniform18: { tipo: 'hentai', desc: 'Uniformes hentai +18', api: 'konachan', param: 'uniform rating:explicit' },
  lewdanime: { tipo: 'hentai', desc: 'Anime ecchi/lewd', api: 'nekoslife', param: 'lewd' },
  succubus: { tipo: 'hentai', desc: 'Súcubos hentai +18', api: 'rule34', param: 'succubus rating:explicit' },
  bunny18: { tipo: 'hentai', desc: 'Conejitas hentai +18', api: 'rule34', param: 'bunny_girl rating:explicit' },
  elf18: { tipo: 'hentai', desc: 'Elfas hentai +18', api: 'rule34', param: 'elf rating:explicit' },
  futanari: { tipo: 'hentai', desc: 'Futanari hentai +18', api: 'rule34', param: 'futanari rating:explicit' }
}

const isMediaUrl = url => typeof url === 'string' && /^https?:\/\/.+\.(jpg|jpeg|png|gif|webp|mp4|webm)(\?.*)?$/i.test(url)

async function safeGetJson(url, opts = {}) {
  const res = await fetch(url, {
    ...opts,
    headers: { 'User-Agent': UA, ...opts.headers },
    signal: AbortSignal.timeout(opts.timeout || 12_000)
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const txt = (await res.text()).trim()
  if (!txt) return null
  try {
    return JSON.parse(txt)
  } catch {
    return null
  }
}

async function fetchNekobot(type) {
  const j = await safeGetJson(`https://nekobot.xyz/api/image?type=${encodeURIComponent(type)}`, { timeout: 10_000 })
  return j?.success && j?.message ? j.message : null
}

async function fetchNekosLife(ep) {
  const j = await safeGetJson(`https://nekos.life/api/v2/img/${encodeURIComponent(ep)}`, { timeout: 10_000 })
  return j?.url || null
}

async function fetchXmlBooru(baseUrl, headers) {
  const res = await fetch(baseUrl, { headers, signal: AbortSignal.timeout(12_000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const xml = await res.text()
  const urls = []
  for (const m of xml.matchAll(/<post\b[^>]*>/g)) {
    const tag = m[0]
    const file = tag.match(/file_url=["']([^"']+)["']/)?.[1]
    const sample = tag.match(/sample_url=["']([^"']+)["']/)?.[1]
    const u = file && /\.(mp4|webm|gif)$/i.test(file) ? file : (sample || file)
    if (u && isMediaUrl(u)) urls.push(u.replaceAll('&amp;', '&'))
  }
  return urls
}

export async function fetchBooru(source, tags = 'rating:explicit', limit = 25) {
  const cleanTags = String(tags || 'rating:explicit').trim().replace(/\s+/g, '+')
  const encodedTags = encodeURIComponent(cleanTags).replace(/%2B/g, '+')
  const headers = { 'User-Agent': UA }
  const timeout = 12_000

  try {
    if (source === 'rule34' || source === 'r34') {
      const userId = global.rule34?.user_id
      const apiKey = global.rule34?.api_key
      if (!userId || !apiKey) return []
      const url = `https://api.rule34.xxx/index.php?page=dapi&s=post&q=index&json=1&limit=${limit}&tags=${encodedTags}&user_id=${userId}&api_key=${apiKey}`
      const posts = await safeGetJson(url, { headers, timeout })
      return (Array.isArray(posts) ? posts : [])
        .map(p => {
          const f = p.file_url || ''
          return /\.(mp4|webm|gif)$/i.test(f) ? f : (p.sample_url || f)
        })
        .filter(isMediaUrl)
    }

    if (source === 'yandere') {
      const posts = await safeGetJson(`https://yande.re/post.json?limit=${limit}&tags=${encodedTags}`, { headers, timeout })
      return (Array.isArray(posts) ? posts : []).map(p => p.sample_url || p.file_url).filter(isMediaUrl)
    }

    if (source === 'konachan') {
      const posts = await safeGetJson(`https://konachan.com/post.json?limit=${limit}&tags=${encodedTags}`, { headers, timeout })
      return (Array.isArray(posts) ? posts : []).map(p => p.sample_url || p.file_url).filter(isMediaUrl)
    }

    if (source === 'xbooru') {
      return await fetchXmlBooru(`https://xbooru.com/index.php?page=dapi&s=post&q=index&limit=${limit}&tags=${encodedTags}`, headers)
    }

    if (source === 'gelbooru') {
      if (!gelbooruConfigurado()) return []
      const auth = `&user_id=${global.gelbooru.user_id}&api_key=${global.gelbooru.api_key}`
      const posts = await safeGetJson(`https://gelbooru.com/index.php?page=dapi&s=post&q=index&json=1&limit=${limit}&tags=${encodedTags}${auth}`, { headers, timeout })
      const lista = posts?.post || posts || []
      return (Array.isArray(lista) ? lista : []).map(p => {
        const f = p.file_url || ''
        return /\.(mp4|webm|gif)$/i.test(f) ? f : (p.sample_url || f)
      }).filter(isMediaUrl)
    }

    if (source === 'danbooru') {
      const posts = await safeGetJson(`https://danbooru.donmai.us/posts.json?limit=${limit}&tags=${encodedTags}`, { headers, timeout })
      return (Array.isArray(posts) ? posts : []).map(p => p.large_file_url || p.file_url).filter(isMediaUrl)
    }
  } catch (e) {
    console.error(`[fetchBooru] Error en ${source}:`, e?.message || e)
  }

  return []
}

// --- REDGIFS (Contenido Real: Fotos, GIFs y Videos MP4) ---
let redgifsTokenCache = { token: null, exp: 0 }

async function getRedgifsToken() {
  if (redgifsTokenCache.token && Date.now() < redgifsTokenCache.exp) return redgifsTokenCache.token
  const res = await getJson('https://api.redgifs.com/v2/auth/temporary', {
    headers: { 'User-Agent': browserUA },
    timeout: 10_000
  })
  if (!res?.token) throw new Error('Sin token de RedGIFs')
  redgifsTokenCache = { token: res.token, exp: Date.now() + 15 * 60_000 }
  return res.token
}

export async function fetchRedgifs(query, { type = 'all', count = 20 } = {}) {
  try {
    const token = await getRedgifsToken()
    const typeParam = type === 'video' ? '&type=g' : type === 'image' ? '&type=i' : ''
    const url = `https://api.redgifs.com/v2/gifs/search?search_text=${encodeURIComponent(query)}&count=${count}&order=trending${typeParam}`
    const data = await getJson(url, {
      headers: { Authorization: `Bearer ${token}`, 'User-Agent': browserUA },
      timeout: 12_000
    })
    const gifs = Array.isArray(data?.gifs) ? data.gifs : []
    return gifs
      .map(g => g?.urls?.sd || g?.urls?.hd || g?.urls?.poster)
      .filter(u => typeof u === 'string' && /^https?:\/\//.test(u))
  } catch (e) {
    console.error('[fetchRedgifs]', e?.message || e)
    return []
  }
}

// --- EPORNER & PORNHUB (Búsqueda y descarga real de videos MP4 vía yt-dlp) ---
export async function fetchEporner(query, limit = 10) {
  try {
    const url = `https://www.eporner.com/api/v2/video/search/?query=${encodeURIComponent(query)}&per_page=${limit}&thumbsize=big&order=top-weekly&format=json`
    const data = await getJson(url, { headers: { 'User-Agent': browserUA }, timeout: 12_000 })
    return Array.isArray(data?.videos) ? data.videos : []
  } catch (e) {
    console.error('[fetchEporner]', e?.message || e)
    return []
  }
}

export async function buscarPornhub(query, limit = 8) {
  try {
    const searchUrl = `https://www.pornhub.com/video/search?search=${encodeURIComponent(query)}`
    const { stdout } = await runExec(ytdlpBin(), [
      '-J', '--flat-playlist', '--no-warnings', '--playlist-items', `1:${limit}`, searchUrl
    ], { timeout: 25_000, maxBuffer: 20 * 1024 * 1024, windowsHide: true })
    const data = JSON.parse(stdout)
    return (data?.entries || []).filter(e => e?.url || e?.webpage_url).map(e => ({
      title: e.title || 'Video Pornhub',
      url: e.webpage_url || e.url,
      duration: e.duration || null,
      thumbnail: e.thumbnail || e.thumbnails?.at(-1)?.url || null
    }))
  } catch (e) {
    console.error('[buscarPornhub]', e?.message || e)
    return []
  }
}

export async function descargarVideoAdulto(pageUrl, { maxMb = 55 } = {}) {
  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'nsfwvid-'))
  const outTpl = path.join(dir, 'video.%(ext)s')
  try {
    const args = [
      ...(fs.existsSync(ffmpegDir) ? ['--ffmpeg-location', ffmpegDir] : []),
      '--no-playlist',
      '--no-warnings',
      '--max-filesize', `${maxMb}M`,
      '-f', 'bv*[vcodec^=avc1][height<=480]+ba[ext=m4a]/b[vcodec^=h264][height<=480]/b[ext=mp4][height<=480]/b[height<=480]/b',
      '--merge-output-format', 'mp4',
      '-o', outTpl,
      pageUrl
    ]
    await runExec(ytdlpBin(), args, { timeout: 90_000, maxBuffer: 10 * 1024 * 1024, windowsHide: true })
    const files = fs.readdirSync(dir).filter(f => /\.(mp4|mkv|webm|mov)$/i.test(f))
    if (!files.length) throw new Error('Archivo no descargado o supera el límite de tamaño')
    const filePath = path.join(dir, files[0])
    const raw = await fs.promises.readFile(filePath)
    if (raw.length > maxMb * 1024 * 1024) throw new Error(`Video supera ${maxMb} MB`)
    return await normalizarMp4(raw)
  } finally {
    fs.promises.rm(dir, { recursive: true, force: true }).catch(() => {})
  }
}

// --- PIXIV (Ilustraciones con Referer seguro) ---
export async function fetchPixiv(query, { r18 = false } = {}) {
  const results = []
  try {
    const mode = r18 ? 'r18' : 'safe'
    const searchUrl = `https://www.pixiv.net/ajax/search/artworks/${encodeURIComponent(query)}?word=${encodeURIComponent(query)}&order=popular_d&mode=${mode}&p=1&s_mode=s_tag`
    const data = await safeGetJson(searchUrl, {
      headers: { 'User-Agent': browserUA, Referer: 'https://www.pixiv.net/' },
      timeout: 10_000
    })
    const items = (data?.body?.illustManga?.data || []).filter(x => x?.id && (r18 || x.xRestrict === 0))
    const sample = items.slice(0, 12)
    if (sample.length) {
      const picked = sample[Math.floor(Math.random() * sample.length)]
      const illust = await safeGetJson(`https://www.pixiv.net/ajax/illust/${picked.id}`, {
        headers: { 'User-Agent': browserUA, Referer: 'https://www.pixiv.net/' },
        timeout: 10_000
      })
      const url = illust?.body?.urls?.regular || illust?.body?.urls?.small || picked.url
      if (url) {
        results.push({
          id: picked.id,
          title: picked.title || 'Pixiv',
          author: picked.userName || 'Artista',
          url,
          headers: { Referer: 'https://www.pixiv.net/' }
        })
      }
    }
  } catch {}

  if (!results.length && global.lolhuman?.key) {
    try {
      const j = await safeGetJson(`https://api.lolhuman.xyz/api/pixiv?apikey=${global.lolhuman.key}&query=${encodeURIComponent(query)}`, { timeout: 10_000 })
      const arr = Array.isArray(j?.result) ? j.result : []
      if (arr.length) {
        const picked = arr[Math.floor(Math.random() * arr.length)]
        if (picked?.image) {
          results.push({
            id: picked.id,
            title: picked.title || 'Pixiv',
            author: 'Pixiv',
            url: picked.image,
            headers: { Referer: 'https://www.pixiv.net/' }
          })
        }
      }
    } catch {}
  }

  return results
}

export async function obtenerListaNsfw(catKey) {
  const def = NSFW_EXTRA_CATEGORIES[catKey]
  if (!def) return []
  try {
    if (def.api === 'nekobot') {
      const u = await fetchNekobot(def.param)
      return u ? [u] : []
    }
    if (def.api === 'nekoslife') {
      const u = await fetchNekosLife(def.param)
      return u ? [u] : []
    }
    if (def.api === 'redgifs') {
      return await fetchRedgifs(def.param, { count: 20 })
    }
    return await fetchBooru(def.api, def.param, 25)
  } catch {
    return []
  }
}

export async function obtenerMediaNsfw(catKey) {
  const lista = await obtenerListaNsfw(catKey)
  if (!lista.length) return null
  return lista[Math.floor(Math.random() * lista.length)]
}

export async function enviarMediaNsfwApi(conn, m, catKey, user, usedPrefix = '.', command = '') {
  const precio = precios.nsfw
  if (user.diamonds < precio) {
    await m.reply(mensajeSinDiamantes(precio, user, usedPrefix))
    return false
  }

  await m.espera('🔞')
  const candidatos = []
  const lista = await obtenerListaNsfw(catKey)
  if (lista.length > 1) {
    candidatos.push(...lista.sort(() => Math.random() - 0.5).slice(0, 4))
  } else {
    for (let i = 0; i < 3; i++) {
      const u = await obtenerMediaNsfw(catKey)
      if (u) candidatos.push(u)
    }
  }

  for (const url of candidatos) {
    const caption = `🔞 *Categoría:* ${catKey}\n${mensajeCobro(precio, user.diamonds - precio)}`
    const botones = command ? [['🔁 𝘚𝘐𝘎𝘜𝘐𝘌𝘕𝘛𝘌 🔁', usedPrefix + command]] : []
    try {
      await enviarMediaConBotones(conn, m.chat, url, caption, botones, m)
      user.diamonds -= precio
      return true
    } catch {}
  }

  await m.reply('_No se pudo obtener contenido válido para esa categoría en este momento. No se te cobró nada._')
  return false
}
