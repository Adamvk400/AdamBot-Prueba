import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import sharp from 'sharp'

const wrapLines = (text, maxChars = 78) => {
  const lines = []
  for (const para of String(text).split(/\r?\n/)) {
    let cur = ''
    for (const word of para.split(/\s+/)) {
      if (!cur) cur = word
      else if ((cur + ' ' + word).length <= maxChars) cur += ' ' + word
      else { lines.push(cur); cur = word }
    }
    lines.push(cur)
  }
  return lines
}

// WinAnsi seguro para fuentes estándar de PDF
const toWinAnsi = s => String(s || '').replace(/[^\x20-\x7E\xA0-\xFF]/g, '?')

let handler = async (m, { conn, text, command, usedPrefix }) => {
  const cmd = command.toLowerCase()

  if (cmd === 'textopdf' || cmd === 'text2pdf') {
    const contenido = (text || m.quoted?.text || '').trim()
    if (!contenido) {
      return m.reply(`_Escribe un texto o responde a un mensaje con *${usedPrefix + command}* para crear un PDF._ 📄`)
    }
    await m.espera('📄')
    const pdf = await PDFDocument.create()
    const font = await pdf.embedFont(StandardFonts.Helvetica)
    const lines = wrapLines(toWinAnsi(contenido), 78)
    const fontSize = 12
    const lineHeight = 17
    const margin = 50
    let page = pdf.addPage([595, 842])
    let y = 842 - margin

    for (const line of lines) {
      if (y < margin) {
        page = pdf.addPage([595, 842])
        y = 842 - margin
      }
      page.drawText(line, { x: margin, y, size: fontSize, font, color: rgb(0.1, 0.1, 0.1) })
      y -= lineHeight
    }

    const bytes = await pdf.save()
    return conn.sendMessage(m.chat, {
      document: Buffer.from(bytes),
      mimetype: 'application/pdf',
      fileName: 'documento.pdf',
      caption: `📄 _PDF generado (${pdf.getPageCount()} página(s))._`
    }, { quoted: m })
  }

  if (cmd === 'img2pdf' || cmd === 'imagenpdf') {
    const src = /^image\//.test(m.mimetype || '') ? m : /^image\//.test(m.quoted?.mimetype || '') ? m.quoted : null
    if (!src) return m.reply(`_Manda o responde a una imagen con *${usedPrefix + command}* para convertirla a PDF._ 📄`)
    await m.espera('📄')
    const raw = await src.download()
    const png = await sharp(raw).png().toBuffer()
    const pdf = await PDFDocument.create()
    const img = await pdf.embedPng(png)
    const page = pdf.addPage([img.width, img.height])
    page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height })
    const bytes = await pdf.save()
    return conn.sendMessage(m.chat, {
      document: Buffer.from(bytes),
      mimetype: 'application/pdf',
      fileName: 'imagen.pdf'
    }, { quoted: m })
  }

  if (cmd === 'pdfinfo') {
    const q = m.quoted?.mtype === 'documentMessage' ? m.quoted : m.mtype === 'documentMessage' ? m : null
    if (!q || !/pdf/i.test(q.mimetype || q.msg?.fileName || '')) {
      return m.reply(`_Responde a un archivo PDF con *${usedPrefix + command}* para ver su información._ 📄`)
    }
    await m.espera('📄')
    const buf = await q.download()
    const pdf = await PDFDocument.load(buf, { ignoreEncryption: true })
    return m.reply(
      `📄 *Información del PDF:*\n` +
      `- _Páginas:_ *${pdf.getPageCount()}*\n` +
      `- _Título:_ *${pdf.getTitle() || 'Sin título'}*\n` +
      `- _Autor:_ *${pdf.getAuthor() || 'Desconocido'}*\n` +
      `- _Tamaño:_ *${(buf.length / 1024).toFixed(1)} KB*`
    )
  }
}

handler.command = ['textopdf', 'text2pdf', 'img2pdf', 'imagenpdf', 'pdfinfo']

export default handler
