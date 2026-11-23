<?php
// Detectar roles (ya deberían estar en $_SESSION)
$rol = $_SESSION['nivel_acceso'] ?? 0;
?>

<?php if ($rol == 3): ?>
    <!-- MENÚ TÉCNICO (rol 3) -->
    <div class="flex items-center space-x-1 flex-wrap py-1 relative">

        <!-- Inicio -->
        <a href="<?= BASE_URL ?>inicio"
            class="text-gray-300 hover:bg-gray-700 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition flex items-center whitespace-nowrap">
            <i class="fas fa-home mr-1.5"></i> Inicio
        </a>

        <!-- Marcar Entrada (abre el modal global del técnico) -->
        <button type="button" onclick="Turno.abrirModal()"
            class="text-white bg-emerald-600 hover:bg-emerald-700 px-3 py-2 rounded-md text-sm font-bold transition flex items-center whitespace-nowrap shadow">
            <i class="fas fa-user-clock mr-1.5"></i> Marcar Entrada
        </button>

        <!-- Programación Servicios -->
        <a href="<?= BASE_URL ?>tecnicoProgramacion"
            class="text-gray-300 hover:bg-blue-600 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition flex items-center whitespace-nowrap">
            <i class="fa-solid fa-envelope mr-1.5"></i> Programación Servicios
        </a>
        


        <!-- Programación Servicios -->
        <a href="<?= BASE_URL ?>cronometroHistorial"
            class="text-gray-300 hover:bg-blue-600 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition flex items-center whitespace-nowrap">
            <i class="fa-solid fa-envelope mr-1.5"></i> Cronómetro Servicios Historial
        </a>


        <!-- Inventario Técnico -->
        <a href="<?= BASE_URL ?>inventarioTecnicoVer"
            class="text-gray-300 hover:bg-blue-600 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition flex items-center whitespace-nowrap">
            <i class="fa-solid fa-boxes-stacked mr-1.5"></i> Inventario Técnico
        </a>

        <!-- Solicitar Inventario -->
        <a href="<?= BASE_URL ?>solicitarinventario"
            class="text-gray-300 hover:bg-purple-600 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition flex items-center whitespace-nowrap">
            <i class="fa-solid fa-clipboard-list mr-1.5"></i> Solicitar Inventario
        </a>
        

        <!-- Dropdown: Historiales -->
        <div class="relative group">
            <button type="button"
                class="text-gray-300 group-hover:bg-gray-700 group-hover:text-white px-3 py-2 rounded-md text-sm font-medium transition flex items-center whitespace-nowrap">
                <i class="fas fa-history mr-1.5"></i> Historiales <i
                    class="fas fa-chevron-down ml-1.5 text-xs opacity-75"></i>
            </button>
            <div
                class="absolute left-0 mt-0 w-56 bg-gray-800 rounded-md shadow-lg py-1 hidden group-hover:block z-[9999] border border-gray-700">
                <a href="<?= BASE_URL ?>ordenMovil"
                    class="block px-4 py-2 text-sm text-gray-300 hover:bg-blue-600 hover:text-white">
                    <i class="fas fa-search w-5"></i> Consultar Historial
                </a>
                <a href="<?= BASE_URL ?>parqueaderoHistorial"
                    class="block px-4 py-2 text-sm text-gray-300 hover:bg-blue-600 hover:text-white">
                    <i class="fa-solid fa-square-parking w-5"></i> Parqueaderos
                </a>
                <a href="<?= BASE_URL ?>horaExtraHistorial"
                    class="block px-4 py-2 text-sm text-gray-300 hover:bg-blue-600 hover:text-white">
                    <i class="fa-solid fa-clock w-5"></i> Horas Extra
                </a>
            </div>
        </div>

    </div>

<?php elseif ($rol == 4): ?>
    <!-- MENÚ PROSEGUR -->
    <a href="<?= BASE_URL ?>inicio"
        class="text-gray-300 hover:bg-gray-700 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition">
        <i class="fas fa-home mr-1"></i> Inicio
    </a>
    <a href="<?= BASE_URL ?>serviciosPdf"
        class="text-gray-300 hover:bg-blue-600 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition ml-2">
        <i class="fas fa-search mr-1"></i> Servicios Pdf
    </a>

<?php elseif ($rol == 5): ?>
    <!-- MENÚ SUPERVISOR MOTORIZADO (rol 5) -->
    <div class="flex items-center space-x-1 flex-wrap py-1 relative">

        <!-- Inicio -->
        <a href="<?= BASE_URL ?>inicio"
            class="text-gray-300 hover:bg-gray-700 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition flex items-center whitespace-nowrap">
            <i class="fas fa-home mr-1.5"></i> Inicio
        </a>

        <!-- Dropdown: Gestión -->
        <div class="relative group">
            <button type="button"
                class="text-gray-300 group-hover:bg-gray-700 group-hover:text-white px-3 py-2 rounded-md text-sm font-medium transition flex items-center whitespace-nowrap">
                <i class="fas fa-tasks mr-1.5"></i> Gestión <i class="fas fa-chevron-down ml-1.5 text-xs opacity-75"></i>
            </button>
            <div
                class="absolute left-0 mt-0 w-48 bg-gray-800 rounded-md shadow-lg py-1 hidden group-hover:block z-[9999] border border-gray-700">
                <a href="<?= BASE_URL ?>ordenVer"
                    class="block px-4 py-2 text-sm text-gray-300 hover:bg-blue-600 hover:text-white">
                    <i class="fas fa-clipboard-list w-5"></i> Servicios
                </a>
                <a href="<?= BASE_URL ?>cronometroAdmin"
                    class="block px-4 py-2 text-sm text-gray-300 hover:bg-blue-600 hover:text-white">
                    <i class="fas fa-stopwatch w-5"></i> Cronómetro Supervisar
                </a>
                <a href="<?= BASE_URL ?>turnoReportes"
                    class="block px-4 py-2 text-sm text-gray-300 hover:bg-blue-600 hover:text-white">
                    <i class="fas fa-user-clock w-5"></i> Reporte de Turnos
                </a>
                
                <a href="<?= BASE_URL ?>repuestoVer"
                    class="block px-4 py-2 text-sm text-gray-300 hover:bg-blue-600 hover:text-white">
                    <i class="fas fa-puzzle-piece w-5"></i> Repuestos
                </a>
                <a href="<?= BASE_URL ?>inventarioTecnicoVer"
                    class="block px-4 py-2 text-sm text-gray-300 hover:bg-blue-600 hover:text-white">
                    <i class="fas fa-gears w-5"></i> Adm. Repuestos
                </a>
                <a href="<?= BASE_URL ?>controlRemisionVer"
                    class="block px-4 py-2 text-sm text-gray-300 hover:bg-blue-600 hover:text-white">
                    <i class="fas fa-ticket-alt w-5"></i> Remisiones
                </a>
            </div>
        </div>

        <!-- Dropdown: Reportes -->
        <div class="relative group">
            <button type="button"
                class="text-gray-300 group-hover:bg-gray-700 group-hover:text-white px-3 py-2 rounded-md text-sm font-medium transition flex items-center whitespace-nowrap">
                <i class="fas fa-chart-bar mr-1.5"></i> Reportes <i
                    class="fas fa-chevron-down ml-1.5 text-xs opacity-75"></i>
            </button>
            <div
                class="absolute left-0 mt-0 w-48 bg-gray-800 rounded-md shadow-lg py-1 hidden group-hover:block z-[9999] border border-gray-700">
                <a href="<?= BASE_URL ?>reporteTecnico"
                    class="block px-4 py-2 text-sm text-gray-300 hover:bg-blue-600 hover:text-white">
                    <i class="fas fa-chart-line w-5"></i> R. Técnico
                </a>
                <a href="<?= BASE_URL ?>reporteEjecutivo"
                    class="block px-4 py-2 text-sm text-gray-300 hover:bg-blue-600 hover:text-white">
                    <i class="fas fa-chart-pie w-5"></i> R. Ejecutivo
                </a>
                <a href="<?= BASE_URL ?>reporteTiposDia"
                    class="block px-4 py-2 text-sm text-gray-300 hover:bg-blue-600 hover:text-white">
                    <i class="fas fa-calendar-days w-5"></i> R. Tipos x Día
                </a>

                <a href="<?= BASE_URL ?>horaExtraAdmin"
                    class="block px-4 py-2 text-sm text-gray-300 hover:bg-blue-600 hover:text-white">
                    <i class="fas fa-clock w-5"></i>  Administrar Horas Extra
                </a>
                <a href="<?= BASE_URL ?>parqueaderoAdmin"
                    class="block px-4 py-2 text-sm text-gray-300 hover:bg-blue-600 hover:text-white">
                    <i class="fas fa-motorcycle w-5"></i>  Administrar Parqueaderos
                </a>
                
                <!--<a href="<?= BASE_URL ?>asistencia"
                    class="block px-4 py-2 text-sm text-gray-300 hover:bg-blue-600 hover:text-white">
                    <i class="fas fa-clock w-5"></i> Horas Extra
                </a>-->

            </div>
        </div>

        <!-- Dropdown: Herramientas -->
        <div class="relative group">
            <button type="button"
                class="text-gray-300 group-hover:bg-gray-700 group-hover:text-white px-3 py-2 rounded-md text-sm font-medium transition flex items-center whitespace-nowrap">
                <i class="fas fa-tools mr-1.5"></i> Herramientas <i
                    class="fas fa-chevron-down ml-1.5 text-xs opacity-75"></i>
            </button>
            <div
                class="absolute left-0 mt-0 w-52 bg-gray-800 rounded-md shadow-lg py-1 hidden group-hover:block z-[9999] border border-gray-700">
                <a href="<?= BASE_URL ?>ordenDetalleBuscar"
                    class="block px-4 py-2 text-sm text-gray-300 hover:bg-blue-600 hover:text-white">
                    <i class="fas fa-search w-5"></i> Buscar Servicio
                </a>
                <a href="<?= BASE_URL ?>exportarExcel"
                    class="block px-4 py-2 text-sm text-gray-300 hover:bg-blue-600 hover:text-white">
                    <i class="fas fa-file-excel w-5"></i> Exportar General
                </a>
                <a href="<?= BASE_URL ?>ordenReporte"
                    class="block px-4 py-2 text-sm text-gray-300 hover:bg-blue-600 hover:text-white">
                    <i class="fas fa-file-csv w-5"></i> Excel Servicios
                </a>
            </div>
        </div>

    </div>

<?php else: ?>
    <!-- MENÚ PARA OTROS ROLES (Administrador, etc.) -->
    <a href="<?= BASE_URL ?>inicio"
        class="text-gray-300 hover:bg-gray-700 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition">
        <i class="fas fa-home mr-1"></i> Inicio
    </a>

    <!-- Operaciones -->
    <div class="relative group h-full flex items-center ml-2">
        <button
            class="text-gray-300 group-hover:bg-gray-700 group-hover:text-white px-3 py-2 rounded-md text-sm font-medium inline-flex items-center transition">
            <span>Operaciones</span>
            <i class="fas fa-chevron-down ml-2 text-xs opacity-75"></i>
        </button>
        <div
            class="absolute left-0 top-12 w-56 bg-white rounded-md shadow-lg py-1 hidden group-hover:block border border-gray-200 z-[9999]">
            <div class="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider bg-gray-50">Gestión de
                Servicios</div>
            <a href="<?= BASE_URL ?>ordenCrear"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 border-l-4 border-transparent hover:border-blue-500">
                <i class="fas fa-plus-circle w-5 text-center mr-1 text-green-500"></i> Nuevo Servicio
            </a>
            <a href="<?= BASE_URL ?>ordenVer"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 border-l-4 border-transparent hover:border-blue-500">
                <i class="fas fa-list-alt w-5 text-center mr-1 text-blue-500"></i> Gestionar Servicios
            </a>
            <a href="<?= BASE_URL ?>ordenDetalleBuscar"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 border-l-4 border-transparent hover:border-blue-500">
                <i class="fa-solid fa-diamond w-5 text-center mr-1"></i> Buscar Servicio
            </a>
            <a href="<?= BASE_URL ?>remisionesPendientes"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 border-l-4 border-transparent hover:border-blue-500">
                <i class="fa-solid fa-traffic-light w-5 text-center mr-1 text-orange-500"></i> Remisiones Salteadas
            </a>
        </div>
    </div>

    <!-- Logística -->
    <div class="relative group h-full flex items-center ml-2">
        <button
            class="text-gray-300 group-hover:bg-gray-700 group-hover:text-white px-3 py-2 rounded-md text-sm font-medium inline-flex items-center transition">
            <span>Logística</span>
            <i class="fas fa-chevron-down ml-2 text-xs opacity-75"></i>
        </button>
        <div
            class="absolute left-0 top-12 w-60 bg-white rounded-md shadow-lg py-1 hidden group-hover:block border border-gray-200 z-[9999]">
            <a href="<?= BASE_URL ?>inventarioTecnicoVer"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 border-l-4 border-transparent hover:border-blue-500">
                <i class="fa-brands fa-centos w-5 text-center mr-1 text-yellow-600"></i> Inventario Técnicos
            </a>
            <a href="<?= BASE_URL ?>repuestoVer"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 border-l-4 border-transparent hover:border-blue-500">
                <i class="fa-solid fa-puzzle-piece w-5 text-center mr-1"></i> Gestión Repuestos
            </a>
            <a href="<?= BASE_URL ?>controlRemisionVer"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 border-l-4 border-transparent hover:border-blue-500">
                <i class="fa-solid fa-book w-5 text-center mr-1"></i> Admin. Remisiones
            </a>
        </div>
    </div>

    <!-- Motorizados -->
    <div class="relative group h-full flex items-center ml-2">
        <button
            class="text-gray-300 group-hover:bg-gray-700 group-hover:text-white px-3 py-2 rounded-md text-sm font-medium inline-flex items-center transition">
            <span>Motorizados</span>
            <i class="fas fa-chevron-down ml-2 text-xs opacity-75"></i>
        </button>
        <div
            class="absolute left-0 top-12 w-60 bg-white rounded-md shadow-lg py-1 hidden group-hover:block border border-gray-200 z-[9999]">
            <a href="<?= BASE_URL ?>serviciosPdf"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 border-l-4 border-transparent hover:border-blue-500">
                <i class="fa-solid fa-file-pdf w-5 text-center mr-1 text-yellow-600"></i> Servicios Pdf
            </a>
            <a href="<?= BASE_URL ?>rastreoTecnico"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 border-l-4 border-transparent hover:border-blue-500">
                <i class="fa-solid fa-street-view w-5 text-center mr-1"></i> Rastreó Técnico
            </a>
            <a href="<?= BASE_URL ?>parqueaderoAdmin"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 border-l-4 border-transparent hover:border-blue-500">
                <i class="fa-solid fa-receipt w-5 text-center mr-1"></i> Administrar Facturas Parqueadero
            </a>
            <a href="<?= BASE_URL ?>horaExtraAdmin"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 border-l-4 border-transparent hover:border-blue-500">
                <i class="fa-solid fa-clock w-5 text-center mr-1"></i> Administrar Horas Extra
            </a>
            <a href="<?= BASE_URL ?>turnoReportes"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 border-l-4 border-transparent hover:border-blue-500">
                <i class="fas fa-user-clock w-5 text-center mr-1 text-emerald-600"></i> Reporte de Turnos
            </a>
            <a href="<?= BASE_URL ?>cronometroAdmin"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 border-l-4 border-transparent hover:border-blue-500">
                <i class="fa-solid fa-stopwatch w-5 text-center mr-1"></i> Cronómetrar Servicios Técnicos
            </a>
        </div>
    </div>


    <!-- Programación -->
    <div class="relative group h-full flex items-center ml-2">
        <button
            class="text-gray-300 group-hover:bg-gray-700 group-hover:text-white px-3 py-2 rounded-md text-sm font-medium inline-flex items-center transition">
            <span>Programación</span>
            <i class="fas fa-chevron-down ml-2 text-xs opacity-75"></i>
        </button>
        <div
            class="absolute left-0 top-12 w-60 bg-white rounded-md shadow-lg py-1 hidden group-hover:block border border-gray-200 z-[9999]">
            <a href="<?= BASE_URL ?>programacionCrear"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 border-l-4 border-transparent hover:border-blue-500">
                <i class="fa-solid fa-person-biking w-5 text-center mr-1 text-yellow-600"></i> Crear Programación
            </a>
            <a href="<?= BASE_URL ?>programacionConsolidado"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 border-l-4 border-transparent hover:border-blue-500">
                <i class="fa-solid fa-motorcycle w-5 text-center mr-1"></i> Programación Consolidado
            </a>
        </div>
    </div>

    <!-- Transporte -->
    <div class="relative group h-full flex items-center ml-2">
        <button
            class="text-gray-300 group-hover:bg-gray-700 group-hover:text-white px-3 py-2 rounded-md text-sm font-medium inline-flex items-center transition">
            <span>Transporte</span>
            <i class="fas fa-chevron-down ml-2 text-xs opacity-75"></i>
        </button>
        <div
            class="absolute left-0 top-12 w-60 bg-white rounded-md shadow-lg py-1 hidden group-hover:block border border-gray-200 z-[9999]">
            <a href="<?= BASE_URL ?>transporteCrear"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 border-l-4 border-transparent hover:border-blue-500">
                <i class="fa-solid fa-truck w-5 text-center mr-1 text-yellow-600"></i> Transportes Crear
            </a>
            <a href="<?= BASE_URL ?>transporteVer"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 border-l-4 border-transparent hover:border-blue-500">
                <i class="fa-solid fa-truck-front w-5 text-center mr-1"></i> Transportes Ver
            </a>
        </div>
    </div>

    <!-- Reportes -->
    <div class="relative group h-full flex items-center ml-2">
        <button
            class="text-gray-300 group-hover:bg-gray-700 group-hover:text-white px-3 py-2 rounded-md text-sm font-medium inline-flex items-center transition">
            <span>Reportes</span>
            <i class="fas fa-chevron-down ml-2 text-xs opacity-75"></i>
        </button>
        <div
            class="absolute left-0 top-12 w-64 bg-white rounded-md shadow-lg py-1 hidden group-hover:block border border-gray-200 z-[9999]">
            <a href="<?= BASE_URL ?>reporteEjecutivo"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 border-l-4 border-transparent hover:border-blue-500">
                <i class="fa-solid fa-chart-line w-5 text-center mr-1 text-purple-600"></i> Reporte Ejecutivo
            </a>
            <div class="border-t border-gray-100 my-1"></div>
            <a href="<?= BASE_URL ?>ordenReporte"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 border-l-4 border-transparent hover:border-blue-500">
                <i class="fa-solid fa-file-excel w-5 text-center mr-1 text-green-600"></i> Excel por Fechas
            </a>
            <a href="<?= BASE_URL ?>exportarExcel"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 border-l-4 border-transparent hover:border-blue-500">
                <i class="fa-solid fa-building-user w-5 text-center mr-1"></i> Excel Programación
            </a>
            <a href="<?= BASE_URL ?>reporteTecnico"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 border-l-4 border-transparent hover:border-blue-500">
                <i class="fa-solid fa-book-open-reader w-5 text-center mr-1"></i> R. Técnicos
            </a>
            <a href="<?= BASE_URL ?>reporteTiposDia"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 border-l-4 border-transparent hover:border-blue-500">
                <i class="fa-solid fa-calendar-days w-5 text-center mr-1"></i> R. Tipos x Día
            </a>
            <a href="<?= BASE_URL ?>reporteRepuesto"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 border-l-4 border-transparent hover:border-blue-500">
                <i class="fa-solid fa-screwdriver-wrench w-5 text-center mr-1"></i> R. Repuestos
            </a>
            <a href="<?= BASE_URL ?>reporteMaquinas"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 border-l-4 border-transparent hover:border-blue-500">
                <i class="fa-solid fa-cash-register w-5 text-center mr-1"></i> R. Máquinas
            </a>
            <a href="<?= BASE_URL ?>reporteHistorial"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 border-l-4 border-transparent hover:border-blue-500">
                <i class="fa-solid fa-timeline w-5 text-center mr-1"></i> R. Historial
            </a>
            <a href="<?= BASE_URL ?>reporteDevolucion"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 border-l-4 border-transparent hover:border-blue-500">
                <i class="fa-solid fa-angles-left w-5 text-center mr-1"></i> R. Devoluciones
            </a>
            <a href="<?= BASE_URL ?>reporteTrazabilidad"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 border-l-4 border-transparent hover:border-blue-500">
                <i class="fa-solid fa-route w-5 text-center mr-1 text-teal-600"></i> R. Trazabilidad Repuestos
            </a>
            <a href="<?= BASE_URL ?>reporteTarifas"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 border-l-4 border-transparent hover:border-blue-500">
                <i class="fa-brands fa-bitcoin w-5 text-center mr-1"></i> R. Tarifas
            </a>
            <a href="<?= BASE_URL ?>asistencia"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 border-l-4 border-transparent hover:border-blue-500">
                <i class="fa-solid fa-stopwatch w-5 text-center mr-1"></i> R. Horas Trabajadores
            </a>
        </div>
    </div>

    <!-- Administración -->
    <div class="relative group h-full flex items-center ml-2">
        <button
            class="text-gray-300 group-hover:bg-gray-700 group-hover:text-white px-3 py-2 rounded-md text-sm font-medium inline-flex items-center transition">
            <span>Administración</span>
            <i class="fas fa-chevron-down ml-2 text-xs opacity-75"></i>
        </button>
        <div
            class="absolute right-0 md:left-auto md:right-auto top-12 w-80 bg-white rounded-md shadow-lg py-1 hidden group-hover:block border border-gray-200 z-[9999] max-h-[80vh] overflow-y-auto">
            <div class="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider bg-gray-50">Personas &
                Accesos</div>
            <a href="<?= BASE_URL ?>usuarioVer"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700">Usuarios y Accesos</a>
            <a href="<?= BASE_URL ?>tecnicoVer"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700">Técnicos</a>
            <a href="<?= BASE_URL ?>clienteVer"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700">Clientes</a>
            <div class="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider bg-gray-50 mt-2">Maestros del
                Sistema</div>
            <a href="<?= BASE_URL ?>maquinaVer"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700">Máquinas</a>
            <a href="<?= BASE_URL ?>puntoVer"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700">Puntos</a>
            <a href="<?= BASE_URL ?>tarifaVer"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700">Tarifas</a>
            <div class="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider bg-gray-50 mt-2">
                Configuraciones Varias</div>
            <a href="<?= BASE_URL ?>tecnicoVer"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700">Administrar Técnicos</a>
            <a href="<?= BASE_URL ?>gestionDevolucion"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700">Devoluciones de
                Repuestos</a>
            <a href="<?= BASE_URL ?>diasFestivosVer"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700">Días Festivos</a>
            <a href="<?= BASE_URL ?>informacionBaseDatos"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700">Información Base de
                Datos</a>
            <a href="<?= BASE_URL ?>calificacionServicioVer"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700">Tipos de Calificación</a>
            <a href="<?= BASE_URL ?>delegacionVer"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700">Tipos de Delegación</a>
            <a href="<?= BASE_URL ?>estadoMaquinaVer"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700">Tipos de Estado de
                Máquina</a>
            <a href="<?= BASE_URL ?>tipoMantenimientoVer"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700">Tipos Mantenimiento</a>
            <a href="<?= BASE_URL ?>tipoMaquinaVer"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700">Tipos de Máquina</a>
            <a href="<?= BASE_URL ?>modalidadOperativaVer"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700">Tipos de Modalidad
                Operativa</a>
            <a href="<?= BASE_URL ?>tipoNovedadVer"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700">Tipos de Novedades</a>
            <a href="<?= BASE_URL ?>tipoUsuarioVer"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700">Tipos Usuario</a>
            <a href="<?= BASE_URL ?>costosVer"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700">Costos Motorizados</a>
            <a href="<?= BASE_URL ?>costosAdministrativosVer"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700">Costos
                Administrativos</a>
            <a href="<?= BASE_URL ?>importarExcel"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 text-green-600 font-bold">Importar
                Excel Prosegur</a>
            <a href="<?= BASE_URL ?>importarEstadoMaquina"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 text-red-600 font-bold">Importar
                Estado Maquinas</a>
            <a href="<?= BASE_URL ?>importarMunicipios"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 text-green-600 font-bold">Importar
                Zonas Geográficas</a>
        </div>
    </div>
<?php endif; ?>