import sharp from 'sharp'
import { createRequire } from 'module'

const require = createRequire(import.meta.url)
const QRCode = require('qrcode-terminal/vendor/QRCode')
const QRErrorCorrectLevel = require('qrcode-terminal/vendor/QRCode/QRErrorCorrectLevel')

const colores = {
  rojo: '#dc2626', azul: '#2563eb', verde: '#16a34a', morado: '#7c3aed',
  rosa: '#db2777', naranja: '#ea580c', negro: '#000000'
}

async function hacerQr(contenido, fg = '#000000', bg = '#ffffff') {
  const qr = new QRCode(-1, QRErrorCorrectLevel.M)
  qr.addData(Buffer.from(contenido, 'utf8').toString('latin1'))
  qr.make()
  const n = qr.getModuleCount()
  const borde = 4
  const lado = n + borde * 2
  let cuadros = ''
  for (let f = 0; f < n; f++) {
    for (let c = 0; c < n; c++) if (qr.isDark(f, c)) cuadros += `<rect x="${c + borde}" y="${f + borde}" width="1" height="1"/>`
  }
  const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${lado} ${lado}" width="800" height="800" shape-rendering="crispEdges"><rect width="${lado}" height="${lado}" fill="${bg}"/><g fill="${fg}">${cuadros}</g></svg>`)
  return sharp(svg).png().toBuffer()
}

let handler = async (m, { conn, args, text, command, usedPrefix }) => {
  const cmd = command.toLowerCase()

  if (cmd === 'qrwifi') {
    const partes = text.split('|').map(s => s.trim())
    if (!partes[0]) {
      return m.reply(`_Uso: *${usedPrefix}qrwifi NombreRed | Contraseña*_\n_(Si es red abierta, deja vacía la contraseña)_`)
    }
    const ssid = partes[0]
    const pass = partes[1] || ''
    const tipo = pass ? 'WPA' : 'nopass'
    const payload = `WIFI:T:${tipo};S:${ssid};P:${pass};;`
    const image = await hacerQr(payload)
    return conn.sendMessage(m.chat, { image, caption: `📶 _QR Wi-Fi para *${ssid}*_` }, { quoted: m })
  }

  if (cmd === 'qrcolor') {
    const colorArg = (args[0] || '').toLowerCase()
    const fg = colores[colorArg] || (/^#[0-9a-f]{6}$/i.test(colorArg) ? colorArg : null)
    const contenido = fg ? args.slice(1).join(' ').trim() : text.trim()
    if (!contenido) {
      return m.reply(`_Uso: *${usedPrefix}qrcolor <rojo|azul|verde|morado|#hex> <texto>*_`)
    }
    const image = await hacerQr(contenido.slice(0, 1000), fg || '#2563eb')
    return conn.sendMessage(m.chat, { image }, { quoted: m })
  }
}

handler.command = ['qrwifi', 'qrcolor']

export default handler
