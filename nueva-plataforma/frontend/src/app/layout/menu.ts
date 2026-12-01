/**
 * Menús de navegación de oficina por rol (app/partials/navbar_menu.php y navbar_menu_mobile.php).
 * El motorizado (nivel 3) tiene su propio menú lateral: src/app/motorizado/menu-lateral.ts.
 */
export interface ItemMenu {
  ruta?: string;
  texto: string;
  seccion?: boolean; // encabezado de sección dentro del desplegable
}

export interface GrupoMenu {
  texto: string;
  icono: string; // nombre del ícono Lucide (app-icono)
  ruta?: string; // enlace directo (sin desplegable)
  items?: ItemMenu[];
  columnas?: 1 | 2;
  alinearDerecha?: boolean;
}

const INICIO: GrupoMenu = { texto: 'Inicio', icono: 'house', ruta: 'inicio' };

const PROSEGUR: GrupoMenu[] = [INICIO, { texto: 'Servicios PDF', icono: 'file-text', ruta: 'serviciosPdf' }];

const SUPERVISOR: GrupoMenu[] = [
  INICIO,
  {
    texto: 'Gestión',
    icono: 'clipboard-list',
    items: [
      { ruta: 'ordenVer', texto: 'Servicios' },
      { ruta: 'cronometroAdmin', texto: 'Cronometrar servicios' },
      { ruta: 'turnoReportes', texto: 'Reporte de turnos' },
      { ruta: 'repuestoVer', texto: 'Repuestos' },
      { ruta: 'inventarioTecnicoVer', texto: 'Administrar repuestos' },
      { ruta: 'controlRemisionVer', texto: 'Remisiones' }
    ]
  },
  {
    texto: 'Reportes',
    icono: 'chart-column',
    items: [
      { ruta: 'reporteTecnico', texto: 'Reporte técnico' },
      { ruta: 'reporteEjecutivo', texto: 'Reporte ejecutivo' },
      { ruta: 'reporteTiposDia', texto: 'Tipos de servicio por día' },
      { ruta: 'horaExtraAdmin', texto: 'Administrar horas extra' },
      { ruta: 'parqueaderoAdmin', texto: 'Administrar parqueaderos' }
    ]
  },
  {
    texto: 'Herramientas',
    icono: 'wrench',
    alinearDerecha: true,
    items: [
      { ruta: 'ordenDetalleBuscar', texto: 'Buscar servicio' },
      { ruta: 'exportarExcel', texto: 'Exportar general' },
      { ruta: 'ordenReporte', texto: 'Excel de servicios' }
    ]
  }
];

const ADMIN: GrupoMenu[] = [
  INICIO,
  {
    texto: 'Operaciones',
    icono: 'clipboard-list',
    items: [
      { ruta: 'ordenCrear', texto: 'Nuevo servicio' },
      { ruta: 'ordenVer', texto: 'Gestionar servicios' },
      { ruta: 'ordenDetalleBuscar', texto: 'Buscar servicio' },
      { ruta: 'remisionesPendientes', texto: 'Remisiones salteadas' }
    ]
  },
  {
    texto: 'Logística',
    icono: 'boxes',
    items: [
      { ruta: 'inventarioTecnicoVer', texto: 'Inventario de técnicos' },
      { ruta: 'repuestoVer', texto: 'Gestión de repuestos' },
      { ruta: 'controlRemisionVer', texto: 'Administrar remisiones' }
    ]
  },
  {
    texto: 'Motorizados',
    icono: 'bike',
    items: [
      { ruta: 'serviciosPdf', texto: 'Servicios PDF' },
      { ruta: 'rastreoTecnico', texto: 'Rastreo de técnicos' },
      { ruta: 'parqueaderoAdmin', texto: 'Facturas de parqueadero' },
      { ruta: 'horaExtraAdmin', texto: 'Horas extra' },
      { ruta: 'turnoReportes', texto: 'Reporte de turnos' },
      { ruta: 'cronometroAdmin', texto: 'Cronometrar servicios' }
    ]
  },
  {
    texto: 'Programación',
    icono: 'calendar-days',
    items: [
      { ruta: 'programacionCrear', texto: 'Crear programación' },
      { ruta: 'programacionConsolidado', texto: 'Programación consolidada' }
    ]
  },
  {
    texto: 'Transporte',
    icono: 'truck',
    items: [
      { ruta: 'transporteCrear', texto: 'Registrar transporte' },
      { ruta: 'transporteVer', texto: 'Ver transportes' }
    ]
  },
  {
    texto: 'Reportes',
    icono: 'chart-column',
    alinearDerecha: true,
    items: [
      { seccion: true, texto: 'Tablero' },
      { ruta: 'reporteEjecutivo', texto: 'Reporte ejecutivo' },
      { seccion: true, texto: 'Excel' },
      { ruta: 'ordenReporte', texto: 'Servicios por fechas' },
      { ruta: 'exportarExcel', texto: 'Programación' },
      { seccion: true, texto: 'Reportes' },
      { ruta: 'reporteTecnico', texto: 'Técnicos' },
      { ruta: 'reporteTiposDia', texto: 'Tipos de servicio por día' },
      { ruta: 'reporteRepuesto', texto: 'Repuestos' },
      { ruta: 'reporteMaquinas', texto: 'Máquinas' },
      { ruta: 'reporteHistorial', texto: 'Historial por punto' },
      { ruta: 'reporteDevolucion', texto: 'Devoluciones' },
      { ruta: 'reporteTrazabilidad', texto: 'Trazabilidad de repuestos' },
      { ruta: 'reporteTarifas', texto: 'Tarifas' },
      { ruta: 'asistencia', texto: 'Horas de trabajadores' }
    ]
  },
  {
    texto: 'Administración',
    icono: 'settings',
    columnas: 2,
    alinearDerecha: true,
    items: [
      { seccion: true, texto: 'Personas y accesos' },
      { ruta: 'usuarioVer', texto: 'Usuarios y accesos' },
      { ruta: 'tecnicoVer', texto: 'Técnicos' },
      { ruta: 'clienteVer', texto: 'Clientes' },
      { seccion: true, texto: 'Maestros' },
      { ruta: 'maquinaVer', texto: 'Máquinas' },
      { ruta: 'puntoVer', texto: 'Puntos' },
      { ruta: 'tarifaVer', texto: 'Tarifas' },
      { ruta: 'diasFestivosVer', texto: 'Días festivos' },
      { ruta: 'gestionDevolucion', texto: 'Devoluciones de repuestos' },
      { ruta: 'informacionBaseDatos', texto: 'Información de la base de datos' },
      { seccion: true, texto: 'Costos' },
      { ruta: 'costosVer', texto: 'Costos de motorizados' },
      { ruta: 'costosAdministrativosVer', texto: 'Costos administrativos' },
      { seccion: true, texto: 'Tipos' },
      { ruta: 'calificacionServicioVer', texto: 'Calificación' },
      { ruta: 'delegacionVer', texto: 'Delegación' },
      { ruta: 'estadoMaquinaVer', texto: 'Estado de máquina' },
      { ruta: 'tipoMantenimientoVer', texto: 'Mantenimiento' },
      { ruta: 'tipoMaquinaVer', texto: 'Máquina' },
      { ruta: 'modalidadOperativaVer', texto: 'Modalidad operativa' },
      { ruta: 'tipoNovedadVer', texto: 'Novedades' },
      { ruta: 'tipoUsuarioVer', texto: 'Usuario' },
      { seccion: true, texto: 'Importar y cargar' },
      { ruta: 'importarExcel', texto: 'Excel Prosegur' },
      { ruta: 'importarEstadoMaquina', texto: 'Estado de máquinas' },
      { ruta: 'importarMunicipios', texto: 'Zonas geográficas' },
      { ruta: 'herramientasCarga', texto: 'Herramientas de carga (CSV)' }
    ]
  }
];

export function menuPorRol(rol: number): GrupoMenu[] {
  if (rol === 4) return PROSEGUR;
  if (rol === 5) return SUPERVISOR;
  return ADMIN;
}

/** Ruta sin barra inicial, query ni fragmento: «/ordenVer?x=1» → «ordenVer». */
export function rutaBase(url: string): string {
  return url.split('?')[0].split('#')[0].replace(/^\/+/, '').split('/')[0];
}

/** Grupo del menú al que pertenece la ruta actual (para marcarlo como activo). */
export function grupoDeRuta(menu: GrupoMenu[], url: string): string | null {
  const r = rutaBase(url) || 'inicio';
  for (const g of menu) {
    if (g.ruta === r) return g.texto;
    if (g.items?.some((i) => i.ruta === r)) return g.texto;
  }
  return null;
}
