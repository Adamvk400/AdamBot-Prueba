// Evaluador matemático seguro (sin eval/Function) + conversor de unidades

function tokenize(expr) {
  const tokens = []
  let i = 0
  while (i < expr.length) {
    const ch = expr[i]
    if (/\s/.test(ch)) { i++; continue }
    if (/[0-9.]/.test(ch)) {
      let num = ''
      while (i < expr.length && /[0-9.]/.test(expr[i])) num += expr[i++]
      if (num.split('.').length > 2) throw new Error('Número inválido')
      tokens.push({ type: 'num', value: Number(num) })
      continue
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let id = ''
      while (i < expr.length && /[a-zA-Z0-9_]/.test(expr[i])) id += expr[i++]
      tokens.push({ type: 'id', value: id.toLowerCase() })
      continue
    }
    if ('+-*/^%()!'.includes(ch)) {
      tokens.push({ type: 'op', value: ch })
      i++
      continue
    }
    throw new Error(`Carácter no soportado: ${ch}`)
  }
  return tokens
}

function factorial(n) {
  if (!Number.isInteger(n) || n < 0 || n > 170) throw new Error('Factorial fuera de rango (0-170)')
  let res = 1
  for (let i = 2; i <= n; i++) res *= i
  return res
}

function evalMath(expr) {
  const tokens = tokenize(expr.replace(/,/g, '.').replace(/×/g, '*').replace(/÷/g, '/'))
  let pos = 0
  const peek = () => tokens[pos]
  const consume = () => tokens[pos++]

  const funcs = {
    sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs,
    sin: x => Math.sin(x), cos: x => Math.cos(x), tan: x => Math.tan(x),
    sind: x => Math.sin((x * Math.PI) / 180), cosd: x => Math.cos((x * Math.PI) / 180), tand: x => Math.tan((x * Math.PI) / 180),
    log: Math.log10, ln: Math.log, log2: Math.log2,
    round: Math.round, floor: Math.floor, ceil: Math.ceil, exp: Math.exp
  }
  const consts = { pi: Math.PI, e: Math.E }

  function parseExpr() {
    let left = parseTerm()
    while (peek()?.type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value
      const right = parseTerm()
      left = op === '+' ? left + right : left - right
    }
    return left
  }

  function parseTerm() {
    let left = parsePower()
    while (peek()?.type === 'op' && (peek().value === '*' || peek().value === '/' || peek().value === '%')) {
      const op = consume().value
      const right = parsePower()
      if (op === '*') left *= right
      else if (op === '/') {
        if (right === 0) throw new Error('División entre cero')
        left /= right
      } else left %= right
    }
    return left
  }

  function parsePower() {
    let base = parseUnary()
    if (peek()?.type === 'op' && peek().value === '^') {
      consume()
      return Math.pow(base, parsePower())
    }
    return base
  }

  function parseUnary() {
    if (peek()?.type === 'op' && peek().value === '-') { consume(); return -parseUnary() }
    if (peek()?.type === 'op' && peek().value === '+') { consume(); return parseUnary() }
    return parsePostfix()
  }

  function parsePostfix() {
    let val = parsePrimary()
    while (peek()?.type === 'op' && peek().value === '!') {
      consume()
      val = factorial(val)
    }
    return val
  }

  function parsePrimary() {
    const t = peek()
    if (!t) throw new Error('Expresión incompleta')
    if (t.type === 'num') { consume(); return t.value }
    if (t.type === 'id') {
      consume()
      if (t.value in consts) return consts[t.value]
      if (t.value in funcs && peek()?.value === '(') {
        consume()
        const arg = parseExpr()
        if (consume()?.value !== ')') throw new Error('Falta paréntesis de cierre')
        return funcs[t.value](arg)
      }
      throw new Error(`Función o constante desconocida: ${t.value}`)
    }
    if (t.type === 'op' && t.value === '(') {
      consume()
      const v = parseExpr()
      if (consume()?.value !== ')') throw new Error('Falta paréntesis de cierre')
      return v
    }
    throw new Error('Sintaxis inválida')
  }

  const res = parseExpr()
  if (pos < tokens.length) throw new Error('Expresión inválida')
  if (!Number.isFinite(res)) throw new Error('Resultado indefinido o infinito')
  return Number(res.toPrecision(12))
}

const unidades = {
  // longitud (base metro)
  mm: { cat: 'len', f: 0.001 }, cm: { cat: 'len', f: 0.01 }, m: { cat: 'len', f: 1 }, km: { cat: 'len', f: 1000 },
  in: { cat: 'len', f: 0.0254 }, ft: { cat: 'len', f: 0.3048 }, mi: { cat: 'len', f: 1609.344 },
  // peso (base gramo)
  mg: { cat: 'mass', f: 0.001 }, g: { cat: 'mass', f: 1 }, kg: { cat: 'mass', f: 1000 }, lb: { cat: 'mass', f: 453.59237 }, oz: { cat: 'mass', f: 28.3495 },
  // datos (base byte)
  b: { cat: 'data', f: 1 }, kb: { cat: 'data', f: 1024 }, mb: { cat: 'data', f: 1024 ** 2 }, gb: { cat: 'data', f: 1024 ** 3 }, tb: { cat: 'data', f: 1024 ** 4 }
}

function convertirUnidad(val, from, to) {
  const f = from.toLowerCase(), t = to.toLowerCase()
  if (['c', 'f', 'k'].includes(f) && ['c', 'f', 'k'].includes(t)) {
    const celsius = f === 'c' ? val : f === 'f' ? (val - 32) * 5 / 9 : val - 273.15
    const out = t === 'c' ? celsius : t === 'f' ? (celsius * 9 / 5) + 32 : celsius + 273.15
    return Number(out.toFixed(4))
  }
  const u1 = unidades[f], u2 = unidades[t]
  if (!u1 || !u2 || u1.cat !== u2.cat) return null
  return Number(((val * u1.f) / u2.f).toPrecision(8))
}

let handler = async (m, { args, text, command, usedPrefix }) => {
  const cmd = command.toLowerCase()

  if (cmd === 'convertir') {
    const match = text.trim().match(/^(-?\d+(?:[.,]\d+)?)\s*([a-z]+)\s+(?:a|to)\s+([a-z]+)$/i)
    if (!match) {
      return m.reply(
        `_Uso: *${usedPrefix}convertir <cantidad> <unidad_origen> a <unidad_destino>*_\n` +
        `_Ej: *${usedPrefix}convertir 10 km a mi*, *${usedPrefix}convertir 30 c a f*, *${usedPrefix}convertir 5 gb a mb*_`
      )
    }
    const val = Number(match[1].replace(',', '.'))
    const res = convertirUnidad(val, match[2], match[3])
    if (res === null) return m.reply('_Unidades incompatibles o no soportadas (m/km/cm/ft/mi, g/kg/lb/oz, b/kb/mb/gb/tb, c/f/k)._')
    return m.reply(`📏 *${val} ${match[2]}* = *${res} ${match[3]}*`)
  }

  const expr = (text || m.quoted?.text || '').trim()
  if (!expr) {
    return m.reply(
      `_Escribe una expresión matemática, ej: *${usedPrefix + command} (25 * 4) + sqrt(144)*_\n` +
      `_Soporta: + - * / ^ % ! sqrt sin cos tan log ln pi e_`
    )
  }

  try {
    const resultado = evalMath(expr)
    return m.reply(`🧮 *Operación:* \`${expr}\`\n✅ *Resultado:* *${resultado}*`)
  } catch (e) {
    return m.reply(`❌ _Error matemático:_ ${e.message}`)
  }
}

handler.command = ['calc', 'calcular', 'calculadora', 'convertir']

export default handler
