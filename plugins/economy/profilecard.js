import sharp from 'sharp'
import { getTarget, tag } from '../../lib/simple.js'
import { cuentaDe, parejasDe } from '../../lib/database.js'
import { getNeedExp } from '../../lib/level.js'
import { defaultProfilePic } from '../../lib/helpers/caja.js'
import { getBuffer } from '../../lib/helpers/http.js'

const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

async function obtenerAvatarCircular(conn, jid) {
  let buf = null
  try {
    const url = await conn.profilePictureUrl(jid, 'image')
    if (url) buf = await getBuffer(url, { timeout: 10_000 })
  } catch {}
  if (!buf) buf = defaultProfilePic()
  if (!buf) return null

  const size = 170
  const mask = Buffer.from(`<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="#fff"/></svg>`)
  return sharp(buf)
    .resize(size, size, { fit: 'cover' })
    .composite([{ input: mask, blend: 'dest-in' }])
    .png()
    .toBuffer()
}

let handler = async (m, { conn, text, command }) => {
  const targetJid = m.pn(getTarget(m, text)) || m.sender
  const u = cuentaDe(targetJid)
  if (!u?.registered) {
    return m.reply(`_*${tag(targetJid)}* no está registrado._`, { mentions: [targetJid] })
  }

  const need = getNeedExp(u.level)
  const pct = Math.min(100, Math.round(((u.exp || 0) / need) * 100))
  const barW = Math.round((460 * pct) / 100)
  const nombre = (u.name || m.pushName || 'Usuario').slice(0, 22)
  const pareja = parejasDe(m)[targetJid]
  const msgs = u.stats?.messages || 0
  const cmds = u.stats?.commands || 0
  const rep = u.rep || 0
  const logros = u.achievements?.length || 0
  const mascota = u.pet?.id ? `${u.pet.name} (Nv.${u.pet.level})` : 'Ninguna'

  if (command === 'estadisticas' || command === 'stats') {
    return m.reply(
      `📊 *Estadísticas de ${tag(targetJid)}:*\n` +
      `- _Nivel:_ *${u.level}* (${u.role})\n` +
      `- _XP:_ *${u.exp}/${need}* (${pct}%)\n` +
      `- _Cartera:_ *${u.coins}* 🪙 | _Banco:_ *${u.bank}* 🏦\n` +
      `- _Diamantes:_ *${u.diamonds}* 💎\n` +
      `- _Reputación:_ *${rep}* ⭐\n` +
      `- _Mensajes:_ *${msgs}* 💬 | _Comandos:_ *${cmds}* ⚙️\n` +
      `- _Logros:_ *${logros}* 🏆 | _Mascota:_ *${mascota}*`,
      { mentions: [targetJid] }
    )
  }

  await m.espera('🪪')
  const svg = Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="900" height="440">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#0f172a"/>
          <stop offset="50%" stop-color="#1e1b4b"/>
          <stop offset="100%" stop-color="#311042"/>
        </linearGradient>
        <linearGradient id="bar" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#38bdf8"/>
          <stop offset="100%" stop-color="#c084fc"/>
        </linearGradient>
      </defs>
      <rect width="900" height="440" rx="28" fill="url(#bg)"/>
      <rect x="18" y="18" width="864" height="404" rx="22" fill="none" stroke="#475569" stroke-width="2" opacity="0.6"/>
      <circle cx="135" cy="145" r="92" fill="none" stroke="#38bdf8" stroke-width="5"/>

      <text x="260" y="92" fill="#f8fafc" font-family="Arial, sans-serif" font-size="38" font-weight="bold">${esc(nombre)}</text>
      <rect x="260" y="110" width="180" height="32" rx="16" fill="#3b82f6" opacity="0.25"/>
      <text x="350" y="132" text-anchor="middle" fill="#93c5fd" font-family="Arial, sans-serif" font-size="18" font-weight="bold">${esc(u.role || 'Novato')}</text>
      <text x="460" y="132" fill="#fbbf24" font-family="Arial, sans-serif" font-size="20" font-weight="bold">NIVEL ${u.level}</text>
      <text x="640" y="132" fill="#e2e8f0" font-family="Arial, sans-serif" font-size="18">REP: ${rep}</text>

      <text x="260" y="180" fill="#cbd5e1" font-family="Arial, sans-serif" font-size="17">XP: ${u.exp} / ${need} (${pct}%)</text>
      <rect x="260" y="195" width="460" height="22" rx="11" fill="#1e293b"/>
      <rect x="260" y="195" width="${Math.max(12, barW)}" height="22" rx="11" fill="url(#bar)"/>

      <rect x="45" y="270" width="190" height="115" rx="14" fill="#1e293b" opacity="0.85"/>
      <text x="65" y="305" fill="#94a3b8" font-family="Arial, sans-serif" font-size="16">MONEDAS</text>
      <text x="65" y="345" fill="#fbbf24" font-family="Arial, sans-serif" font-size="28" font-weight="bold">${u.coins}</text>
      <text x="65" y="372" fill="#cbd5e1" font-family="Arial, sans-serif" font-size="14">Banco: ${u.bank}</text>

      <rect x="255" y="270" width="190" height="115" rx="14" fill="#1e293b" opacity="0.85"/>
      <text x="275" y="305" fill="#94a3b8" font-family="Arial, sans-serif" font-size="16">DIAMANTES</text>
      <text x="275" y="345" fill="#38bdf8" font-family="Arial, sans-serif" font-size="28" font-weight="bold">${u.diamonds}</text>
      <text x="275" y="372" fill="#cbd5e1" font-family="Arial, sans-serif" font-size="14">Logros: ${logros}</text>

      <rect x="465" y="270" width="190" height="115" rx="14" fill="#1e293b" opacity="0.85"/>
      <text x="485" y="305" fill="#94a3b8" font-family="Arial, sans-serif" font-size="16">ACTIVIDAD</text>
      <text x="485" y="345" fill="#a78bfa" font-family="Arial, sans-serif" font-size="28" font-weight="bold">${msgs} msgs</text>
      <text x="485" y="372" fill="#cbd5e1" font-family="Arial, sans-serif" font-size="14">Comandos: ${cmds}</text>

      <rect x="675" y="270" width="180" height="115" rx="14" fill="#1e293b" opacity="0.85"/>
      <text x="695" y="305" fill="#94a3b8" font-family="Arial, sans-serif" font-size="16">MASCOTA</text>
      <text x="695" y="340" fill="#34d399" font-family="Arial, sans-serif" font-size="19" font-weight="bold">${esc(mascota.slice(0, 14))}</text>
      <text x="695" y="372" fill="#cbd5e1" font-family="Arial, sans-serif" font-size="14">${pareja ? 'Con pareja' : 'Soltero/a'}</text>
    </svg>
  `)

  const avatar = await obtenerAvatarCircular(conn, targetJid)
  const composites = avatar ? [{ input: avatar, left: 50, top: 60 }] : []
  const card = await sharp(svg).composite(composites).png().toBuffer()

  return conn.sendMessage(m.chat, {
    image: card,
    caption: `🪪 _Tarjeta de perfil de ${tag(targetJid)}_`,
    mentions: [targetJid]
  }, { quoted: m })
}

handler.command = ['tarjeta', 'card', 'perfilpro', 'estadisticas', 'stats']
handler.registered = true

export default handler
