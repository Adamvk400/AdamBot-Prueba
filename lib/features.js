import { normalizeJid } from './helpers/jid.js'

export const botCallado = (sock, jid) =>
global.db?.data?.chats?.[jid]?.bot === false ||
Boolean(global.db?.data?.settings?.[normalizeJid(sock.user?.id)]?.self)

export const chatFeatures = [
'bot',
'antilink',
'antiporno',
'antispam',
'antipalabras',
'antiflood',
'antirepetidos',
'antimalicioso',
'autolevelup',
'xpactivo',
'anuncionivel',
'welcome',
'modoadmin',
'detect',
'antidelete',
'reaction',
'gifs',
'simi',
'nsfw'
]

export const botFeatures = [
'autoread',
'self',
'antiprivate',
'anticall'
]

export const featureAliases = {
onlyadmin: 'modoadmin',
modohorny: 'nsfw',
nivelup: 'autolevelup',
delete: 'antidelete',
gif: 'gifs',
badwords: 'antipalabras',
groserias: 'antipalabras',
flood: 'antiflood',
repetidos: 'antirepetidos',
malicioso: 'antimalicioso',
antilinkmalo: 'antimalicioso',
xp: 'xpactivo',
levelmsg: 'anuncionivel'
}

export const featureMenu = [
['bot', 'bot'],
['antilink', 'antilink'],
['antiporno', 'antiporno'],
['antispam', 'antispam'],
['antipalabras', 'antipalabras'],
['antiflood', 'antiflood'],
['antirepetidos', 'antirepetidos'],
['antimalicioso', 'antimalicioso'],
['antidelete', 'antidelete'],
['autolevelup', 'autolevelup'],
['xpactivo', 'xpactivo'],
['anuncionivel', 'anuncionivel'],
['modoadmin', 'onlyadmin'],
['detect', 'detect'],
['reaction', 'reaction'],
['gifs', 'gifs'],
['simi', 'simi'],
['welcome', 'welcome'],
['nsfw', 'nsfw'],
['antiprivate', 'antiprivate'],
['anticall', 'anticall'],
['autoread', 'autoread'],
['self', 'self']
]
