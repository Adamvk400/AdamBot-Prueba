import fs from 'fs'
import { fileURLToPath } from 'url'
import { leerDatos } from '../../lib/simple.js'
import { getNeedExp } from '../../lib/level.js'
import { caja } from '../../lib/helpers/caja.js'
import { buildNsfwMenuBoxes } from '../../lib/helpers/nsfwMenu.js'
import { precios } from '../../lib/economy.js'

const carpetaImg = new URL('../../media/menus/', import.meta.url)
const archivoBanner = {
  economia: 'eco',
  grupos: 'group',
  juegos: 'game',
  efectos: 'effects',
  stickers: 'sticker',
  herramientas: 'tools',
  descargas: 'downloader',
  buscadores: 'search',
  nsfw: '18',
  '+18': '18'
}

const bannerDe = menu => {
  const propio = archivoBanner[menu?.nombre] && fileURLToPath(new URL(`menu-${archivoBanner[menu.nombre]}.jpg`, carpetaImg))
  return propio && fs.existsSync(propio) ? propio : fileURLToPath(new URL('menu.jpg', carpetaImg))
}

const secciones = {
  contacto: [' 📬 *「 CONTACTO 」*', [
    'report *<mensaje>*', 'suggest *<mensaje>*'
  ]],
  perfiles: [' 👤 *「 PERFILES Y NIVELES 」*', [
    'reg *<nombre.edad>*', 'unreg', 'profile', 'tarjeta', 'estadisticas',
    'level', 'levelup', 'roles', 'premiosnivel', 'id', 'lid'
  ]],
  grupos: [' 👥 *「 ADMINISTRACIÓN DE GRUPOS 」*', [
    'open', 'close', 'admin *@user*', 'unadmin *@user*', 'ban *@user*',
    'mute *@user*', 'unmute *@user*', 'hidetag', 'delete', 'fijar', 'desfijar',
    'ruletarusa', 'setname', 'setdesc', 'setpp', 'setwelcome', 'setbye',
    'link', 'resetlink', 'join *<link>*', 'infogrupo', 'admins', 'llamaradmins',
    'reglas', 'setreglas', 'verconfig', 'on *<opción>*', 'off *<opción>*'
  ]],
  moderacion: [' 🛡️ *「 MODERACIÓN AVANZADA 」*', [
    'warn *@user*', 'unwarn *@user*', 'warnlist', 'verwarns', 'resetwarns *@user*',
    'infracciones', 'expulsiones', 'antipalabras *<on/off>*', 'addpalabra *<palabra>*', 'delpalabra *<palabra>*', 'palabras',
    'blacklist *<add/del/list>*', 'adddominio *<dom>*', 'deldominio *<dom>*', 'dominios', 'setflood'
  ]],
  economia: [' 💰 *「 ECONOMÍA Y TRABAJOS 」*', [
    'balance', 'bank', 'transfer *@user*', 'hourly', 'daily', 'weekly',
    'work', 'mine', 'mine2', 'mine3', 'rob *@user*',
    'pescar', 'cazar', 'cultivar', 'mendigar', 'crimen',
    'leaderboard', 'topxp', 'topglobal', 'topricosglobal'
  ]],
  economia_rpg: [' 🎒 *「 TIENDA, MASCOTAS Y RPG 」*', [
    'tienda', 'comprar *<item>*', 'vender *<item>*', 'usar *<item>*', 'inventario', 'daritem *@user*',
    'mercado', 'publicar', 'comprarmarket *<id>*', 'retirarmarket *<id>*', 'intercambiar *@user*',
    'adoptar *<tipo>*', 'mascota', 'alimentar', 'jugarmascota', 'explorarmascota', 'renombrarmascota',
    'misiones', 'reclamarmision', 'cofre', 'abrircofre', 'cajamisteriosa', 'logros'
  ]],
  casino: [' 🎰 *「 CASINO Y APUESTAS 」*', [
    'slot', 'raspadita', 'ruleta', 'dados', 'cf', 'ppt',
    'blackjack', 'buscaminas'
  ]],
  juegos: [' 🎮 *「 JUEGOS Y ENTRETENIMIENTO 」*', [
    'acertijo', 'trivia', 'impostor', 'cancion', 'pelicula', 'bandera',
    'mates', 'ahorcado', 'akinator', 'ttt', 'wordle', 'adivinanumero',
    'bola8 *<pregunta>*', 'verdad *@user*', 'reto *@user*', 'vor *@user*',
    'chiste', 'poema', 'frase', 'sorteo *<objeto>*', 'top *<texto>*', 'dox *@user*',
    'meme', 'ppcouple', 'cr7', 'messi'
  ]],
  social: [' 🤝 *「 SOCIAL Y COMUNIDAD 」*', [
    'rep *@user*', 'reputacion', 'toprep',
    'encuesta *<pregunta | op1 | op2>*', 'votacion', 'votar *<num>*', 'resultados', 'cerrarencuesta',
    'crearsorteo *<tiempo> <ganadores> <premio>*', 'participar', 'versorteo', 'finalizarsorteo',
    'conecta4 *@user*', 'duelo *@user*', 'papacaliente', 'mafia', 'espia', 'desconfio',
    'actividad', 'topactivos', 'inactivos', 'logrossociales', 'socialrank'
  ]],
  parejas: [' 💕 *「 PAREJAS Y ACCIONES 」*', [
    'pareja *@user*', 'terminar', 'mipareja', 'parejas',
    'abrazar *@user*', 'besar *@user*', 'amar *@user*', 'acariciar *@user*', 'mimar *@user*',
    'tomardelamano *@user*', 'besoaereo *@user*', 'frotarse *@user*', 'coquetear *@user*',
    'sonrojarse', 'morder *@user*', 'cosquillas *@user*', 'consolar *@user*', 'bailar', 'brindar',
    'aplaudir', 'felicitar *@user*', 'saludar', 'chocarlas *@user*', 'reir', 'llorar', 'dormir',
    'bofetada *@user*', 'golpear *@user*', 'luchar *@user*', 'matar *@user*',
    'gay', 'lesbiana', 'imbecil', 'gilipollas', 'ship *@user*'
  ]],
  stickers: [' 🧩 *「 STICKERS 」*', [
    'sticker', 'stickeraudio', 'savoz *<texto>*', 'saefecto *<efecto>*', 'sapack *<pack | autor>*',
    'scustom *<pack | autor>*', 'stexto *<color | texto>*', 'semoji *<emoji>*', 'emojimix *<e1 e2>*',
    'scirculo', 'sgris', 'sinvertir', 'ssepia', 'sborroso', 'sespejo', 'srotar', 'spixel', 'smarco',
    'ttp *<texto>*', 'attp *<texto>*', 'brat *<texto>*', 'qc *<texto>*',
    'smeme *<arriba | abajo>*', 'wm *<pack | autor>*', 'stickers *<búsqueda>*'
  ]],
  ia: [' 🤖 *「 INTELIGENCIA ARTIFICIAL 」*', [
    'ia *<pregunta>*', 'iavoz *<pregunta>*', 'crear *<descripción>*', 'simi *<texto>*', 'resumen',
    'corregir', 'explicar', 'codigo', 'resumir', 'redactar', 'traduciria', 'analizar', 'personajeia'
  ]],
  herramientas: [' 🛠️ *「 HERRAMIENTAS Y CONVERSORES 」*', [
    'traducir *<lang> <texto>*', 'idiomas', 'calc *<expresión>*', 'convertir', 'pass *[long]*',
    'qr *<texto>*', 'qrwifi', 'qrcolor', 'ssweb *<link>*', 'tts *<texto>*', 'acortar *<link>*', 'tourl',
    'textopdf', 'img2pdf', 'pdfinfo', 'toimg', 'tomp3', 'tomp4', 'shazam',
    'apng', 'ajpg', 'awebp', 'togif', 'comprimir', 'tovn', 'toogg', 'towav'
  ]],
  descargas: [` ⬇️ *「 DESCARGAS 」* (💎 ${precios.descarga})`, [
    'apk *<nombre>*', 'fb *<link>*', 'ig *<link>*', 'tiktok *<link>*', 'x *<link>*', 'pin *<link>*',
    'igstory *<usuario>*', 'ttstory *<usuario>*', 'mediafire *<link>*',
    'play *<texto>*', `play2 *<texto>* (💎 ${precios.videoYoutube})`, 'spotify *<texto o link>*', 'soundcloud *<texto o link>*'
  ]],
  buscadores: [' 🔎 *「 BUSCADORES 」*', [
    'google *<texto>*', 'wiki *<texto>*', 'clima *<ciudad>*', 'letra *<canción>*',
    'imagen *<texto>*', 'pin *<texto>*', 'ytsearch *<texto>*', 'pixiv *<búsqueda>*',
    'anime *<nombre>*', 'personaje *<nombre>*', 'stalk *<red> <usuario>*',
    'radios *<nombre>*', 'itunes *<canción>*', 'podcast *<tema>*', 'infopeli *<título>*', 'libro *<título>*'
  ]],
  efectos: [' 🎨 *「 EFECTOS DE IMAGEN 」*', [
    'simp *@user*', 'horny *@user*', 'wasted *@user*', 'carcel *@user*', 'passed *@user*', 'comunista *@user*', 'triggered *@user*',
    'mentiroso *@user*', 'toanime *@user*', 'zombie *@user*', 'deepfry *@user*', 'sebusca *@user*', 'rip *@user*', 'lapiz *@user*', 'cachetada *@user*',
    'tweet *<texto>*', 'ytcomment *<texto>*', 'oogway *<texto>*', 'estupido *<texto>*',
    'corazon', 'arcoiris', 'vidrio', 'byn', 'invertir', 'sepia', 'pixelar', 'borroso',
    'filtro *<nombre>*', 'logo *<estilo> <texto>*', 'meme *<arriba | abajo>*'
  ]],
  audios: () => [' 🎧 *「 EFECTOS DE AUDIO 」*', (Object.values(global.plugins).find(x => Array.isArray(x.efectos))?.efectos || [])],
  anime: () => [' 🌸 *「 ANIME RANDOM 」*', Object.entries(leerDatos('random/anime', {})).filter(([, p]) => p?.imagenes?.length).map(([c]) => c)],
  logos: () => [' 🔠 *「 LOGOS 」*', Object.keys(leerDatos('effects/logos', {})).map(l => `logo ${l} *<texto>*`)],
  filtros: () => [' 🎞️ *「 FILTROS 」*', leerDatos('effects/filters').map(f => `filtro ${f}`)],
  owner: [' 👑 *「 PANEL DE PROPIETARIO 」*', [
    'ownerpanel', 'estado', 'listusers', 'listgroups', 'infousuario',
    'banuser', 'unbanuser', 'banlist',
    'plugins', 'disableplugin', 'enableplugin', 'reloadplugin',
    'errores', 'clearerrores', 'actlog', 'clearactlog',
    'broadcast', 'bcgrupos', 'bcprivados', 'mantenimiento', 'limpiar', 'limpiardb',
    'add', 'remove', 'backup', 'checkplugins', 'resetdb', 'restart', 'update'
  ]]
}

const menus = [
  { nombre: 'economia', emoji: '💰', partes: ['perfiles', 'economia', 'economia_rpg'], alias: ['perfil', 'perfiles', 'nivel', 'rpg', 'tienda', 'mascotas'] },
  { nombre: 'grupos', emoji: '👥', partes: ['grupos', 'moderacion'], alias: ['grupo', 'admin', 'admins', 'moderacion', 'mod'] },
  { nombre: 'juegos', emoji: '🎮', partes: ['juegos', 'casino', 'social', 'parejas'], alias: ['juego', 'casino', 'social', 'pareja', 'parejas', 'acciones', 'porcentajes'] },
  { nombre: 'stickers', emoji: '🧩', partes: ['stickers'], alias: ['sticker'] },
  { nombre: 'herramientas', emoji: '🛠️', partes: ['ia', 'herramientas'], alias: ['herramienta', 'ia', 'tts', 'voz', 'voces', 'pdf'] },
  { nombre: 'descargas', emoji: '⬇️', partes: ['descargas'], alias: ['descarga', 'descargar'] },
  { nombre: 'buscadores', emoji: '🔎', partes: ['buscadores'], alias: ['buscador', 'buscar'] },
  { nombre: 'efectos', emoji: '🎨', partes: ['efectos', 'audios', 'logos', 'filtros'], alias: ['efecto', 'logo', 'logos', 'filtro', 'filtros', 'audio', 'audios'] },
  { nombre: 'anime', emoji: '🌸', partes: ['anime'], alias: ['animes', 'personajes', 'waifu', 'waifus'] },
  { nombre: 'nsfw', emoji: '🔞', nsfw: true, alias: ['+18', '18', 'hentai', 'xxx'] },
  { nombre: 'todo', emoji: '📜', balance: true, alias: ['todos', 'completo'] },
  { nombre: 'owner', emoji: '👑', partes: ['owner'], alias: ['propietario'], owner: true }
]

const sinTildes = t => t.normalize('NFD').replace(/\p{M}/gu, '')
const seccionDe = k => typeof secciones[k] === 'function' ? secciones[k]() : secciones[k]

const seccionesTodo = ['perfiles', 'grupos', 'moderacion', 'economia', 'economia_rpg', 'casino', 'juegos', 'social', 'parejas', 'stickers', 'ia', 'herramientas', 'descargas', 'buscadores', 'efectos', 'contacto']

const saludo = () => {
  const h = new Date().getHours()
  if (h < 6) return '_Ten una linda noche_ 🌙'
  if (h < 12) return '_Ten una linda mañana_ 🌅'
  if (h < 19) return '_Ten una linda tarde_ 🌇'
  return '_Ten una linda noche_ 🌃'
}

const uptime = () => {
  const s = Math.floor(process.uptime())
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(v => String(v).padStart(2, '0')).join(':')
}

const ownerName = () => [].concat(global.config.owner)[0]?.name ?? 'Adam 👑'

let handler = async (m, { conn, usedPrefix, user, chat, text }) => {
  const p = usedPrefix
  const tokens = text.trim().split(/\s+/).filter(Boolean)
  const pedido = sinTildes((tokens[0] || '').toLowerCase())
  const subArg = (tokens[1] || '').toLowerCase()
  const menu = menus.find(x => x.nombre === pedido || x.alias.includes(pedido))

  if (menu?.owner && !m.isOwner) {
    await m.reply(global.messages.owner)
    return false
  }

  // Seguridad estricta unificada para NSFW (ni admins ni owners menores o fuera de grupo/sin nsfw pueden saltarla)
  if (menu?.nsfw) {
    if (!m.isGroup) { await m.reply(global.messages.group); return false }
    if (!chat.nsfw) { await m.reply(global.messages.nsfw); return false }
    if (!(user.registered && user.age >= 18)) { await m.reply(global.messages.adult); return false }
  }

  const allowNsfw = Boolean(m.isGroup && chat.nsfw && user?.registered && user?.age >= 18)

  const inicio = caja(null, [
    ` _Hola, @${m.sender.split('@')[0]} — soy *${global.config.bot.name}*_`,
    ` ${saludo()}`,
    ` _Owner:_ ${ownerName()}`,
    ` _Versión:_ ${global.config.bot.version} · _Prefijo:_ ${p}`,
    ` _Activo:_ ${uptime()}`
  ])

  const renderSeccion = ([titulo, cmds]) => caja(titulo, cmds.map(c => ` • ${p}${c}`))

  let cajas
  if (menu?.nsfw) {
    cajas = buildNsfwMenuBoxes(p, subArg)
  } else if (menu?.partes) {
    cajas = menu.partes.map(seccionDe).filter(([, cmds]) => cmds.length).map(renderSeccion)
  } else if (menu?.nombre === 'todo') {
    cajas = seccionesTodo.map(seccionDe).filter(([, cmds]) => cmds.length).map(renderSeccion)
    if (m.isOwner) cajas.push(renderSeccion(seccionDe('owner')))
    cajas.push(caja(' 🎨 *「 EXTRAS 」*', [
      ` • ${p}menu efectos — _Audios, logos y filtros_`,
      ` • ${p}menu anime — _Imágenes anime_`
    ]))
  } else {
    const lista = caja(' 📋 *「 MENÚS DE ADAMBOT 」*', menus
      .filter(x => (!x.nsfw || allowNsfw) && (!x.owner || m.isOwner))
      .map(x => ` ${x.emoji} ${p}menu *${x.nombre}*`)
    )
    cajas = [lista, renderSeccion(secciones.contacto)]
  }

  if (menu?.balance) {
    cajas.unshift(caja(' 📊 *「 TU PERFIL 」*', [
      ` _Usuario:_ *${user.name || m.pushName || 'Sin registrar'}*`,
      ` _Monedas:_ *${user.coins}* 🪙 · _Diamantes:_ *${user.diamonds}* 💎`,
      ` _Nivel:_ *${user.level}* (${user.role}) · _XP:_ ${user.exp}/${getNeedExp(user.level)}`
    ]))
  }

  const caption = [inicio, ...cajas].join('\n\n')
  const banner = bannerDe(menu)

  if (fs.existsSync(banner)) {
    return conn.sendMessage(m.chat, { image: fs.readFileSync(banner), caption, mentions: [m.sender] }, { quoted: m })
  }
  return m.reply(caption, { mentions: [m.sender] })
}

handler.command = /^(menu|help|ayuda|comandos)$/i

export default handler
