import fs from 'fs'
import { fileURLToPath } from 'url'
import { leerDatos } from '../../lib/simple.js'
import { getNeedExp } from '../../lib/level.js'
import { caja } from '../../lib/helpers/caja.js'
import { comandosMenu } from '../../lib/helpers/nsfw.js'
import { NSFW_EXTRA_CATEGORIES } from '../../lib/helpers/nsfwApi.js'
import { precios } from '../../lib/economy.js'

const carpetaImg = new URL('../../media/menus/', import.meta.url)
const archivoBanner = { economia: 'eco', grupos: 'group', juegos: 'game', efectos: 'effects', stickers: 'sticker', herramientas: 'tools', descargas: 'downloader', buscadores: 'search', '+18': '18' }
const bannerDe = menu => {
const propio = archivoBanner[menu?.nombre] && fileURLToPath(new URL(`menu-${archivoBanner[menu.nombre]}.jpg`, carpetaImg))
return propio && fs.existsSync(propio) ? propio : fileURLToPath(new URL('menu.jpg', carpetaImg))
}


const secciones = {
contacto: [' 📬 *「 CONTACTO 」* 📬', [
'report *<mensaje>*', 'suggest *<mensaje>*'
]],
perfiles: [' 👤 *「 PERFILES 」* 👤', [
'profile', 'tarjeta', 'estadisticas', 'level', 'levelup', 'roles', 'reg', 'unreg', 'id', 'lid'
]],
grupos: [' 👥 *「 GRUPOS 」* 👥', [
'open', 'close', 'admin', 'unadmin', 'ban', 'hidetag', 'delete', 'ruletarusa', 'fijar', 'desfijar', 'mute', 'unmute',
'warn', 'unwarn', 'warnlist', 'verwarns', 'resetwarns', 'infracciones', 'expulsiones',
'addpalabra', 'delpalabra', 'palabras', 'blacklist *<add/del/list>*', 'adddominio', 'deldominio', 'dominios', 'setflood',
'infogrupo', 'admins', 'llamaradmins', 'reglas', 'setreglas', 'verconfig',
'setname', 'setdesc', 'setpp', 'setwelcome', 'setbye', 'resetlink', 'link', 'join *<link>*', 'on', 'off'
]],
economia: [' 💰 *「 ECONOMÍA 」* 💰', [
'balance', 'bank', 'transfer', 'hourly', 'daily', 'weekly', 'mine', 'mine2', 'mine3', 'rob', 'work',
'pescar', 'cazar', 'cultivar', 'mendigar', 'crimen',
'leaderboard', 'topxp', 'topglobal', 'topricosglobal', 'premiosnivel'
]],
economia_rpg: [' 🎒 *「 TIENDA, MASCOTAS Y RPG 」* 🎒', [
'tienda', 'comprar *<item>*', 'vender *<item>*', 'usar *<item>*', 'inventario', 'daritem *@user*',
'mercado', 'publicar', 'comprarmarket', 'retirarmarket', 'intercambiar *@user*',
'adoptar', 'mascota', 'alimentar', 'jugarmascota', 'explorarmascota', 'renombrarmascota',
'misiones', 'reclamarmision', 'cofre', 'abrircofre', 'cajamisteriosa', 'logros'
]],
casino: [' 🎰 *「 CASINO 」* 🎰', [
'slot', 'raspadita', 'ruleta', 'dados', 'cf', 'ppt', 'cf *@user*', 'dados *@user*', 'ppt *@user*'
]],
juegos: [' 🎮 *「 JUEGOS 」* 🎮', [
'acertijo', 'trivia', 'impostor', 'cancion', 'pelicula', 'bandera', 'mates (opciones)', 'ahorcado (opciones)', 'akinator', 'ttt (opciones)', 'verdad *@user*', 'reto *@user*', 'vor *@user*', 'chiste', 'poema', 'frase',
'blackjack', 'buscaminas', 'wordle', 'adivinanumero', 'bola8 *<pregunta>*',
'sorteo *<objeto>*', 'top *<texto>*', 'dox *@user*', 'meme', 'ppcouple', 'cr7', 'messi'
]],
social: [' 🤝 *「 SOCIAL 」* 🤝', [
'rep *@user*', 'reputacion', 'toprep',
'encuesta *<p | op1 | op2>*', 'votacion', 'votar', 'resultados', 'cerrarencuesta',
'crearsorteo', 'participar', 'versorteo', 'finalizarsorteo',
'conecta4 *@user*', 'duelo *@user*', 'papacaliente',
'actividad', 'topactivos', 'inactivos', 'logrossociales', 'socialrank'
]],
porcentajes: [' 📊 *「 PORCENTAJES 」* 📊', [
'gay', 'lesbiana', 'imbecil', 'gilipollas', 'ship *@user*'
]],
parejas: [' 💕 *「 PAREJAS 」* 💕', [
'pareja', 'terminar', 'mipareja', 'parejas (lista)'
]],
acciones: [' 🫂 *「 ACCIONES 」* 🫂', [
'abrazar *@user*', 'besar *@user*', 'bofetada *@user*', 'golpear *@user*', 'luchar *@user*', 'matar *@user*'
]],
stickers: [' 🧩 *「 STICKERS 」* 🧩', [
'sticker | s', 'stickeraudio | sa', 'savoz *<texto>*', 'saefecto *<efecto>*', 'sapack *<pack | autor>*',
'scustom *<pack | autor>*', 'stexto *<color | texto>*', 'semoji *<emoji>*', 'emojimix *<e1 e2>*',
'scirculo', 'sgris', 'sinvertir', 'ssepia', 'sborroso', 'sespejo', 'srotar', 'spixel', 'smarco',
'ttp *<texto>*', 'attp *<texto>*', 'brat *<texto>*', 'qc *<texto>*',
'smeme *<arriba> | <abajo>*', 'wm *<pack> | <autor>*', 'stickers *<búsqueda>*'
]],
herramientas: [' 🛠️ *「 HERRAMIENTAS 」* 🛠️', [
'ia *<pregunta>*', 'iavoz *<pregunta>*', 'crear *<descripción>*', 'simi *<texto>*', 'resumen',
'corregir', 'explicar', 'codigo', 'resumir', 'redactar', 'traduciria', 'analizar', 'personajeia',
'traducir *<lang> <texto>*', 'idiomas', 'calc *<expresión>*', 'convertir', 'pass *[long]*',
'textopdf', 'img2pdf', 'pdfinfo', 'qrwifi', 'qrcolor',
'apng', 'ajpg', 'awebp', 'togif', 'comprimir', 'tovn', 'toogg', 'towav',
'tourl', 'toimg', 'tomp3', 'tomp4', 'shazam', 'acortar *<link>*', 'qr *<texto>*', 'ssweb *<link>*', 'tts *<texto>*'
]],
descargas: [` ⬇️ *「 DESCARGAS 」* ⬇️ (💎 ${precios.descarga})`, [
'apk *<nombre>*', 'fb *<link>*', 'ig *<link>*', 'tiktok *<link>*', 'x *<link>*', 'pin *<link>*', 'igstory *<usuario>*', 'ttstory *<usuario>*',
'play *<texto>*', `play2 *<texto>* (💎 ${precios.videoYoutube})`, 'spotify *<texto o link>*', 'soundcloud *<texto o link>*', 'mediafire *<link>*'
]],
buscadores: [' 🔎 *「 BUSCADORES 」* 🔎', [
'letra *<canción>*', 'wiki *<texto>*', 'google *<texto>*', 'clima *<ciudad>*', 'imagen *<texto>*', 'pin *<texto>*', 'ytsearch *<texto>*',
'anime *<nombre>*', 'personaje *<nombre>*', 'stalk *<red> <usuario>*',
'radios *<nombre>*', 'itunes *<canción>*', 'podcast *<tema>*', 'infopeli *<título>*', 'libro *<título>*'
]],
efectos: [' 🎨 *「 EFECTOS 」* 🎨', [
'simp *@user*', 'horny *@user*', 'wasted *@user*', 'carcel *@user*', 'passed *@user*', 'comunista *@user*', 'triggered *@user*',
'mentiroso *@user*', 'toanime *@user*', 'zombie *@user*', 'deepfry *@user*', 'sebusca *@user*', 'rip *@user*', 'lapiz *@user*', 'cachetada *@user*',
'tweet *<texto>*', 'ytcomment *<texto>*', 'oogway *<texto>*', 'estupido *<texto>*',
'corazon', 'arcoiris', 'vidrio', 'byn', 'invertir', 'sepia', 'pixelar', 'borroso',
'filtro *<nombre>*', 'logo *<estilo> <texto>*', 'meme *<arriba> | <abajo>*'
]],
audios: () => [' 🎧 *「 AUDIOS 」* 🎧', (Object.values(global.plugins).find(x => Array.isArray(x.efectos))?.efectos || [])],
anime: () => [' 🌸 *「 ANIME 」* 🌸', Object.entries(leerDatos('random/anime', {})).filter(([, p]) => p?.imagenes?.length).map(([c]) => c)],
logos: () => [' 🔠 *「 LOGOS 」* 🔠', Object.keys(leerDatos('effects/logos', {})).map(l => `logo ${l} *<texto>*`)],
filtros: () => [' 🎞️ *「 FILTROS 」* 🎞️', leerDatos('effects/filters').map(f => `filtro ${f}`)],
owner: [' 👑 *「 PANEL OWNER 」* 👑', [
'ownerpanel', 'estado', 'listusers', 'listgroups', 'infousuario',
'banuser', 'unbanuser', 'banlist',
'plugins', 'disableplugin', 'enableplugin', 'reloadplugin',
'errores', 'actlog', 'broadcast', 'mantenimiento', 'limpiar', 'limpiardb',
'add', 'remove', 'backup', 'checkplugins', 'resetdb', 'restart', 'update'
]]
}

const seccionNsfw = [' 🔞 *「 ACCIONES +18 」* 🔞', [
'fuck *@user*', 'anal *@user*', 'blowjob *@user*', 'sixnine *@user*', 'cum *@user*',
'grabboobs *@user*', 'spank *@user*', 'suckboobs *@user*', 'yuri *@user*',
'morder18 *@user*', 'lamer18 *@user*', 'desnudar18 *@user*', 'atar18 *@user*',
'dominar18 *@user*', 'seducir18 *@user*', 'gemir18 *@user*', 'besar18 *@user*',
'chupar18 *@user*', 'masaje18 *@user*', 'calentar18 *@user*', 'fantasia18 *@user*'
]]
const seccionNsfwJuegos = [' 🎲🔞 *「 JUEGOS Y BÚSQUEDA +18 」* 🔞', [
'menu18', 'nsfwrandom', 'hentairandom', 'buscarnsfw *<tag>*', 'galeria18 *<cat>*',
'danbooru *<tag>*', 'yandere *<tag>*', 'konachan *<tag>*', 'e621 *<tag>*',
'verdad18', 'reto18', 'vor18', 'yonunca18', 'queprefieres18',
'ruleta18', 'dado18', 'botella18', 'posicion18', 'nivelcalentura', 'match18', 'confesion18'
]]
const seccionesFotos = () => {
const precio = `💎 ${precios.nsfw}`
const extraReal = Object.entries(NSFW_EXTRA_CATEGORIES).filter(([, v]) => v.tipo === 'real').map(([k]) => k)
const extraHentai = Object.entries(NSFW_EXTRA_CATEGORIES).filter(([, v]) => v.tipo === 'hentai').map(([k]) => k)
return [
[` 🔞 *「 HENTAI 」* 🔞 (${precio})`, [...new Set([...comandosMenu('hentai'), ...extraHentai])].sort()],
[` 🔞 *「 NSFW 」* 🔞 (${precio})`, [...new Set([...comandosMenu('nsfw'), ...extraReal])].sort()]
].filter(([, cmds]) => cmds.length)
}
const seccionesMas18 = () => [seccionNsfw, seccionNsfwJuegos, ...seccionesFotos()]

const menus = [
{ nombre: 'economia', emoji: '💰', partes: ['perfiles', 'economia', 'economia_rpg'], alias: ['perfil', 'perfiles', 'nivel', 'rpg', 'tienda', 'mascotas'] },
{ nombre: 'grupos', emoji: '👥', partes: ['grupos'], alias: ['grupo', 'admin', 'admins', 'moderacion'] },
{ nombre: 'juegos', emoji: '🎮', partes: ['juegos', 'casino', 'social', 'parejas', 'acciones', 'porcentajes'], alias: ['juego', 'casino', 'social', 'pareja', 'parejas', 'acciones', 'porcentajes'] },
{ nombre: 'efectos', emoji: '🎨', partes: ['efectos', 'audios', 'logos', 'filtros'], alias: ['efecto', 'logo', 'logos', 'filtro', 'filtros', 'audio', 'audios'] },
{ nombre: 'anime', emoji: '🌸', partes: ['anime'], alias: ['animes', 'personajes', 'waifu', 'waifus'] },
{ nombre: 'stickers', emoji: '🧩', partes: ['stickers'], alias: ['sticker'] },
{ nombre: 'herramientas', emoji: '🛠️', partes: ['herramientas'], alias: ['herramienta', 'ia', 'tts', 'voz', 'voces', 'pdf'] },
{ nombre: 'descargas', emoji: '⬇️', partes: ['descargas'], alias: ['descarga', 'descargar'] },
{ nombre: 'buscadores', emoji: '🔎', partes: ['buscadores'], alias: ['buscador', 'buscar'] },
{ nombre: '+18', emoji: '🔞', nsfw: true, alias: ['18', 'nsfw', 'hentai'] },
{ nombre: 'todo', emoji: '📜', balance: true, alias: ['todos', 'completo'] },
{ nombre: 'owner', emoji: '👑', partes: ['owner'], alias: ['propietario'], owner: true }
]

const sinTildes = t => t.normalize('NFD').replace(/\p{M}/gu, '')

const seccionDe = k => typeof secciones[k] === 'function' ? secciones[k]() : secciones[k]

const seccionesDe = (menu, chat, user) => {
const allowNsfw = Boolean(chat.nsfw && user?.registered && user?.age >= 18)
if (menu.nsfw) return seccionesMas18()
if (menu.partes) return menu.partes.map(seccionDe).filter(([, cmds]) => cmds.length)
return [...Object.keys(secciones).map(seccionDe), ...(allowNsfw ? seccionesMas18() : [])].filter(([, cmds]) => cmds.length)
}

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

const ownerName = () => [].concat(global.config.owner)[0]?.name ?? 'Owner'

let handler = async (m, { conn, usedPrefix, user, chat, text }) => {
const p = usedPrefix
const pedido = sinTildes(text.split(/\s+/)[0].toLowerCase())
const menu = menus.find(x => x.nombre === pedido || x.alias.includes(pedido))

if (menu?.owner && !m.isOwner) {
  await m.reply(global.messages.owner)
  return false
}

if (menu?.nsfw && !chat.nsfw) {
await m.reply(global.messages.nsfw)
return false
}

if (menu?.nsfw && !(user.registered && user.age >= 18)) {
await m.reply(global.messages.adult)
return false
}

const allowNsfw = Boolean(chat.nsfw && user?.registered && user?.age >= 18)

const inicio = caja(null, [
` _¡Hola, @${m.sender.split('@')[0]}! soy *${global.config.bot.name}*._`,
` ${saludo()}`,
` _Owner: ${ownerName()}_ 👑`,
` _Version: ${global.config.bot.version}_ ⚙️`,
` _Prefijo: ${p}_ 📎`,
` _Uptime: ${uptime()}_ ⏳`
])

const seccion = ([titulo, cmds]) => caja(titulo, cmds.map(c => ` _${p}${c}_`))
const lista = caja(' 📋 *「 MENÚS 」* 📋', menus.filter(x => (!x.nsfw || allowNsfw) && (!x.owner || m.isOwner) && (!x.partes || seccionesDe(x, chat, user).length)).map(x => ` _${p}menu ${x.nombre}_ ${x.emoji}`))
const cajas = menu ? seccionesDe(menu, chat, user).map(seccion) : [lista, seccion(secciones.contacto)]

if (menu?.balance) {
cajas.unshift(caja('  📊 *「 BALANCE 」* 📊', [
`  _Usuario: *${user.name || m.pushName || 'Sin registrar'}*_ 👤`,
`  _Monedas: *${user.coins}*_ 🪙`,
`  _Diamantes: *${user.diamonds}*_ 💎`,
`  _Exp: *${user.exp}/${getNeedExp(user.level)}*_ ✨`,
`  _Nivel: *${user.level}*_ 📈`,
`  _Rol: *${user.role}*_ 🏷️`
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