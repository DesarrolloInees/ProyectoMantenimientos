<script src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"></script>
<script src="https://code.jquery.com/jquery-3.6.0.min.js"></script>

<div class="max-w-4xl mx-auto bg-white p-8 rounded-lg shadow-xl mt-10">
    <div class="text-center mb-8">
        <h1 class="text-3xl font-bold text-gray-800">📊 Centro de Reportes</h1>
        <p class="text-gray-500 mt-2">Selecciona un rango de fechas y elige qué tipo de informe necesitas.</p>
    </div>

    <div class="space-y-6 border p-6 rounded bg-gray-50">

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
                <label class="block text-sm font-bold text-gray-700 mb-2">Fecha Inicio:</label>
                <input type="date" id="fecha_inicio"
                    class="w-full p-3 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    value="<?= date('Y-m-01') ?>">
            </div>

            <div>
                <label class="block text-sm font-bold text-gray-700 mb-2">Fecha Fin:</label>
                <input type="date" id="fecha_fin"
                    class="w-full p-3 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    value="<?= date('Y-m-d') ?>">
            </div>
        </div>

        <div class="mt-6">
            <label class="block text-sm font-bold text-gray-700 mb-2">Filtro de Mantenimiento (Aplica para Reporte de
                Servicios):</label>
            <select id="filtro_mantenimiento"
                class="w-full p-3 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white">
                <option value="todos">Todos los servicios</option>
                <option value="basico">Solo Preventivos Básicos</option>
                <option value="profundo">Solo Preventivos Profundos</option>
                <option value="correctivo">Solo Correctivos</option>
                <option value="fallido">Solo Fallidos</option>
                <option value="garantia">Solo Garantía</option>
            </select>
        </div>
        <hr class="border-gray-200">

        <div class="flex flex-col md:flex-row justify-center gap-6 mt-6">
            <button type="button" id="btnServicios"
                class="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold py-4 px-6 rounded-lg shadow-md transform hover:scale-105 transition flex flex-col items-center justify-center gap-2">
                <i class="fas fa-tools text-2xl"></i>
                <span>Reporte de Servicios</span>
                <span class="text-xs font-normal opacity-80">(Por Delegaciones)</span>
            </button>

            <button type="button" id="btnNovedades"
                class="flex-1 bg-orange-600 hover:bg-orange-700 text-white font-bold py-4 px-6 rounded-lg shadow-md transform hover:scale-105 transition flex flex-col items-center justify-center gap-2">
                <i class="fas fa-exclamation-triangle text-2xl"></i>
                <span>Reporte de Novedades</span>
                <span class="text-xs font-normal opacity-80">(Solo incidencias)</span>
            </button>
        </div>

        <div class="text-center mt-4">
            <a href="<?= BASE_URL ?>inicio" class="text-gray-500 hover:text-gray-700 underline text-sm">
                <i class="fas fa-arrow-left mr-1"></i> Volver al inicio
            </a>
        </div>
    </div>

    <div id="mensajeEstado" class="hidden mt-4 p-4 rounded text-center font-bold"></div>
</div>

<script>
    $(document).ready(function () {

        // --- FUNCIÓN AUXILIAR PARA CALCULAR HORAS (Faltaba esta) ---
        function calcularDuracion(entrada, salida) {
            if (!entrada || !salida) return "00:00";
            let start = new Date("2000-01-01 " + entrada);
            let end = new Date("2000-01-01 " + salida);
            if (end < start) end.setDate(end.getDate() + 1); // Si pasa de medianoche
            let diff = end - start;
            let hours = Math.floor(diff / 3600000);
            let minutes = Math.floor((diff % 3600000) / 60000);
            return String(hours).padStart(2, '0') + ':' + String(minutes).padStart(2, '0');
        }

        // --- BOTÓN 1: SERVICIOS ---
        $('#btnServicios').on('click', function () {
            descargarData('ajaxDescargarServicios', 'servicios');
        });

        // --- BOTÓN 2: NOVEDADES ---
        $('#btnNovedades').on('click', function () {
            descargarData('ajaxDescargarNovedades', 'novedades');
        });

        // Función Genérica de Petición AJAX
        function descargarData(accion, tipo) {
            let fInicio = $('#fecha_inicio').val();
            let fFin = $('#fecha_fin').val();
            // 👇 ¡ESTA ES LA LÍNEA QUE TE FALTA AGREGAR! 👇
            let filtroMant = $('#filtro_mantenimiento').val();
            let msg = $('#mensajeEstado');
            let btnActivo = (tipo === 'servicios') ? $('#btnServicios') : $('#btnNovedades');
            let btnInactivo = (tipo === 'servicios') ? $('#btnNovedades') : $('#btnServicios');

            // UI Loading (Bloqueamos botones)
            btnInactivo.prop('disabled', true).addClass('opacity-50');
            btnActivo.prop('disabled', true).addClass('opacity-75').html('<i class="fas fa-spinner fa-spin text-2xl"></i><span>Generando...</span>');
            msg.removeClass('hidden bg-red-100 text-red-700 bg-green-100 text-green-700').text('');

            $.ajax({
                url: '<?= BASE_URL ?>ordenReporte',
                method: 'POST',
                data: {
                    accion: accion,
                    fecha_inicio: fInicio,
                    fecha_fin: fFin,
                    tipo_mantenimiento: filtroMant // NUEVO: Se envía al controlador
                },
                dataType: 'json',
                success: function (response) {
                    if (response.status === 'ok') {
                        if (response.datos.length === 0) {
                            msg.addClass('bg-red-100 text-red-700').removeClass('hidden').text('No se encontraron registros en este rango.');
                        } else {
                            // AQUÍ ESTABA EL ERROR DE NOMBRE: Ahora llamamos a la función correcta
                            if (tipo === 'servicios') {
                                generarExcelServicios(response.datos, fInicio, fFin);
                            } else {
                                generarExcelNovedades(response.datos, fInicio, fFin);
                            }
                            msg.addClass('bg-green-100 text-green-700').removeClass('hidden').text('¡Descarga iniciada! (' + response.datos.length + ' registros)');
                        }
                    } else {
                        msg.addClass('bg-red-100 text-red-700').removeClass('hidden').text(response.msg);
                    }
                },
                error: function (xhr, status, error) {
                    console.error(error);
                    msg.addClass('bg-red-100 text-red-700').removeClass('hidden').text('Error de conexión.');
                },
                complete: function () {
                    // Restaurar botones a su estado original
                    $('#btnServicios').prop('disabled', false).removeClass('opacity-50 opacity-75').html('<i class="fas fa-tools text-2xl"></i><span>Reporte de Servicios</span><span class="text-xs font-normal opacity-80">(Por Delegaciones)</span>');
                    $('#btnNovedades').prop('disabled', false).removeClass('opacity-50 opacity-75').html('<i class="fas fa-exclamation-triangle text-2xl"></i><span>Reporte de Novedades</span><span class="text-xs font-normal opacity-80">(Solo incidencias)</span>');
                }
            });
        }

        /**
         * Función auxiliar para restar horas (Formato HH:mm o HH:mm:ss)
         * Retorna "HH:mm"
         */
        function calcularDiferenciaHoras(horaInicio, horaFin) {
            if (!horaInicio || !horaFin) return "00:00";

            // Convertir a objetos Date (usando una fecha base arbitraria)
            let d1 = new Date(`2000-01-01T${horaInicio}`);
            let d2 = new Date(`2000-01-01T${horaFin}`);

            if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return "00:00";

            let diffMs = d2 - d1;

            // Si la diferencia es negativa (ej: error en datos), retornamos 0
            if (diffMs < 0) return "Err";

            let diffMins = Math.floor(diffMs / 60000);
            let horas = Math.floor(diffMins / 60);
            let mins = diffMins % 60;

            // Formatear a dos dígitos
            return `${String(horas).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
        }

        // ===============================================
        // GENERAR EXCEL CON CÁLCULO DE DESPLAZAMIENTO
        // ===============================================
        function generarExcelServicios(datos, inicio, fin) {
            let wb = XLSX.utils.book_new();
            let serviciosPorDelegacion = {};
            let viaticoPendiente = null;

            // Variables para el cálculo de desplazamiento
            let prevTecnico = null;
            let prevFecha = null;
            let prevHoraSalida = null;

            datos.forEach((d, index) => {
                let delegacion = d.delegacion || "SIN ASIGNAR";
                if (!serviciosPorDelegacion[delegacion]) {
                    serviciosPorDelegacion[delegacion] = [];
                }

                // --- 1. CÁLCULO DEL DESPLAZAMIENTO ---
                // Lógica: Hora Entrada Actual - Hora Salida Anterior (si es el mismo técnico y fecha)
                let desplazamientoCalculado = "00:00";

                if (d.nombre_tecnico === prevTecnico && d.fecha_visita === prevFecha && prevHoraSalida) {
                    // Calculamos el tiempo de viaje desde el último punto
                    desplazamientoCalculado = calcularDiferenciaHoras(prevHoraSalida, d.hora_entrada);
                } else {
                    // Es el primer servicio del día para este técnico
                    desplazamientoCalculado = "";
                }

                // Actualizamos las variables "previas" para la siguiente iteración
                prevTecnico = d.nombre_tecnico;
                prevFecha = d.fecha_visita;
                prevHoraSalida = d.hora_salida;


                // --- 2. PREPARACIÓN DE DATOS (Igual que antes) ---
                let txtServicio = (d.txt_servicio || "").toLowerCase();
                let esPrevBasico = (txtServicio.includes("basico") || txtServicio.includes("básico")) ? "X" : "";
                let esPrevProfundo = (txtServicio.includes("profundo") || txtServicio.includes("completo")) ? "X" : "";
                let esCorrectivo = (txtServicio.includes("correctivo") || txtServicio.includes("reparacion")) ? "X" : "";

                if (!esPrevBasico && !esPrevProfundo && !esCorrectivo && txtServicio.includes("preventivo")) {
                    esPrevBasico = "X";
                }

                let duracion = d.tiempo_servicio;
                // Si no viene calculado de BD, intentar calcularlo
                if (!duracion || duracion === '00:00' || duracion === '00:00:00') {
                    // Reutilizamos la función auxiliar creada arriba
                    duracion = calcularDiferenciaHoras(d.hora_entrada, d.hora_salida);
                }

                let valorServicio = parseFloat(d.valor_servicio) || 0;
                let valorViaticos = parseFloat(d.valor_viaticos) || 0;

                // --- 3. AGREGAR AL ARRAY ---
                serviciosPorDelegacion[delegacion].push({
                    device_id: d.device_id,
                    remision: d.numero_remision,
                    cliente: d.nombre_cliente,
                    punto: d.nombre_punto,
                    municipio: d.municipio || "",
                    zona: d.zona || "",
                    prev_basico: esPrevBasico,
                    prev_profundo: esPrevProfundo,
                    correctivo: esCorrectivo,
                    valor: valorServicio,
                    obs: d.que_se_hizo,
                    delegacion: delegacion,
                    fecha: d.fecha_visita,
                    tecnico: d.nombre_tecnico,
                    tipo_maquina: d.nombre_tipo_maquina,
                    tipo_servicio: d.txt_servicio,
                    hora_entrada: d.hora_entrada,
                    hora_salida: d.hora_salida,
                    duracion: duracion,

                    // Aquí inyectamos el cálculo
                    desplazamiento: desplazamientoCalculado,

                    repuestos: d.repuestos_texto,
                    estado: d.estado_maquina,
                    calificacion: d.nombre_calificacion,
                    modalidad: d.tipo_zona
                });

                // --- 4. GESTIÓN DE VIÁTICOS (Igual que antes) ---
                if (valorViaticos > 0) {
                    viaticoPendiente = {
                        device_id: "",
                        remision: "",
                        cliente: "",
                        punto: "",
                        municipio: "",
                        zona: "",
                        prev_basico: "",
                        prev_profundo: "",
                        correctivo: "",
                        valor: valorViaticos,
                        obs: "TARIFA ADICIONAL POR DÍA",
                        delegacion: "",
                        fecha: "",
                        tecnico: "",
                        tipo_maquina: "",
                        tipo_servicio: "",
                        hora_entrada: "",
                        hora_salida: "",
                        duracion: "",
                        desplazamiento: "", // Viático no tiene desplazamiento
                        repuestos: "",
                        estado: "",
                        calificacion: "",
                        modalidad: ""
                    };
                }

                // --- 5. LOGICA DE QUIEBRE DE GRUPO ---
                let siguienteItem = datos[index + 1];
                let cerrarGrupo = false;

                if (!siguienteItem) {
                    cerrarGrupo = true;
                } else {
                    let siguienteDel = siguienteItem.delegacion || "SIN ASIGNAR";
                    if (siguienteItem.fecha_visita !== d.fecha_visita ||
                        siguienteItem.nombre_tecnico !== d.nombre_tecnico ||
                        siguienteDel !== delegacion) {
                        cerrarGrupo = true;
                    }
                }

                if (cerrarGrupo && viaticoPendiente) {
                    serviciosPorDelegacion[delegacion].push(viaticoPendiente);
                    viaticoPendiente = null;
                }
            });

            // --- 6. GENERAR HOJAS DE EXCEL ---
            for (let del in serviciosPorDelegacion) {
                let filas = serviciosPorDelegacion[del];

                let matriz = [
                    [
                        "Device_id", "Número de Remisión", "Cliente", "Nombre Punto",
                        "Municipio", "Zona",
                        "Preventivo Básico", "Preventivo Profundo", "Correctivo", "Tarifa",
                        "Observaciones", "Delegación", "Fecha", "Técnico",
                        "Tipo de Máquina", "Tipo de Servicio", "Hora Entrada", "Hora Salida",
                        "Duración", "Desplazamiento", "Repuestos", "Estado", "Calificación", "Modalidad"
                    ]
                ];

                filas.forEach(f => {
                    matriz.push([
                        f.device_id, f.remision, f.cliente, f.punto,
                        f.municipio, f.zona,
                        f.prev_basico, f.prev_profundo, f.correctivo, f.valor,
                        f.obs, f.delegacion, f.fecha, f.tecnico,
                        f.tipo_maquina, f.tipo_servicio, f.hora_entrada, f.hora_salida,
                        f.duracion, f.desplazamiento, f.repuestos, f.estado, f.calificacion, f.modalidad
                    ]);
                });

                let ws = XLSX.utils.aoa_to_sheet(matriz);

                // Filtros automáticos de Excel en los encabezados (permite filtrar por Zona, Municipio, etc.)
                if (ws['!ref']) {
                    ws['!autofilter'] = { ref: ws['!ref'] };
                }

                // ==========================================
                // APLICAR FORMATO A HOJAS POR DELEGACIÓN
                // ==========================================
                const formatoContabilidad = '_-"$"* #,##0_-;-"$"* #,##0_-;-"$"* "-"??_-;-_-@_-';
                const formatoDeviceId12Digitos = '000000000000'; // Fuerza visualmente 12 dígitos conservando el valor numérico

                if (ws['!ref']) {
                    const range = XLSX.utils.decode_range(ws['!ref']);
                    const colDeviceId = 0; // Columna A
                    const colTarifa = 9;   // Columna J (Tarifa)

                    for (let R = range.s.r + 1; R <= range.e.r; ++R) {
                        // --- DEVICE_ID: NÚMERO REAL CON MÁSCARA DE 12 CEROS ---
                        let cellDeviceId = XLSX.utils.encode_cell({ c: colDeviceId, r: R });
                        if (ws[cellDeviceId]) {
                            // Extraer solo dígitos por si viene con espacios o caracteres extra
                            let valLimpio = String(ws[cellDeviceId].v || '').replace(/\D/g, '');

                            ws[cellDeviceId].t = 'n'; // Tipo NÚMERO (para que sirva en fórmulas numéricas)
                            ws[cellDeviceId].v = valLimpio !== '' ? Number(valLimpio) : 0; // Convertir a entero/número
                            ws[cellDeviceId].z = formatoDeviceId12Digitos; // Rellena con ceros a la izquierda automáticamente
                        }

                        // --- TARIFA ---
                        let cellTarifa = XLSX.utils.encode_cell({ c: colTarifa, r: R });
                        if (!ws[cellTarifa]) ws[cellTarifa] = { t: 'n', v: 0 };
                        ws[cellTarifa].t = 'n';
                        ws[cellTarifa].z = formatoContabilidad;
                    }
                }

                // Ancho columnas
                ws["!cols"] = [{
                    wch: 15
                }, {
                    wch: 12
                }, {
                    wch: 25
                }, {
                    wch: 25
                }, {
                    wch: 20
                }, {
                    wch: 12
                },
                {
                    wch: 8
                }, {
                    wch: 8
                }, {
                    wch: 8
                }, {
                    wch: 15
                },
                {
                    wch: 50
                }, {
                    wch: 15
                }, {
                    wch: 12
                }, {
                    wch: 20
                },
                {
                    wch: 15
                }, {
                    wch: 20
                }, {
                    wch: 10
                }, {
                    wch: 10
                },
                {
                    wch: 10
                }, {
                    wch: 12
                }, {
                    wch: 30
                }, {
                    wch: 15
                }, {
                    wch: 15
                }, {
                    wch: 15
                }
                ];

                let nombreHoja = del.replace(/[:\\/?*\[\]]/g, "").substring(0, 30) || "Data";
                XLSX.utils.book_append_sheet(wb, ws, nombreHoja);
            }
            // =========================================================================
            // 7. NUEVO: GENERAR HOJA "RESUMEN TOTAL" CON TODOS LOS SERVICIOS Y AUTOSUMA
            // =========================================================================

            let matrizResumen = [
                [
                    "Device_id", "Número de Remisión", "Cliente", "Nombre Punto",
                    "Municipio", "Zona",
                    "Preventivo Básico", "Preventivo Profundo", "Correctivo", "Tarifa",
                    "Observaciones", "Delegación", "Fecha", "Técnico",
                    "Tipo de Máquina", "Tipo de Servicio", "Hora Entrada", "Hora Salida",
                    "Duración", "Desplazamiento", "Repuestos", "Estado", "Calificación", "Modalidad"
                ]
            ];

            let filaActual = 2; // La fila 1 son los encabezados

            // Recorremos nuevamente todos los datos ya procesados (incluyendo viáticos calculados)
            for (let del in serviciosPorDelegacion) {
                let filasDel = serviciosPorDelegacion[del];
                filasDel.forEach(f => {
                    matrizResumen.push([
                        f.device_id, f.remision, f.cliente, f.punto,
                        f.municipio, f.zona,
                        f.prev_basico, f.prev_profundo, f.correctivo, f.valor,
                        f.obs, f.delegacion, f.fecha, f.tecnico,
                        f.tipo_maquina, f.tipo_servicio, f.hora_entrada, f.hora_salida,
                        f.duracion, f.desplazamiento, f.repuestos, f.estado, f.calificacion, f.modalidad
                    ]);
                    filaActual++;
                });
            }

            // --- LA MAGIA DE LA AUTOSUMA ---
            // Creamos una fila vacía, ponemos un texto de TOTAL y agregamos la fórmula
            let filaTotal = ["", "", "", "", "", "", "", "", "TOTAL GENERAL:"];

            // Inyectamos la fórmula de suma nativa de Excel en la columna J (índice 9 = Tarifa)
            filaTotal.push({ t: 'n', f: 'SUM(J2:J' + (filaActual - 1) + ')' });

            // Rellenamos el resto del array para que no descuadre la tabla
            for (let i = 10; i < 24; i++) filaTotal.push("");

            matrizResumen.push(filaTotal);

            // Convertimos la matriz en una hoja de SheetJS
            let wsResumen = XLSX.utils.aoa_to_sheet(matrizResumen);

            // Filtros automáticos de Excel (excluye la fila del TOTAL GENERAL)
            if (wsResumen['!ref']) {
                const ultimaFilaDatos = matrizResumen.length - 1;
                wsResumen['!autofilter'] = { ref: 'A1:' + XLSX.utils.encode_col(23) + ultimaFilaDatos };
            }

            // Le damos formato de contabilidad a la columna de Tarifas (Columna J)
            const formatoMoneda = '_-"$"* #,##0_-;-"$"* #,##0_-;-"$"* "-"??_-;-_-@_-';
            // ==========================================
            // APLICAR FORMATO A HOJA "RESUMEN TOTAL"
            // ==========================================
            if (wsResumen['!ref']) {
                const rangeResumen = XLSX.utils.decode_range(wsResumen['!ref']);
                const colDeviceId = 0; // Columna A
                const colTarifa = 9;   // Columna J

                for (let R = rangeResumen.s.r + 1; R <= rangeResumen.e.r; ++R) {
                    let cellDeviceId = XLSX.utils.encode_cell({ c: colDeviceId, r: R });
                    if (wsResumen[cellDeviceId]) {
                        let valLimpio = String(wsResumen[cellDeviceId].v || '').replace(/\D/g, '');

                        wsResumen[cellDeviceId].t = 'n';
                        wsResumen[cellDeviceId].v = valLimpio !== '' ? Number(valLimpio) : 0;
                        wsResumen[cellDeviceId].z = '000000000000';
                    }

                    // --- TARIFA ---
                    let cellTarifa = XLSX.utils.encode_cell({ c: colTarifa, r: R });
                    if (wsResumen[cellTarifa]) {
                        wsResumen[cellTarifa].z = formatoMoneda;
                    }
                }
            }

            // Copiamos los mismos anchos de columna que ya tenías
            wsResumen["!cols"] = [
                { wch: 15 }, { wch: 12 }, { wch: 25 }, { wch: 25 },
                { wch: 20 }, { wch: 12 },
                { wch: 8 }, { wch: 8 }, { wch: 8 }, { wch: 15 },
                { wch: 50 }, { wch: 15 }, { wch: 12 }, { wch: 20 },
                { wch: 15 }, { wch: 20 }, { wch: 10 }, { wch: 10 },
                { wch: 10 }, { wch: 12 }, { wch: 30 }, { wch: 15 },
                { wch: 15 }, { wch: 15 }
            ];

            // Enganchamos la hoja al libro final
            XLSX.utils.book_append_sheet(wb, wsResumen, "RESUMEN TOTAL");

            // =========================================================================

            // ¡Ahora sí guardamos el Excel!
            XLSX.writeFile(wb, `Reporte_Servicios_${inicio}_a_${fin}.xlsx`);
        }


        function generarExcelNovedades(datos, inicio, fin) {

            let lista = datos.map(d => {
                // Extraer solo números del device_id
                let numDeviceId = d.device_id !== null && d.device_id !== undefined
                    ? String(d.device_id).replace(/\D/g, '')
                    : "";

                return {
                    "Tipo de Novedad": d.nombre_novedad,
                    "Descripción del Servicio": d.observacion,
                    "Cliente": d.nombre_cliente,
                    "Punto": d.nombre_punto,
                    "Delegación": d.delegacion,
                    "Tipo de Máquina": d.nombre_tipo_maquina,
                    // Guardar como número entero en el JSON inicial
                    "Device_id": numDeviceId !== "" ? Number(numDeviceId) : 0,
                    "Número de Remisión": d.numero_remision,
                    "Fecha del Servicio": d.fecha_visita,
                    "Nombre del Técnico": d.nombre_tecnico
                };
            });

            if (lista.length === 0) {
                alert("No hay datos para exportar.");
                return;
            }

            let wb = XLSX.utils.book_new();
            let ws = XLSX.utils.json_to_sheet(lista);

            // --- APLICAR MÁSCARA NUMÉRICA DE 12 DIGITOS A DEVICE_ID (COLUMNA 6 / G) ---
            const range = XLSX.utils.decode_range(ws['!ref']);
            const colDeviceId = 6;

            for (let R = range.s.r + 1; R <= range.e.r; ++R) {
                let cellRef = XLSX.utils.encode_cell({ r: R, c: colDeviceId });
                if (ws[cellRef]) {
                    ws[cellRef].t = 'n'; // Tipo Número
                    ws[cellRef].z = '000000000000'; // Formato de 12 ceros
                }
            }

            // Auto-Ajuste de Columnas
            let propiedades = Object.keys(lista[0]);
            let wscols = propiedades.map(key => {
                let maxLen = key.length;
                lista.forEach(row => {
                    let valor = row[key] ? String(row[key]) : "";
                    if (valor.length > maxLen) maxLen = valor.length;
                });
                if (maxLen > 70) maxLen = 70;
                return { wch: maxLen + 2 };
            });
            ws['!cols'] = wscols;

            XLSX.utils.book_append_sheet(wb, ws, "Novedades");
            XLSX.writeFile(wb, `Novedades_${inicio}_a_${fin}.xlsx`);
        }
    });
</script>