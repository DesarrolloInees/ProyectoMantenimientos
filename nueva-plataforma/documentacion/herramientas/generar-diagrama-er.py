"""
Genera documentacion/diagrama-entidad-relacion.drawio (draw.io / diagrams.net) leyendo information_schema de la base
local inees_mantenimientos.

- Una tabla nativa de draw.io por cada tabla de la base (cada columna es una fila: se puede mover, editar y conectar).
- Relaciones en notación pata de gallo desde la columna FK hasta la PK: línea continua = llave foránea declarada;
  punteada = relación por convención de nombres (la columna existe pero la base no tiene la FK).
- Las tablas se agrupan en los mismos 6 dominios de 06-base-de-datos.md, cada uno en una zona de color.
- Página 1: modelo completo. Páginas 2–7: un dominio cada una, con las tablas de otros dominios que referencia (en gris).

Uso (desde nueva-plataforma/documentacion):
    python herramientas/generar-diagrama-er.py [ruta\\a\\mariadb.exe]
Por defecto usa el cliente de la MariaDB portable (C:\\Users\\<usuario>\\inees-local\\mariadb-*\\bin\\mariadb.exe), root sin clave.
"""
import glob
import html
import os
import re
import subprocess
import sys
from collections import defaultdict
from datetime import date

BD = 'inees_mantenimientos'
AQUI = os.path.dirname(os.path.abspath(__file__))
SALIDA = os.path.join(os.path.dirname(AQUI), 'diagrama-entidad-relacion.drawio')

# ------------------------------------------------------------------ marca inees.com.co
NOCHE, NUBE, VERDE, VERDE_AUTO = '#072942', '#0B5591', '#2D7F3E', '#4BA844'
TINTA, MUT, LINEA, LINEA2, FONDO = '#0F1F2C', '#5C6976', '#E0E6EC', '#C7D0D9', '#F2F5F8'
FUENTE = 'fontFamily=Archivo;fontSource=https%3A%2F%2Ffonts.googleapis.com%2Fcss%3Ffamily%3DArchivo;'

# ------------------------------------------------------------------ dominios (mismos de 06-base-de-datos.md)
# Cada dominio: color de zona (relleno, borde) y columnas de tablas, de izquierda a derecha y de arriba abajo.
DOMINIOS = {
    'Usuarios, seguridad y configuración': (('#F3F6F9', '#9FB6C9'), [
        ['rutas', 'rol_permisos', 'tipousuario', 'parametros'],
        ['usuarios', 'login', 'password_reset'],
    ]),
    'Costos': (('#F5F2F8', '#B7A6CC'), [
        ['costos_operativos', 'gastos_administrativos'],
    ]),
    'Técnicos y control en campo': (('#EEF5FA', '#8FBBD8'), [
        ['tecnico', 'turno_tecnico', 'facturas_parqueadero'],
        ['registro_horas_extra', 'evidencia_horas_extra', 'estados_aprobacion_he', 'monitoreo_motorizados_live'],
    ]),
    'Repuestos, inventario y remisiones': (('#FBF4EC', '#DFA970'), [
        ['inventario_tecnico', 'control_remisiones', 'estados_remision', 'control_devolucion_repuestos'],
        ['repuesto', 'solicitudes_inventario', 'solicitud_inventario_detalle'],
        ['instalaciones_desinstalaciones'],
    ]),
    'Operación: clientes, puntos y máquinas': (('#EEF3F9', '#7FA6CC'), [
        ['delegacion', 'municipio', 'modalidad_operativa', 'cliente'],
        ['punto'],
        ['maquina', 'tipo_maquina', 'estado_maquina'],
    ]),
    'Servicios (órdenes)': (('#EFF7F0', '#9CCFA6'), [
        ['calificacion_servicio', 'tipo_mantenimiento', 'tarifa', 'dias_festivos'],
        ['ordenes_servicio'],
        ['ordenes_servicio_complemento', 'orden_servicio_flujo', 'evidencia_servicio', 'orden_servicio_novedad', 'tipo_novedad', 'orden_servicio_repuesto'],
    ]),
}
# Disposición de las zonas en el modelo completo: dos filas.
FILAS = [
    ['Usuarios, seguridad y configuración', 'Costos', 'Técnicos y control en campo', 'Repuestos, inventario y remisiones'],
    ['Operación: clientes, puntos y máquinas', 'Servicios (órdenes)'],
]

# Relaciones por convención (la columna existe, la FK no está declarada en la base).
IMPLICITAS = [
    ('control_devolucion_repuestos', 'id_tecnico', 'tecnico', 'id_tecnico'),
    ('control_devolucion_repuestos', 'id_orden_servicio', 'ordenes_servicio', 'id_ordenes_servicio'),
    ('control_devolucion_repuestos', 'id_repuesto', 'repuesto', 'id_repuesto'),
    ('instalaciones_desinstalaciones', 'id_cliente_origen', 'cliente', 'id_cliente'),
    ('instalaciones_desinstalaciones', 'id_punto_origen', 'punto', 'id_punto'),
    ('instalaciones_desinstalaciones', 'id_cliente_destino', 'cliente', 'id_cliente'),
    ('instalaciones_desinstalaciones', 'id_punto_destino', 'punto', 'id_punto'),
    ('solicitud_inventario_detalle', 'id_repuesto', 'repuesto', 'id_repuesto'),
    ('solicitudes_inventario', 'id_usuario', 'usuarios', 'usuario_id'),
]

# ------------------------------------------------------------------ medidas
ANCHO, CLAVE, TIPO = 300, 34, 96
CAB, FILA = 30, 20
GAP_X, GAP_Y = 90, 44
PAD, PAD_TOP = 28, 58
GAP_ZONA, GAP_FILA = 70, 90


def cliente_mariadb():
    if len(sys.argv) > 1:
        return sys.argv[1]
    for p in glob.glob(os.path.expanduser(r'~\inees-local\mariadb-*\bin\mariadb.exe')):
        return p
    return 'mariadb'


def consulta(sql):
    r = subprocess.run([cliente_mariadb(), '-u', 'root', '-N', '-B', '-e', sql], capture_output=True, check=True)
    return [l.split('\t') for l in r.stdout.decode('utf-8').splitlines() if l]


def leer_esquema():
    cols = defaultdict(list)
    for t, c, ty, k, nul in consulta(
            f"SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, COLUMN_KEY, IS_NULLABLE FROM information_schema.COLUMNS "
            f"WHERE TABLE_SCHEMA='{BD}' ORDER BY TABLE_NAME, ORDINAL_POSITION"):
        cols[t].append({'nombre': c, 'tipo': ty, 'clave': k, 'nulo': nul == 'YES'})
    fks = [tuple(f) for f in consulta(
        f"SELECT TABLE_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME FROM information_schema.KEY_COLUMN_USAGE "
        f"WHERE TABLE_SCHEMA='{BD}' AND REFERENCED_TABLE_NAME IS NOT NULL ORDER BY 1, 2")]
    return cols, fks


def tipo_corto(t):
    t = t.replace(' unsigned', ' uns.')
    m = re.match(r"(enum|set)\((.*)\)", t)
    if m:
        vals = [v.strip("'") for v in m.group(2).split("','")]
        t = f"{m.group(1)}({len(vals)})"
    return t if len(t) <= 16 else t[:15] + '…'


def ident(*partes):
    return '_'.join(re.sub(r'[^A-Za-z0-9]', '', p) for p in partes)


class Pagina:
    def __init__(self, nombre):
        self.nombre = nombre
        self.zonas = []           # fondo: zonas de color
        self.aristas_zonas = []   # muestras de línea de la leyenda
        self.aristas = []         # en medio: las líneas pasan por encima de las zonas y por debajo de las tablas
        self.celdas = []          # encima: tablas, títulos y leyenda
        self.n = 0

    def nuevo(self, prefijo):
        self.n += 1
        return f'{prefijo}{self.n}'

    def xml(self):
        cuerpo = '\n'.join(self.zonas + self.aristas_zonas + self.aristas + self.celdas)
        return (f'<diagram id="{ident(self.nombre)}" name="{html.escape(self.nombre)}"><mxGraphModel dx="1600" dy="900" grid="1" gridSize="10" '
                f'guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="0" pageScale="1" math="0" shadow="0"><root>'
                f'<mxCell id="0"/><mxCell id="1" parent="0"/>\n{cuerpo}\n</root></mxGraphModel></diagram>')


def dibujar_tabla(pg, cols, fk_por_tabla, nombre, x, y, externa=False):
    """Tabla nativa de draw.io. Devuelve ({columna: id de la fila}, alto) para conectar relaciones."""
    filas = cols[nombre]
    fks_de = fk_por_tabla.get(nombre, set())
    tid = ident('t', nombre, str(pg.n))
    pg.n += 1
    cab_fill, cab_font, borde = (LINEA2, TINTA, LINEA2) if externa else (NOCHE, '#FFFFFF', NOCHE)
    alto = CAB + FILA * len(filas)
    pg.celdas.append(
        f'<mxCell id="{tid}" value="{html.escape(nombre)}" style="shape=table;startSize={CAB};container=1;collapsible=1;childLayout=tableLayout;'
        f'fixedRows=1;rowLines=0;fontStyle=1;align=center;resizeLast=1;html=1;fillColor={cab_fill};fontColor={cab_font};strokeColor={borde};'
        f'swimlaneFillColor=#FFFFFF;fontSize=13;rounded=1;arcSize=4;{FUENTE}" vertex="1" parent="1">'
        f'<mxGeometry x="{x}" y="{y}" width="{ANCHO}" height="{alto}" as="geometry"/></mxCell>')
    ids = {}
    for i, c in enumerate(filas):
        rid = f'{tid}_{i}'
        ids[c['nombre']] = rid
        es_pk, es_fk, es_uq = c['clave'] == 'PRI', c['nombre'] in fks_de, c['clave'] == 'UNI'
        marca = ' '.join(m for m, si in (('PK', es_pk), ('FK', es_fk), ('UQ', es_uq)) if si)
        color_marca = VERDE if es_pk else NUBE if es_fk else MUT
        estilo_nombre = 5 if es_pk else 0          # PK: negrita + subrayado
        color_nombre = NUBE if es_fk and not es_pk else TINTA
        fondo = '#F7F9FB' if i % 2 else 'none'
        nulo = '' if c['nulo'] or es_pk else ' ·'
        pg.celdas.append(
            f'<mxCell id="{rid}" value="" style="shape=tableRow;horizontal=0;startSize=0;swimlaneHead=0;swimlaneBody=0;fillColor={fondo};'
            f'collapsible=0;dropTarget=0;points=[[0,0.5],[1,0.5]];portConstraint=eastwest;top=0;left=0;right=0;bottom=0;strokeColor=none;" '
            f'vertex="1" parent="{tid}"><mxGeometry y="{CAB + FILA * i}" width="{ANCHO}" height="{FILA}" as="geometry"/></mxCell>')
        pg.celdas.append(
            f'<mxCell id="{rid}_k" value="{marca}" style="shape=partialRectangle;connectable=0;fillColor=none;top=0;left=0;bottom=0;right=0;'
            f'fontStyle=1;overflow=hidden;whiteSpace=wrap;html=1;fontSize=9;fontColor={color_marca};{FUENTE}" vertex="1" parent="{rid}">'
            f'<mxGeometry width="{CLAVE}" height="{FILA}" as="geometry"><mxRectangle width="{CLAVE}" height="{FILA}" as="alternateBounds"/></mxGeometry></mxCell>')
        pg.celdas.append(
            f'<mxCell id="{rid}_n" value="{html.escape(c["nombre"])}" style="shape=partialRectangle;connectable=0;fillColor=none;top=0;left=0;bottom=0;'
            f'right=0;align=left;spacingLeft=4;fontStyle={estilo_nombre};overflow=hidden;whiteSpace=wrap;html=1;fontSize=11;fontColor={color_nombre};{FUENTE}" '
            f'vertex="1" parent="{rid}"><mxGeometry x="{CLAVE}" width="{ANCHO - CLAVE - TIPO}" height="{FILA}" as="geometry">'
            f'<mxRectangle width="{ANCHO - CLAVE - TIPO}" height="{FILA}" as="alternateBounds"/></mxGeometry></mxCell>')
        pg.celdas.append(
            f'<mxCell id="{rid}_t" value="{html.escape(tipo_corto(c["tipo"]) + nulo)}" style="shape=partialRectangle;connectable=0;fillColor=none;'
            f'top=0;left=0;bottom=0;right=0;align=right;spacingRight=8;overflow=hidden;whiteSpace=wrap;html=1;fontSize=10;fontColor={MUT};{FUENTE}" '
            f'vertex="1" parent="{rid}"><mxGeometry x="{ANCHO - TIPO}" width="{TIPO}" height="{FILA}" as="geometry">'
            f'<mxRectangle width="{TIPO}" height="{FILA}" as="alternateBounds"/></mxGeometry></mxCell>')
    return ids, alto


def zona(pg, titulo, colores, x, y, w, h, n_tablas):
    relleno, borde = colores
    zid = pg.nuevo('z')
    pg.zonas.append(
        f'<mxCell id="{zid}" value="{html.escape(titulo)}&lt;br&gt;&lt;span style=&quot;font-size:11px;font-weight:normal;color:{MUT}&quot;&gt;'
        f'{n_tablas} tablas&lt;/span&gt;" style="rounded=1;arcSize=2;whiteSpace=wrap;html=1;fillColor={relleno};strokeColor={borde};'
        f'verticalAlign=top;align=left;spacingLeft=16;spacingTop=10;fontSize=17;fontStyle=1;fontColor={NOCHE};dashed=0;{FUENTE}" '
        f'vertex="1" parent="1"><mxGeometry x="{x}" y="{y}" width="{w}" height="{h}" as="geometry"/></mxCell>')


def relacion(pg, origen, destino, nulo, unica, implicita):
    """Pata de gallo: muchos (o uno si la FK es única) del lado FK; uno (o cero o uno si admite nulos) del lado PK."""
    inicio = 'ERzeroToOne' if unica else 'ERzeroToMany'
    fin = 'ERzeroToOne' if nulo else 'ERmandOne'
    color, guion = ('#7D8A97', 'dashed=1;dashPattern=6 4;') if implicita else (NUBE, '')
    pg.aristas.append(
        f'<mxCell id="{pg.nuevo("e")}" style="edgeStyle=entityRelationEdgeStyle;html=1;rounded=1;startArrow={inicio};endArrow={fin};'
        f'startFill=0;endFill=0;strokeColor={color};strokeWidth=1.3;startSize=9;endSize=9;{guion}" edge="1" parent="1" '
        f'source="{origen}" target="{destino}"><mxGeometry relative="1" as="geometry"/></mxCell>')


def leyenda_y_titulo(pg, x, y, ancho_total, titulo, subtitulo):
    pg.celdas.append(
        f'<mxCell id="{pg.nuevo("tt")}" value="&lt;b style=&quot;font-size:26px;color:{NOCHE}&quot;&gt;{html.escape(titulo)}&lt;/b&gt;'
        f'&lt;br&gt;&lt;span style=&quot;font-size:13px;color:{MUT}&quot;&gt;{html.escape(subtitulo)}&lt;/span&gt;" '
        f'style="text;html=1;align=left;verticalAlign=top;whiteSpace=wrap;{FUENTE}" vertex="1" parent="1">'
        f'<mxGeometry x="{x}" y="{y}" width="{ancho_total - 560}" height="70" as="geometry"/></mxCell>')
    # franjas de la marca
    for i, (c, o) in enumerate(((VERDE_AUTO, 100), (NUBE, 100), (NUBE, 45))):
        pg.celdas.append(
            f'<mxCell id="{pg.nuevo("fr")}" value="" style="shape=parallelogram;perimeter=parallelogramPerimeter;html=1;fixedSize=1;size=10;'
            f'fillColor={c};strokeColor=none;opacity={o};" vertex="1" parent="1"><mxGeometry x="{x - 52 + i * 13}" y="{y + 6}" width="18" height="26" as="geometry"/></mxCell>')
    lx = x + ancho_total - 540
    filas = [
        ('PK', VERDE, 'llave primaria (subrayada)'), ('FK', NUBE, 'llave foránea (nombre en azul)'), ('UQ', MUT, 'valor único'),
        ('·', MUT, 'después del tipo: no admite NULL'),
    ]
    texto = ''.join(f'&lt;b style=&quot;color:{c}&quot;&gt;{k}&lt;/b&gt; {html.escape(d)}&lt;br&gt;' for k, c, d in filas)
    pg.celdas.append(
        f'<mxCell id="{pg.nuevo("lg")}" value="&lt;b&gt;Cómo leerlo&lt;/b&gt;&lt;br&gt;{texto}" style="rounded=1;arcSize=6;whiteSpace=wrap;html=1;'
        f'fillColor=#FFFFFF;strokeColor={LINEA2};align=left;verticalAlign=top;spacingLeft=14;spacingTop=8;fontSize=11;fontColor={TINTA};{FUENTE}" '
        f'vertex="1" parent="1"><mxGeometry x="{lx}" y="{y - 6}" width="250" height="104" as="geometry"/></mxCell>')
    # muestras de línea
    mx = lx + 262
    muestras = [('ERzeroToMany', 'ERmandOne', NUBE, '', 'muchos → uno (FK obligatoria)'),
                ('ERzeroToMany', 'ERzeroToOne', NUBE, '', 'muchos → cero o uno (FK con NULL)'),
                ('ERzeroToMany', 'ERmandOne', '#7D8A97', 'dashed=1;dashPattern=6 4;', 'por convención: sin FK en la base')]
    for i, (a, b, color, guion, texto) in enumerate(muestras):
        yy = y + 8 + i * 30
        pg.aristas_zonas.append(
            f'<mxCell id="{pg.nuevo("ml")}" style="html=1;startArrow={a};endArrow={b};startFill=0;endFill=0;strokeColor={color};strokeWidth=1.3;'
            f'startSize=9;endSize=9;{guion}" edge="1" parent="1"><mxGeometry relative="1" as="geometry"><mxPoint x="{mx}" y="{yy}" as="sourcePoint"/>'
            f'<mxPoint x="{mx + 70}" y="{yy}" as="targetPoint"/></mxGeometry></mxCell>')
        pg.celdas.append(
            f'<mxCell id="{pg.nuevo("mt")}" value="{html.escape(texto)}" style="text;html=1;align=left;verticalAlign=middle;fontSize=11;fontColor={TINTA};{FUENTE}" '
            f'vertex="1" parent="1"><mxGeometry x="{mx + 80}" y="{yy - 10}" width="200" height="20" as="geometry"/></mxCell>')


def medir_dominio(cols, columnas):
    alturas = [sum(CAB + FILA * len(cols[t]) for t in col) + GAP_Y * (len(col) - 1) for col in columnas]
    w = len(columnas) * ANCHO + (len(columnas) - 1) * GAP_X + 2 * PAD
    h = max(alturas) + PAD_TOP + PAD
    return w, h


def colocar_dominio(pg, cols, fk_por_tabla, nombre, x, y, h_zona=None):
    colores, columnas = DOMINIOS[nombre]
    w, h = medir_dominio(cols, columnas)
    h = h_zona or h
    zona(pg, nombre, colores, x, y, w, h, sum(len(c) for c in columnas))
    filas = {}
    for i, col in enumerate(columnas):
        cx, cy = x + PAD + i * (ANCHO + GAP_X), y + PAD_TOP
        for t in col:
            ids, alto = dibujar_tabla(pg, cols, fk_por_tabla, t, cx, cy)
            filas[t] = ids
            cy += alto + GAP_Y
    return filas, w, h


def conectar(pg, cols, fks, filas):
    nulos = {(t, c['nombre']): c['nulo'] for t, cs in cols.items() for c in cs}
    # una FK es «uno a uno» si es UNIQUE o si es la PK completa (no parte de una PK compuesta)
    n_pk = {t: sum(c['clave'] == 'PRI' for c in cs) for t, cs in cols.items()}
    unicas = {(t, c['nombre']) for t, cs in cols.items() for c in cs if c['clave'] == 'UNI' or (c['clave'] == 'PRI' and n_pk[t] == 1)}
    for lista, implicita in ((fks, False), (IMPLICITAS, True)):
        for t, c, rt, rc in lista:
            if t in filas and rt in filas and c in filas[t] and rc in filas[rt]:
                relacion(pg, filas[t][c], filas[rt][rc], nulos[(t, c)], (t, c) in unicas, implicita)


def pagina_completa(cols, fks, fk_por_tabla):
    pg = Pagina('Modelo completo')
    filas = {}
    y = 140
    ancho_total = 0
    for fila in FILAS:
        x = 0
        h_fila = max(medir_dominio(cols, DOMINIOS[d][1])[1] for d in fila)
        for d in fila:
            f, w, _ = colocar_dominio(pg, cols, fk_por_tabla, d, x, y, h_fila)
            filas.update(f)
            x += w + GAP_ZONA
        ancho_total = max(ancho_total, x - GAP_ZONA)
        y += h_fila + GAP_FILA
    conectar(pg, cols, fks, filas)
    leyenda_y_titulo(pg, 0, 20, ancho_total, 'INEES Mantenimientos · Modelo entidad-relación',
                     f'Base {BD} · {len(cols)} tablas · {len(fks)} llaves foráneas declaradas · {len(IMPLICITAS)} relaciones por convención '
                     f'(punteadas) · generado el {date.today().strftime("%d/%m/%Y")} desde information_schema')
    return pg


def pagina_dominio(cols, fks, fk_por_tabla, nombre):
    """Un dominio con todas sus columnas y, a la derecha, las tablas de otros dominios que referencia o que lo referencian."""
    pg = Pagina(nombre.split(':')[0].split(' (')[0])
    propias = {t for col in DOMINIOS[nombre][1] for t in col}
    filas, w, h = colocar_dominio(pg, cols, fk_por_tabla, nombre, 0, 140)
    rel = [r for r in list(fks) + IMPLICITAS if (r[0] in propias) != (r[2] in propias)]
    externas = sorted({r[2] if r[0] in propias else r[0] for r in rel})
    if externas:
        x, y = w + 120, 140 + PAD_TOP
        pg.celdas.append(
            f'<mxCell id="{pg.nuevo("ex")}" value="Tablas de otros dominios" style="text;html=1;align=left;fontSize=13;fontStyle=1;fontColor={MUT};{FUENTE}" '
            f'vertex="1" parent="1"><mxGeometry x="{x}" y="{140 + 14}" width="260" height="24" as="geometry"/></mxCell>')
        # solo las columnas que participan en las relaciones, para no repetir tablas enteras
        usadas = defaultdict(set)
        for t, c, rt, rc in rel:
            usadas[t if t not in propias else rt].add(c if t not in propias else rc)
        y_col, x_col = y, x
        for t in externas:
            sub = {t: [c for c in cols[t] if c['nombre'] in usadas[t] or c['clave'] == 'PRI']}
            ids, alto = dibujar_tabla(pg, sub, fk_por_tabla, t, x_col, y_col, externa=True)
            filas[t] = ids
            y_col += alto + 30
            if y_col > 140 + h - 120:
                y_col, x_col = y, x_col + ANCHO + 60
        w = x_col + ANCHO
    conectar(pg, cols, [r for r in fks if r[0] in filas and r[2] in filas and (r[0] in propias or r[2] in propias)], filas)
    leyenda_y_titulo(pg, 0, 20, max(w, 1400), nombre, f'{len(propias)} tablas del dominio · en gris, las tablas de otros dominios con las que se relaciona')
    return pg


def main():
    cols, fks = leer_esquema()
    en_dominios = {t for _, columnas in DOMINIOS.values() for col in columnas for t in col}
    faltan = sorted(set(cols) - en_dominios)
    if faltan:
        sys.exit(f'Hay tablas nuevas sin dominio asignado: {faltan}. Agréguelas a DOMINIOS en este script.')
    # columnas FK de cada tabla (declaradas y por convención), para marcarlas «FK»
    fk_por_tabla = defaultdict(set)
    for t, c, _, _ in fks + IMPLICITAS:
        fk_por_tabla[t].add(c)
    paginas = [pagina_completa(cols, fks, fk_por_tabla)]
    paginas += [pagina_dominio(cols, fks, fk_por_tabla, d) for d in DOMINIOS]
    xml = ('<?xml version="1.0" encoding="UTF-8"?>\n<mxfile host="generar-diagrama-er.py" agent="INEES" version="24.0.0">\n'
           + '\n'.join(p.xml() for p in paginas) + '\n</mxfile>\n')
    open(SALIDA, 'w', encoding='utf-8', newline='\n').write(xml)
    print(f'ok: {SALIDA} ({len(paginas)} páginas, {len(cols)} tablas, {len(fks)} FK + {len(IMPLICITAS)} por convención)')


if __name__ == '__main__':
    main()
