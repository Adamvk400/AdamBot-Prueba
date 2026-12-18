import { comandosMenu } from './nsfw.js'
import { NSFW_EXTRA_CATEGORIES } from './nsfwApi.js'
import { precios } from '../economy.js'

const bloque = (titulo, lineas) => [
  `╭━━━「 *${titulo}* 」`,
  ...lineas.map(l => `┃ ${l}`),
  `╰━━━━━━━━━━━━━━`
].join('\n')

export function buildNsfwMenuBoxes(p, sub = '') {
  const precio = `💎 ${precios.nsfw}`

  const catsReal = [...new Set([
    ...comandosMenu('nsfw'),
    ...Object.entries(NSFW_EXTRA_CATEGORIES).filter(([, v]) => v.tipo === 'real').map(([k]) => k)
  ])].sort()

  const catsHentai = [...new Set([
    ...comandosMenu('hentai'),
    ...Object.entries(NSFW_EXTRA_CATEGORIES).filter(([, v]) => v.tipo === 'hentai').map(([k]) => k)
  ])].sort()

  const enPares = lista => {
    const out = []
    for (let i = 0; i < lista.length; i += 2) {
      out.push(lista.slice(i, i + 2).map(c => `${p}${c}`).join(' · '))
    }
    return out
  }

  const bloques = {
    busqueda: bloque(`🔎 BÚSQUEDA Y VIDEOS +18 (${precio})`, [
      `*Hentai (Global y Fuentes):*`,
      `${p}r34 *<tag>* _(Todo hentai)_`,
      `${p}r34gif *<tag>* _(GIFs/MP4)_`,
      `${p}yandere *<tag>*`,
      `${p}konachan *<tag>*`,
      `${p}xbooru *<tag>*`,
      `${p}gelbooru *<tag>*`,
      `${p}pixiv18 *<texto>*`,
      `──────────────────`,
      `*Contenido Real y Videos:*`,
      `${p}real18 *<texto>* _(Fotos/GIFs)_`,
      `${p}realvid *<texto>* _(Clips MP4)_`,
      `${p}pornhub *<texto/link>*`,
      `${p}eporner *<texto/link>*`,
      `${p}xxxvid *<link>*`,
      `──────────────────`,
      `*Aleatorio y Galerías:*`,
      `${p}nsfwrandom · ${p}hentairandom`,
      `${p}galeria18 *<cat> [2-5]*`
    ]),
    real: bloque(`🔥 CATEGORÍAS REAL +18 (${precio})`, [
      `_Ej:_ ${p}ass · ${p}porngif`,
      `──────────────────`,
      ...enPares(catsReal)
    ]),
    hentai: bloque(`🌸 CATEGORÍAS HENTAI (${precio})`, [
      `_Ej:_ ${p}hentai · ${p}ahegao`,
      `──────────────────`,
      ...enPares(catsHentai)
    ]),
    interacciones: bloque('💋 INTERACCIONES +18', [
      `_Menciona o responde a un adulto_`,
      `──────────────────`,
      `${p}fuck · ${p}anal · ${p}blowjob`,
      `${p}sixnine · ${p}cum · ${p}yuri`,
      `${p}grabboobs · ${p}suckboobs`,
      `${p}spank · ${p}morder18`,
      `${p}lamer18 · ${p}desnudar18`,
      `${p}atar18 · ${p}dominar18`,
      `${p}seducir18 · ${p}gemir18`,
      `${p}besar18 · ${p}chupar18`,
      `${p}masaje18 · ${p}calentar18`,
      `${p}fantasia18`
    ]),
    juegos: bloque('🎲 JUEGOS Y RETOS +18', [
      `${p}verdad18 [@user]`,
      `${p}reto18 [@user]`,
      `${p}vor18 [@user]`,
      `${p}yonunca18`,
      `${p}queprefieres18`,
      `${p}posicion18`,
      `${p}ruleta18`,
      `${p}dado18 [@user]`,
      `${p}botella18`,
      `${p}nivelcalentura [@user]`,
      `${p}match18 @user`,
      `${p}confesion18 *<texto>*`
    ])
  }

  const key = sub.toLowerCase()
  if (key && bloques[key]) return [bloques[key]]

  const encabezado = bloque('🔞 MENÚ NSFW (+18 ADULTOS)', [
    `⚠️ _Solo mayores de 18 años_`,
    `_y grupos con NSFW activo._`,
    `──────────────────`,
    `*Submenús rápidos:*`,
    `• ${p}menu18 busqueda`,
    `• ${p}menu18 real`,
    `• ${p}menu18 hentai`,
    `• ${p}menu18 interacciones`,
    `• ${p}menu18 juegos`
  ])

  return [encabezado, bloques.busqueda, bloques.interacciones, bloques.juegos, bloques.real, bloques.hentai]
}
