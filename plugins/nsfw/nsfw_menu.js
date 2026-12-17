import { caja, separador } from '../../lib/helpers/caja.js'
import { comandosMenu } from '../../lib/helpers/nsfw.js'
import { NSFW_EXTRA_CATEGORIES } from '../../lib/helpers/nsfwApi.js'
import { precios } from '../../lib/economy.js'

let handler = async (m, { args, usedPrefix }) => {
  const p = usedPrefix
  const sub = (args[0] || '').toLowerCase()
  const precio = `💎 ${precios.nsfw}`

  const catsReal = [...new Set([
    ...comandosMenu('nsfw'),
    ...Object.entries(NSFW_EXTRA_CATEGORIES).filter(([, v]) => v.tipo === 'real').map(([k]) => k)
  ])].sort()

  const catsHentai = [...new Set([
    ...comandosMenu('hentai'),
    ...Object.entries(NSFW_EXTRA_CATEGORIES).filter(([, v]) => v.tipo === 'hentai').map(([k]) => k)
  ])].sort()

  const bloques = {
    real: caja(` 🔞 *「 REAL & GIFs (+18 SOLO ADULTOS) 」* 🔞 (${precio})`, [
      ` _Fotos y GIFs reales por categoría._`,
      ` _Ej:_ *${p}ass*, *${p}porngif*, *${p}gonewild*, *${p}muslos*`,
      separador,
      ...catsReal.map(c => ` ${p}${c}`)
    ]),
    hentai: caja(` 🌸🔞 *「 HENTAI & ANIME (+18 SOLO ADULTOS) 」* 🔞 (${precio})`, [
      ` _Ilustraciones y anime adulto por categoría._`,
      ` _Ej:_ *${p}hentai*, *${p}hneko*, *${p}ahegao*, *${p}paizuri*`,
      separador,
      ...catsHentai.map(c => ` ${p}${c}`)
    ]),
    busqueda: caja(` 🔎🔞 *「 BÚSQUEDA & GALERÍAS (+18) 」* 🔞 (${precio})`, [
      ` *${p}nsfwrandom* / *${p}hentairandom* — _Contenido +18 aleatorio_`,
      ` *${p}buscarnsfw <tag>* — _Buscar por etiqueta (ej: ${p}buscarnsfw neko)_`,
      ` *${p}danbooru <tag>* / *${p}yandere <tag>* / *${p}konachan <tag>* / *${p}e621 <tag>*`,
      ` *${p}galeria18 <categoría> [2-5]* — _Galería organizada (ej: ${p}galeria18 hentai 3)_`
    ]),
    interacciones: caja(' 🔥🔞 *「 INTERACCIONES +18 (SOLO ADULTOS) 」* 🔞', [
      ` _Menciona o responde a alguien adulto. Ej:_ *${p}fuck @user*`,
      separador,
      ` ${p}fuck *@user* | ${p}anal *@user* | ${p}blowjob *@user* | ${p}sixnine *@user*`,
      ` ${p}cum *@user* | ${p}grabboobs *@user* | ${p}spank *@user* | ${p}suckboobs *@user* | ${p}yuri *@user*`,
      ` ${p}morder18 *@user* | ${p}lamer18 *@user* | ${p}desnudar18 *@user* | ${p}atar18 *@user*`,
      ` ${p}dominar18 *@user* | ${p}seducir18 *@user* | ${p}gemir18 *@user* | ${p}besar18 *@user*`,
      ` ${p}chupar18 *@user* | ${p}masaje18 *@user* | ${p}calentar18 *@user* | ${p}fantasia18 *@user*`
    ]),
    juegos: caja(' 🎲🔞 *「 JUEGOS Y RETOS +18 (SOLO ADULTOS) 」* 🔞', [
      ` *${p}verdad18 [@user]* — _Pregunta picante de verdad_`,
      ` *${p}reto18 [@user]* — _Reto atrevido para adultos_`,
      ` *${p}vor18 [@user]* — _Verdad o reto +18 aleatorio_`,
      ` *${p}yonunca18* — _Yo nunca picante para el grupo_`,
      ` *${p}queprefieres18* — _Dilema picante +18_`,
      ` *${p}ruleta18* — _Ruleta aleatoria de retos entre miembros_`,
      ` *${p}dado18 [@user]* — _Dado erótico (acción + zona + tiempo)_`,
      ` *${p}botella18* — _Gira la botella +18 en el grupo_`,
      ` *${p}posicion18* — _Posición aleatoria del Kama Sutra_`,
      ` *${p}nivelcalentura [@user]* — _Medidor aleatorio de calentura_`,
      ` *${p}match18 @user* — _Compatibilidad íntima +18_`,
      ` *${p}confesion18 <texto>* — _Confesión atrevida en el grupo_`
    ])
  }

  if (sub && bloques[sub]) {
    return m.reply(bloques[sub])
  }

  const encabezado = caja(' 🔞 *「 MENÚ NSFW (+18 SOLO ADULTOS) 」* 🔞', [
    ` ⚠️ _Exclusivo para mayores de *18 años* registrados en grupos con NSFW activo._`,
    ` _Submenús rápidos:_`,
    ` • *${p}menu18 real* — Fotos y GIFs reales`,
    ` • *${p}menu18 hentai* — Categorías anime/hentai`,
    ` • *${p}menu18 busqueda* — Búsqueda y galerías`,
    ` • *${p}menu18 interacciones* — Acciones entre usuarios`,
    ` • *${p}menu18 juegos* — Juegos, retos y aleatorios`
  ])

  return m.reply([encabezado, bloques.busqueda, bloques.interacciones, bloques.juegos, bloques.real, bloques.hentai].join('\n\n'))
}

handler.command = ['menu18', 'menunsfw', 'nsfwmenu']
handler.group = true
handler.nsfw = true
handler.registered = true
handler.adult = true

export default handler
