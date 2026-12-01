# Genera los SVG sueltos de "Más" (carpeta iconos-mas/) y el bloque MASICO dentro de src/app.html.
import re, json, os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def defs(p):
    return (f'<defs>'
    f'<linearGradient id="{p}w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#b9d9f1"/></linearGradient>'
    f'<linearGradient id="{p}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b7fd6"/><stop offset="1" stop-color="#0b3f86"/></linearGradient>'
    f'<linearGradient id="{p}t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#46dbe0"/><stop offset="1" stop-color="#0c8aa0"/></linearGradient>'
    f'<linearGradient id="{p}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#c9d6e3"/><stop offset=".55" stop-color="#e9f0f7"/><stop offset="1" stop-color="#7f93a8"/></linearGradient>'
    f'<linearGradient id="{p}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".75"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient>'
    f'</defs>')
def W(p): return f'url(#{p}w)'
def B(p): return f'url(#{p}b)'
def T(p): return f'url(#{p}t)'
def M(p): return f'url(#{p}m)'
def G(p): return f'url(#{p}g)'
I={}
def esc():
    p='e'
    return (defs(p)+
    f'<polygon points="6,28 32,40 32,45 6,33" fill="#8fbde3"/><polygon points="58,28 32,40 32,45 58,33" fill="#5f9bd0"/>'
    f'<path d="M17 36v9c0 5 29 5 30 0v-9l-15 7z" fill="{B(p)}"/>'
    f'<polygon points="32,14 58,28 32,42 6,28" fill="{W(p)}"/>'
    f'<polygon points="32,14 45,21 32,28 19,21" fill="{G(p)}" opacity=".9"/>'
    f'<path d="M52 30v14" stroke="{T(p)}" stroke-width="2.6" stroke-linecap="round"/><circle cx="52" cy="46" r="3.4" fill="{T(p)}"/>'
    f'<circle cx="32" cy="28" r="2.2" fill="{B(p)}"/>')
def cal():
    p='c'
    chk=lambda x,y: f'<rect x="{x}" y="{y}" width="9" height="9" rx="2.5" fill="#e3f1fb"/><path d="M{x+2} {y+4.6}l2.2 2.2 3.8-4.6" fill="none" stroke="{T(p)}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'
    return (defs(p)+
    f'<rect x="14" y="10" width="42" height="42" rx="7" fill="#8fbde3" transform="rotate(7 35 31)"/>'
    f'<rect x="9" y="12" width="46" height="44" rx="8" fill="{W(p)}"/>'
    f'<path d="M9 20a8 8 0 0 1 8-8h30a8 8 0 0 1 8 8v6H9z" fill="{B(p)}"/>'
    f'<rect x="19" y="7" width="5" height="11" rx="2.5" fill="{T(p)}"/><rect x="40" y="7" width="5" height="11" rx="2.5" fill="{T(p)}"/>'
    +chk(16,32)+chk(30,32)+chk(16,44)+
    f'<rect x="30" y="44" width="9" height="9" rx="2.5" fill="#e3f1fb"/><rect x="42" y="34" width="8" height="3" rx="1.5" fill="#9cc6e8"/><rect x="42" y="46" width="8" height="3" rx="1.5" fill="#9cc6e8"/>')
def calc():
    p='k'
    keys=''.join(f'<rect x="{x}" y="{y}" width="8" height="7" rx="2.4" fill="{W(p)}"/>' for x in (19,28,37) for y in (31,40))
    return (defs(p)+
    f'<rect x="13" y="9" width="38" height="48" rx="8" fill="#0a3472"/><rect x="13" y="6" width="38" height="48" rx="8" fill="{B(p)}"/>'
    f'<rect x="13" y="6" width="38" height="20" rx="8" fill="{G(p)}" opacity=".35"/>'
    f'<rect x="19" y="12" width="26" height="12" rx="3.5" fill="#d9f6f8"/><path d="M23 20h8M23 16.5h14" stroke="{T(p)}" stroke-width="2" stroke-linecap="round"/>'
    +keys+
    f'<rect x="37" y="40" width="8" height="7" rx="2.4" fill="{T(p)}"/><rect x="19" y="49" width="26" height="0" fill="none"/>'
    f'<rect x="37" y="31" width="8" height="7" rx="2.4" fill="{T(p)}"/>')
def res():
    p='r'
    return (defs(p)+
    f'<rect x="5" y="38" width="40" height="19" rx="6" fill="#8fbde3"/><rect x="5" y="35" width="40" height="19" rx="6" fill="{W(p)}"/>'
    f'<rect x="10" y="42" width="20" height="4" rx="2" fill="{B(p)}"/><circle cx="37" cy="44.5" r="3" fill="{T(p)}"/><rect x="10" y="49" width="12" height="2" rx="1" fill="#9cc6e8"/>'
    f'<path d="M34 34a8 8 0 0 1-.6-16A11 11 0 0 1 54.600 20.500 7.500 7.500 0 0 1 54 34z" fill="#0a6f86" transform="translate(0 2.5)"/>'
    f'<path d="M34 34a8 8 0 0 1-.6-16A11 11 0 0 1 54.600 20.500 7.500 7.500 0 0 1 54 34z" fill="{T(p)}"/>'
    f'<path d="M44 29V19m0 0l-4 4m4-4l4 4" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>')
def seg():
    p='s'
    sh='M32 5l22 8v17c0 14-10 23-22 29C20 53 10 44 10 30V13z'
    return (defs(p)+
    f'<path d="{sh}" fill="#08596b" transform="translate(0 3)"/><path d="{sh}" fill="{T(p)}"/>'
    f'<path d="M32 5l22 8v17c0 14-10 23-22 29z" fill="#0a7f94" opacity=".35"/>'
    f'<path d="M32 9l18 6.500V30c0 11-8 18.500-18 24C22 48.500 14 41 14 30V15.500z" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.6"/>'
    f'<path d="M26 20h12v8h8v12H38v8H26v-8h-8V28h8z" transform="translate(0 -3) scale(1)" fill="#06505f" opacity=".35"/>'
    f'<path d="M27 17h10v9h9v10h-9v9H27v-9h-9V26h9z" fill="{W(p)}" transform="translate(0 0)"/>')
def nor():
    p='n'
    return (defs(p)+
    f'<path d="M32 21C24 16 14 16 5 19v34c9-3 19-3 27 2 8-5 18-5 27-2V19c-9-3-19-3-27 2z" fill="{B(p)}"/>'
    f'<path d="M32 17C24 12 15 12 8 15v35c8-2.500 17-2.500 24 2z" fill="{W(p)}"/>'
    f'<path d="M32 17c8-5 17-5 24-2v35c-7-4.500-16-4.500-24-2z" fill="#d3e6f5"/>'
    f'<path d="M13 22c5-1.500 11-.5 15 2M13 29c5-1.500 11-.5 15 2M13 36c5-1.500 11-.5 15 2" stroke="#7fb0da" stroke-width="2.200" fill="none" stroke-linecap="round"/>'
    f'<path d="M36 24c4-2 9-3 13-2M36 30c4-2 7-2.500 8-2.500" stroke="#9cc6e8" stroke-width="2.200" fill="none" stroke-linecap="round"/>'
    f'<circle cx="45" cy="40" r="6.500" fill="{T(p)}"/><path d="M42 40l2.200 2.200 4-4.500" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>'
    f'<path d="M32 17v35" stroke="#7fb0da" stroke-width="1.200"/>')
def nube():
    p='d'
    cl='M20 44a11 11 0 0 1-1.500-21.900A15 15 0 0 1 47.500 24 10.500 10.500 0 0 1 46 44z'
    return (defs(p)+
    f'<path d="{cl}" fill="#8fbde3" transform="translate(0 4)"/><path d="{cl}" fill="{W(p)}"/>'
    f'<path d="M20 44a11 11 0 0 1-1.500-21.900A15 15 0 0 1 33 12v32z" fill="{G(p)}" opacity=".5"/>'
    f'<path d="M33 22v14m0 0l-6-6m6 6l6-6" fill="none" stroke="{T(p)}" stroke-width="4.200" stroke-linecap="round" stroke-linejoin="round"/>'
    f'<rect x="19" y="50" width="28" height="6" rx="3" fill="{B(p)}"/><rect x="39" y="51.500" width="5" height="3" rx="1.500" fill="#46dbe0"/>')
def gui():
    p='g'
    return (defs(p)+
    f'<rect x="12" y="10" width="38" height="48" rx="6" fill="#0a3472"/>'
    f'<rect x="13" y="7" width="38" height="48" rx="6" fill="{B(p)}"/>'
    f'<path d="M13 13a6 6 0 0 1 6-6h4v48h-4a6 6 0 0 1-6-6z" fill="#0b3f86"/>'
    f'<rect x="45" y="9" width="6" height="44" rx="2" fill="#e3f1fb" opacity=".0"/>'
    f'<circle cx="34" cy="26" r="11" fill="{W(p)}"/><circle cx="34" cy="21.500" r="2.600" fill="{T(p)}"/><rect x="31.500" y="25.500" width="5" height="10" rx="2.500" fill="{T(p)}"/>'
    f'<rect x="26" y="42" width="20" height="3.200" rx="1.600" fill="#fff" opacity=".85"/><rect x="26" y="48" width="13" height="3.200" rx="1.600" fill="#fff" opacity=".55"/>'
    f'<path d="M13 55h38v1.500a3 3 0 0 1-3 3H19a6 6 0 0 1-6-4.500z" fill="#d3e6f5"/>')
def blq():
    p='l'
    return (defs(p)+
    f'<path d="M20 30V21a12 12 0 0 1 24 0v9" fill="none" stroke="#5b7088" stroke-width="7.500" stroke-linecap="round"/>'
    f'<path d="M20 30V21a12 12 0 0 1 24 0v9" fill="none" stroke="{M(p)}" stroke-width="5.500" stroke-linecap="round"/>'
    f'<rect x="12" y="32" width="40" height="26" rx="8" fill="#3c5873"/><rect x="12" y="29" width="40" height="26" rx="8" fill="{M(p)}"/>'
    f'<rect x="12" y="29" width="40" height="13" rx="8" fill="{G(p)}" opacity=".55"/>'
    f'<circle cx="32" cy="40" r="4.800" fill="{B(p)}"/><path d="M32 43l-2.400 7h4.800z" fill="{B(p)}"/>'
    f'<circle cx="32" cy="40" r="1.800" fill="#46dbe0"/>')
ICONS={'escuelas':('esc',esc),'esquema':('cal',cal),'calculadora':('calc',calc),'respaldos':('res',res),'seguridad':('seg',seg),'normativas':('nor',nor),'biblioteca':('nube',nube),'guia-vacunas':('gui',gui),'bloquear':('blq',blq)}
os.makedirs(ROOT+'/iconos-mas',exist_ok=True)
js={}
for name,(k,f) in ICONS.items():
    body=f()
    open(f'{ROOT}/iconos-mas/icono-{name}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="256" height="256">{body}</svg>\n')
    js[k]=body
# logo
p='z'
logo=(defs(p)+f'<rect width="64" height="64" rx="16" fill="url(#zb)"/><path d="M0 46L16 24 30 46z" fill="#5aa6df"/><path d="M14 46L34 16 56 46z" fill="#a9dcf5"/><path d="M34 16L56 46H42z" fill="#6fb8e6"/><path d="M0 50Q22 40 42 50T64 48V64H0z" fill="#0b3f86"/><circle cx="48" cy="16" r="5" fill="#ffd45e"/><path d="M32 53v-7m-3.500 3.500h7" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/>')
open(ROOT+'/iconos-mas/logo-vacunatorio.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="256" height="256">{logo}</svg>\n')
blk='/*MASICO*/const MASICO='+json.dumps(js,ensure_ascii=False)+';/*FINMASICO*/'
path=ROOT+'/src/app.html'; s=open(path).read()
if '/*MASICO*/' in s: s=re.sub(r'/\*MASICO\*/.*?/\*FINMASICO\*/',lambda m:blk,s,flags=re.S)
else: s=s.replace('function tilePaisImg(',blk+'\nfunction tilePaisImg(',1)
open(path,'w').write(s)
print('ok')
