<?php
// Obtener rol de sesión
$rol = $_SESSION['nivel_acceso'] ?? 0;
?>

<?php if ($rol == 3): ?>
    <!-- MENÚ TÉCNICO - VISTA MÓVIL (rol 3) -->
    <div class="space-y-1 py-1">

        <!-- Inicio -->
        <a href="<?= BASE_URL ?>inicio"
            class="flex items-center text-gray-300 hover:bg-gray-800 hover:text-white px-3 py-2.5 rounded-md text-sm font-bold border-b border-gray-700/50 transition">
            <i class="fas fa-home w-6 text-center text-blue-400 mr-2"></i> Inicio
        </a>

        <!-- Marcar Entrada (abre el modal global del técnico) -->
        <button type="button" onclick="Turno.abrirModal()"
            class="w-full flex items-center text-white bg-emerald-600 hover:bg-emerald-700 px-3 py-2.5 rounded-md text-sm font-bold border-b border-emerald-700 transition">
            <i class="fas fa-user-clock w-6 text-center mr-2"></i> Marcar Entrada
        </button>

        <!-- Programación Servicios (Acceso Directo Principal) -->
        <a href="<?= BASE_URL ?>tecnicoProgramacion"
            class="flex items-center text-gray-300 hover:bg-gray-800 hover:text-white px-3 py-2.5 rounded-md text-sm font-bold border-b border-gray-700/50 transition">
            <i class="fa-regular fa-envelope w-6 text-center text-blue-400 mr-2"></i> Programación Servicios
        </a>

        <!-- Programación Servicios (Acceso Directo Principal) -->
        <a href="<?= BASE_URL ?>cronometroHistorial"
            class="flex items-center text-gray-300 hover:bg-gray-800 hover:text-white px-3 py-2.5 rounded-md text-sm font-bold border-b border-gray-700/50 transition">
            <i class="fa-regular fa-envelope w-6 text-center text-blue-400 mr-2"></i> Cronómetro Servicios Historial
        </a>


        <!-- Inventario Técnico -->
        <a href="<?= BASE_URL ?>inventarioTecnicoVer"
            class="flex items-center text-gray-300 hover:bg-gray-800 hover:text-white px-3 py-2.5 rounded-md text-sm font-bold border-b border-gray-700/50 transition">
            <i class="fa-solid fa-boxes-stacked w-6 text-center text-blue-400 mr-2"></i> Inventario Técnico
        </a>



        <!-- Solicitar Inventario -->
        <a href="<?= BASE_URL ?>solicitarinventario"
            class="flex items-center text-gray-300 hover:bg-gray-800 hover:text-white px-3 py-2.5 rounded-md text-sm font-bold border-b border-gray-700/50 transition">
            <i class="fa-solid fa-clipboard-list w-6 text-center text-purple-400 mr-2"></i> Solicitar Inventario
        </a>

        <!-- Acordeón: Historiales y Consultas -->
        <details class="group border-b border-gray-700/50">
            <summary class="flex items-center justify-between text-gray-300 hover:bg-gray-800 hover:text-white px-3 py-2.5 rounded-md text-sm font-bold cursor-pointer transition select-none">
                <span class="flex items-center">
                    <i class="fas fa-history w-6 text-center text-blue-400 mr-2"></i> Historiales
                </span>
                <i class="fas fa-chevron-down text-xs transition-transform duration-200 group-open:rotate-180 text-gray-400"></i>
            </summary>
            <div class="pl-8 pr-2 py-1 space-y-1 bg-gray-800/40 rounded-b-md">
                <a href="<?= BASE_URL ?>ordenMovil"
                    class="flex items-center text-gray-300 hover:text-white py-2 px-2 rounded text-sm transition">
                    <i class="fas fa-search w-5 text-center mr-2 text-gray-400"></i> Consultar Historial
                </a>
                <a href="<?= BASE_URL ?>parqueaderoHistorial"
                    class="flex items-center text-gray-300 hover:text-white py-2 px-2 rounded text-sm transition">
                    <i class="fa-solid fa-square-parking w-5 text-center mr-2 text-gray-400"></i> Historial Parqueaderos
                </a>
                <a href="<?= BASE_URL ?>horaExtraHistorial"
                    class="flex items-center text-gray-300 hover:text-white py-2 px-2 rounded text-sm transition">
                    <i class="fa-solid fa-clock w-5 text-center mr-2 text-gray-400"></i> Historial Horas Extra
                </a>
            </div>
        </details>

    </div>

<?php elseif ($rol == 4): ?>
    <!-- MENÚ PROSEGUR -->
    <a href="<?= BASE_URL ?>inicio"
        class="block text-gray-300 py-3 px-3 rounded hover:bg-gray-700 border-b border-gray-700 font-bold">
        <i class="fas fa-home mr-3 w-5 text-center"></i> Inicio
    </a>
    <a href="<?= BASE_URL ?>serviciosPdf"
        class="block text-white bg-blue-900/50 py-3 px-3 rounded hover:bg-blue-800 border-b border-gray-700 font-bold mt-2">
        <i class="fas fa-search mr-3 w-5 text-center text-blue-300"></i> Servicios Pdf
    </a>

<?php elseif ($rol == 5): ?>
    <!-- MENÚ SUPERVISOR MOTORIZADO - VISTA MÓVIL (rol 5) -->
    <div class="space-y-1 py-1">

        <!-- Inicio -->
        <a href="<?= BASE_URL ?>inicio"
            class="flex items-center text-gray-300 hover:bg-gray-800 hover:text-white px-3 py-2.5 rounded-md text-sm font-bold border-b border-gray-700/50 transition">
            <i class="fas fa-home w-6 text-center text-blue-400 mr-2"></i> Inicio
        </a>

        <!-- Acordeón: Gestión -->
        <details class="group border-b border-gray-700/50">
            <summary
                class="flex items-center justify-between text-gray-300 hover:bg-gray-800 hover:text-white px-3 py-2.5 rounded-md text-sm font-bold cursor-pointer transition select-none">
                <span class="flex items-center">
                    <i class="fas fa-tasks w-6 text-center text-blue-400 mr-2"></i> Gestión
                </span>
                <i
                    class="fas fa-chevron-down text-xs transition-transform duration-200 group-open:rotate-180 text-gray-400"></i>
            </summary>
            <div class="pl-8 pr-2 py-1 space-y-1 bg-gray-800/40 rounded-b-md">
                <a href="<?= BASE_URL ?>ordenVer"
                    class="flex items-center text-gray-300 hover:text-white py-2 px-2 rounded text-sm transition">
                    <i class="fas fa-clipboard-list w-5 text-center mr-2 text-gray-400"></i> Revisar Servicios
                </a>
                <a href="<?= BASE_URL ?>cronometroAdmin"
                    class="flex items-center text-gray-300 hover:text-white py-2 px-2 rounded text-sm transition">
                    <i class="fas fa-stopwatch w-5 text-center mr-2 text-gray-400"></i> Cronómetrar Servicios Técnicos
                </a>
                <a href="<?= BASE_URL ?>turnoReportes"
                    class="flex items-center text-gray-300 hover:text-white py-2 px-2 rounded text-sm transition">
                    <i class="fas fa-user-clock w-5 text-center mr-2 text-gray-400"></i> Reporte de Turnos
                </a>
                <a href="<?= BASE_URL ?>repuestoVer"
                    class="flex items-center text-gray-300 hover:text-white py-2 px-2 rounded text-sm transition">
                    <i class="fas fa-puzzle-piece w-5 text-center mr-2 text-gray-400"></i> Ver Repuestos
                </a>
                <a href="<?= BASE_URL ?>inventarioTecnicoVer"
                    class="flex items-center text-gray-300 hover:text-white py-2 px-2 rounded text-sm transition">
                    <i class="fas fa-gears w-5 text-center mr-2 text-gray-400"></i> Administrar Repuestos
                </a>
                <a href="<?= BASE_URL ?>controlRemisionVer"
                    class="flex items-center text-gray-300 hover:text-white py-2 px-2 rounded text-sm transition">
                    <i class="fas fa-ticket-alt w-5 text-center mr-2 text-gray-400"></i> Administrar Remisiones
                </a>
            </div>
        </details>

        <!-- Acordeón: Reportes -->
        <details class="group border-b border-gray-700/50">
            <summary
                class="flex items-center justify-between text-gray-300 hover:bg-gray-800 hover:text-white px-3 py-2.5 rounded-md text-sm font-bold cursor-pointer transition select-none">
                <span class="flex items-center">
                    <i class="fas fa-chart-bar w-6 text-center text-blue-400 mr-2"></i> Reportes
                </span>
                <i
                    class="fas fa-chevron-down text-xs transition-transform duration-200 group-open:rotate-180 text-gray-400"></i>
            </summary>
            <div class="pl-8 pr-2 py-1 space-y-1 bg-gray-800/40 rounded-b-md">
                <a href="<?= BASE_URL ?>reporteTecnico"
                    class="flex items-center text-gray-300 hover:text-white py-2 px-2 rounded text-sm transition">
                    <i class="fas fa-chart-line w-5 text-center mr-2 text-gray-400"></i> Reporte de Técnicos
                </a>
                <a href="<?= BASE_URL ?>reporteEjecutivo"
                    class="flex items-center text-gray-300 hover:text-white py-2 px-2 rounded text-sm transition">
                    <i class="fas fa-chart-pie w-5 text-center mr-2 text-gray-400"></i> Reporte Ejecutivo
                </a>
                <a href="<?= BASE_URL ?>reporteTiposDia"
                    class="flex items-center text-gray-300 hover:text-white py-2 px-2 rounded text-sm transition">
                    <i class="fas fa-calendar-days w-5 text-center mr-2 text-gray-400"></i> R. Tipos x Día
                </a>
                <a href="<?= BASE_URL ?>horaExtraAdmin"
                    class="flex items-center text-gray-300 hover:text-white py-2 px-2 rounded text-sm transition">
                    <i class="fas fa-clock w-5 text-center mr-2 text-gray-400"></i> Administrar Horas Extra
                </a>
                <a href="<?= BASE_URL ?>parqueaderoAdmin"
                    class="flex items-center text-gray-300 hover:text-white py-2 px-2 rounded text-sm transition">
                    <i class="fas fa-motorcycle w-5 text-center mr-2 text-gray-400"></i> Administrar Parqueaderos
                </a>
                <!--<a href="<?= BASE_URL ?>asistencia"
                    class="flex items-center text-gray-300 hover:text-white py-2 px-2 rounded text-sm transition">
                    <i class="fas fa-clock w-5 text-center mr-2 text-gray-400"></i> Reporte Horas Extra
                </a>-->
            </div>
        </details>
        

        <!-- Acordeón: Herramientas -->
        <details class="group border-b border-gray-700/50">
            <summary
                class="flex items-center justify-between text-gray-300 hover:bg-gray-800 hover:text-white px-3 py-2.5 rounded-md text-sm font-bold cursor-pointer transition select-none">
                <span class="flex items-center">
                    <i class="fas fa-tools w-6 text-center text-blue-400 mr-2"></i> Herramientas & Excel
                </span>
                <i
                    class="fas fa-chevron-down text-xs transition-transform duration-200 group-open:rotate-180 text-gray-400"></i>
            </summary>
            <div class="pl-8 pr-2 py-1 space-y-1 bg-gray-800/40 rounded-b-md">
                <a href="<?= BASE_URL ?>ordenDetalleBuscar"
                    class="flex items-center text-gray-300 hover:text-white py-2 px-2 rounded text-sm transition">
                    <i class="fas fa-search w-5 text-center mr-2 text-gray-400"></i> Buscar Servicio
                </a>
                <a href="<?= BASE_URL ?>exportarExcel"
                    class="flex items-center text-gray-300 hover:text-white py-2 px-2 rounded text-sm transition">
                    <i class="fas fa-file-excel w-5 text-center mr-2 text-gray-400"></i> Exportar General
                </a>
                <a href="<?= BASE_URL ?>ordenReporte"
                    class="flex items-center text-gray-300 hover:text-white py-2 px-2 rounded text-sm transition">
                    <i class="fas fa-file-csv w-5 text-center mr-2 text-gray-400"></i> Excel Servicios
                </a>
            </div>
        </details>

    </div>

<?php else: ?>
    <!-- MENÚ COMPLETO PARA ADMINISTRADORES Y OTROS ROLES -->
    <a href="<?= BASE_URL ?>inicio"
        class="block text-gray-300 py-3 px-3 rounded hover:bg-gray-700 border-b border-gray-700 font-bold">
        <i class="fas fa-home mr-3 w-5 text-center"></i> Inicio
    </a>

    <!-- Operaciones -->
    <details class="group border-b border-gray-700">
        <summary
            class="flex justify-between items-center cursor-pointer list-none text-gray-300 py-3 px-3 hover:bg-gray-700 rounded select-none">
            <span class="font-bold"><i class="fas fa-cogs mr-3 w-5 text-center"></i> Operaciones</span>
            <span class="transition group-open:rotate-180"><i class="fas fa-chevron-down"></i></span>
        </summary>
        <div class="text-gray-400 mt-2 mb-2 pl-4 bg-gray-800 rounded-lg py-2">
            <a href="<?= BASE_URL ?>ordenCrear"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded flex items-center">
                <i class="fas fa-plus-circle text-green-500 mr-2"></i> Nuevo Servicio
            </a>
            <a href="<?= BASE_URL ?>ordenVer"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded flex items-center">
                <i class="fas fa-list-alt text-blue-500 mr-2"></i> Gestionar Servicios
            </a>
            <a href="<?= BASE_URL ?>ordenDetalleBuscar"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded flex items-center">
                <i class="fa-solid fa-diamond mr-2"></i> Buscar Servicio
            </a>
            <a href="<?= BASE_URL ?>remisionesPendientes"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded flex items-center">
                <i class="fa-solid fa-traffic-light text-orange-500 mr-2"></i> Remisiones Salteadas
            </a>
        </div>
    </details>

    <!-- Logística -->
    <details class="group border-b border-gray-700">
        <summary
            class="flex justify-between items-center cursor-pointer list-none text-gray-300 py-3 px-3 hover:bg-gray-700 rounded select-none">
            <span class="font-bold"><i class="fas fa-truck mr-3 w-5 text-center"></i> Logística</span>
            <span class="transition group-open:rotate-180"><i class="fas fa-chevron-down"></i></span>
        </summary>
        <div class="text-gray-400 mt-2 mb-2 pl-4 bg-gray-800 rounded-lg py-2">
            <a href="<?= BASE_URL ?>inventarioTecnicoVer"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded flex items-center">
                <i class="fa-brands fa-centos text-yellow-600 mr-2"></i> Inv. Técnicos
            </a>
            <a href="<?= BASE_URL ?>repuestoVer"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded flex items-center">
                <i class="fa-solid fa-puzzle-piece mr-2"></i> Repuestos
            </a>
            <a href="<?= BASE_URL ?>controlRemisionVer"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded flex items-center">
                <i class="fa-solid fa-book mr-2"></i> Remisiones
            </a>
        </div>
    </details>

    <!-- Motorizados -->
    <details class="group border-b border-gray-700">
        <summary
            class="flex justify-between items-center cursor-pointer list-none text-gray-300 py-3 px-3 hover:bg-gray-700 rounded select-none">
            <span class="font-bold"><i class="fa-solid fa-motorcycle mr-3 w-5 text-center"></i> Motorizados</span>
            <span class="transition group-open:rotate-180"><i class="fas fa-chevron-down"></i></span>
        </summary>
        <div class="text-gray-400 mt-2 mb-2 pl-4 bg-gray-800 rounded-lg py-2">
            <a href="<?= BASE_URL ?>serviciosPdf"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded flex items-center">
                <i class="fa-solid fa-file-pdf text-yellow-600 mr-2"></i> Servicios Pdf
            </a>
            <a href="<?= BASE_URL ?>rastreoTecnico"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded flex items-center">
                <i class="fa-solid fa-street-view mr-2"></i> Rastreó Técnico
            </a>
            <a href="<?= BASE_URL ?>parqueaderoAdmin"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded flex items-center">
                <i class="fa-solid fa-receipt mr-2"></i> Administrar Facturas Parqueadero
            </a>
            <a href="<?= BASE_URL ?>horaExtraAdmin"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded flex items-center">
                <i class="fa-solid fa-clock mr-2"></i> Administrar Horas Extra
            </a>
            <a href="<?= BASE_URL ?>turnoReportes"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded flex items-center">
                <i class="fas fa-user-clock mr-2 text-emerald-400"></i> Reporte de Turnos
            </a>
            <a href="<?= BASE_URL ?>cronometroAdmin"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded flex items-center">
                <i class="fa-solid fa-stopwatch mr-2"></i> Cronómetrar Servicios Técnicos
            </a>
        </div>
    </details>


    <!-- Programación -->
    <details class="group border-b border-gray-700">
        <summary
            class="flex justify-between items-center cursor-pointer list-none text-gray-300 py-3 px-3 hover:bg-gray-700 rounded select-none">
            <span class="font-bold"><i class="fa-solid fa-person-biking mr-3 w-5 text-center"></i> Programación</span>
            <span class="transition group-open:rotate-180"><i class="fas fa-chevron-down"></i></span>
        </summary>
        <div class="text-gray-400 mt-2 mb-2 pl-4 bg-gray-800 rounded-lg py-2">
            <a href="<?= BASE_URL ?>programacionCrear"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded flex items-center">
                <i class="fa-solid fa-file-pdf text-yellow-600 mr-2"></i> Crear Programación
            </a>
            <a href="<?= BASE_URL ?>programacionConsolidado"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded flex items-center">
                <i class="fa-solid fa-motorcycle mr-2"></i> Programación Consolidado
            </a>
        </div>
    </details>

    <!-- Transportes -->
    <details class="group border-b border-gray-700">
        <summary
            class="flex justify-between items-center cursor-pointer list-none text-gray-300 py-3 px-3 hover:bg-gray-700 rounded select-none">
            <span class="font-bold"><i class="fa-solid fa-truck-front mr-3 w-5 text-center"></i> Transportes</span>
            <span class="transition group-open:rotate-180"><i class="fas fa-chevron-down"></i></span>
        </summary>
        <div class="text-gray-400 mt-2 mb-2 pl-4 bg-gray-800 rounded-lg py-2">
            <a href="<?= BASE_URL ?>transporteCrear"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded flex items-center">
                <i class="fa-solid fa-truck text-yellow-600 mr-2"></i> Transportes Crear
            </a>
            <a href="<?= BASE_URL ?>transporteVer"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded flex items-center">
                <i class="fa-solid fa-truck-moving mr-2"></i> Transportes Ver
            </a>
        </div>
    </details>

    <!-- Reportes -->
    <details class="group border-b border-gray-700">
        <summary
            class="flex justify-between items-center cursor-pointer list-none text-gray-300 py-3 px-3 hover:bg-gray-700 rounded select-none">
            <span class="font-bold"><i class="fas fa-chart-bar mr-3 w-5 text-center"></i> Reportes</span>
            <span class="transition group-open:rotate-180"><i class="fas fa-chevron-down"></i></span>
        </summary>
        <div class="text-gray-400 mt-2 mb-2 pl-4 bg-gray-800 rounded-lg py-2">
            <a href="<?= BASE_URL ?>reporteEjecutivo"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded flex items-center">
                <i class="fa-solid fa-chart-line text-purple-600 mr-2"></i> Ejecutivo
            </a>
            <a href="<?= BASE_URL ?>ordenReporte"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded flex items-center">
                <i class="fa-solid fa-file-excel text-green-600 mr-2"></i> Excel Fechas
            </a>
            <a href="<?= BASE_URL ?>exportarExcel"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded flex items-center">
                <i class="fa-solid fa-building-user mr-2"></i> Excel Programación
            </a>
            <a href="<?= BASE_URL ?>reporteTecnico"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded flex items-center">
                <i class="fa-solid fa-book-open-reader mr-2"></i> R. Técnicos
            </a>
            <a href="<?= BASE_URL ?>reporteTiposDia"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded flex items-center">
                <i class="fa-solid fa-calendar-days mr-2"></i> R. Tipos x Día
            </a>
            <a href="<?= BASE_URL ?>reporteRepuesto"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded flex items-center">
                <i class="fa-solid fa-screwdriver-wrench mr-2"></i> R. Repuestos
            </a>
            <a href="<?= BASE_URL ?>reporteMaquinas"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded flex items-center">
                <i class="fa-solid fa-cash-register mr-2"></i> R. Máquinas
            </a>
            <a href="<?= BASE_URL ?>reporteHistorial"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded flex items-center">
                <i class="fa-solid fa-timeline mr-2"></i> R. Historial
            </a>
            <a href="<?= BASE_URL ?>reporteDevolucion"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded flex items-center">
                <i class="fa-solid fa-angles-left mr-2"></i> R. Devoluciones
            </a>
            <a href="<?= BASE_URL ?>reporteTrazabilidad"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded flex items-center">
                <i class="fa-solid fa-route text-teal-400 mr-2"></i> R. Trazabilidad Repuestos
            </a>
            <a href="<?= BASE_URL ?>reporteTarifas"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded flex items-center">
                <i class="fa-brands fa-bitcoin mr-2"></i> R. Tarifas
            </a>
            <a href="<?= BASE_URL ?>asistencia"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded flex items-center">
                <i class="fa-solid fa-stopwatch mr-2"></i> R. Horas Trabajadores
            </a>
        </div>
    </details>

    <!-- Administración -->
    <details class="group border-b border-gray-700">
        <summary
            class="flex justify-between items-center cursor-pointer list-none text-gray-300 py-3 px-3 hover:bg-gray-700 rounded select-none">
            <span class="font-bold"><i class="fas fa-shield-alt mr-3 w-5 text-center"></i> Administración</span>
            <span class="transition group-open:rotate-180"><i class="fas fa-chevron-down"></i></span>
        </summary>
        <div class="text-gray-400 mt-2 mb-2 pl-4 bg-gray-800 rounded-lg py-2 max-h-[40vh] overflow-y-auto">
            <p class="px-4 py-1 text-xs font-bold text-gray-500 uppercase mt-2">Personas</p>
            <a href="<?= BASE_URL ?>usuarioVer"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded">Usuarios</a>
            <a href="<?= BASE_URL ?>tecnicoVer"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded">Técnicos</a>
            <a href="<?= BASE_URL ?>clienteVer"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded">Clientes</a>

            <p class="px-4 py-1 text-xs font-bold text-gray-500 uppercase mt-2">Maestros</p>
            <a href="<?= BASE_URL ?>maquinaVer"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded">Máquinas</a>
            <a href="<?= BASE_URL ?>puntoVer" class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded">Puntos</a>
            <a href="<?= BASE_URL ?>tarifaVer"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded">Tarifas</a>

            <p class="px-4 py-1 text-xs font-bold text-gray-500 uppercase mt-2">Configuración</p>
            <a href="<?= BASE_URL ?>tecnicoVer"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded">Administrar Técnicos</a>
            <a href="<?= BASE_URL ?>gestionDevolucion"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded">Devoluciones de Repuestos</a>
            <a href="<?= BASE_URL ?>diasFestivosVer" class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded">Días
                Festivos</a>
            <a href="<?= BASE_URL ?>informacionBaseDatos"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded">Información Base de Datos</a>
            <a href="<?= BASE_URL ?>calificacionServicioVer"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded">Tipos de Calificación</a>
            <a href="<?= BASE_URL ?>delegacionVer" class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded">Tipos
                de Delegación</a>
            <a href="<?= BASE_URL ?>estadoMaquinaVer"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded">Tipos de Estado de Máquina</a>
            <a href="<?= BASE_URL ?>tipoMantenimientoVer"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded">Tipos de Mantenimiento</a>
            <a href="<?= BASE_URL ?>tipoMaquinaVer" class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded">Tipos
                de Máquina</a>
            <a href="<?= BASE_URL ?>modalidadOperativaVer"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded">Tipos de Modalidad Operativa</a>
            <a href="<?= BASE_URL ?>tipoNovedadVer" class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded">Tipos
                de Novedades</a>
            <a href="<?= BASE_URL ?>tipoUsuarioVer" class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded">Tipos
                de Usuarios</a>
            <a href="<?= BASE_URL ?>costosVer" class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded">Costos
                Motorizados</a>
            <a href="<?= BASE_URL ?>costosAdministrativosVer"
                class="block py-2 px-4 hover:text-white hover:bg-gray-700 rounded">Tipos Administrativos</a>

            <a href="<?= BASE_URL ?>importarExcel"
                class="block px-4 py-2 text-sm text-green-600 font-bold hover:bg-gray-700 rounded">Importar Excel
                Prosegur</a>
            <a href="<?= BASE_URL ?>importarEstadoMaquina"
                class="block px-4 py-2 text-sm text-red-600 font-bold hover:bg-gray-700 rounded">Importar Estado
                Maquinas</a>
            <a href="<?= BASE_URL ?>importarMunicipios"
                class="block px-4 py-2 text-sm text-green-600 font-bold hover:bg-gray-700 rounded">Importar Zonas
                Geográficas</a>
        </div>
    </details>
<?php endif; ?>

<!-- Botón de cerrar sesión (siempre visible) -->
<div class="mt-4 mb-4">
    <a href="<?= BASE_URL ?>logout"
        class="block text-red-400 py-3 px-3 rounded hover:bg-red-900/30 text-center border border-red-900 font-bold transition">
        <i class="fas fa-sign-out-alt mr-2"></i> Cerrar Sesión
    </a>
</div>