package co.inees.mantenimientos.modulos.tecnico;

import java.util.LinkedHashMap;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import co.inees.mantenimientos.core.Conv;
import co.inees.mantenimientos.core.Req;

/**
 * Flujo guiado del servicio (ver {@link FlujoServicio}). Vive en la página {@code tecnicoReporte}: hereda sus permisos.
 *
 * <pre>
 * GET  /api/tecnicoReporte?accion=flujo&orden=N           orden, avance, catálogos y fotos
 * POST /api/tecnicoReporte?accion=flujoPaso       (JSON)  {id_orden, paso, accion?, datos}  guarda el paso y avanza
 * POST /api/tecnicoReporte?accion=flujoVolver             {id_orden}                        vuelve al paso anterior
 * POST /api/tecnicoReporte?accion=flujoFinalizar          {id_orden, latitud, longitud}     paso 20: salida y cierre
 * </pre>
 */
@RestController
@RequestMapping("/api/tecnicoReporte")
public class FlujoServicioController {

    private static final Logger log = LoggerFactory.getLogger(FlujoServicioController.class);
    private static final String SIN_TABLA = "Falta aplicar en la base de datos el cambio sql/2026-12-01-flujo-guiado-del-servicio.sql. Avísale a sistemas.";

    private final FlujoServicio flujo;
    private final TecnicoReporteModelo m;

    public FlujoServicioController(FlujoServicio flujo, TecnicoReporteModelo m) {
        this.flujo = flujo;
        this.m = m;
    }

    /** Orden pendiente del técnico en sesión, ya iniciada desde Hoy; si no, el motivo. */
    private record Contexto(int idOrden, int idTec, Map<String, Object> orden, String error, String redirect) {
        static Contexto error(String msj, String redirect) {
            return new Contexto(0, 0, null, msj, redirect);
        }
    }

    private Contexto contexto(Req req, int idOrden) {
        int uid = req.sesion().has("usuario_id") ? req.sesion().usuarioId() : 0;
        if (uid == 0 || idOrden == 0) return Contexto.error("Orden no válida o sesión expirada.", null);
        if (!flujo.tablaLista()) return Contexto.error(SIN_TABLA, null);
        int idTec = m.obtenerIdTecnicoPorUsuario(uid);
        if (idTec == 0) return Contexto.error("Tu usuario no está vinculado a un perfil de técnico.", null);
        Map<String, Object> orden = m.obtenerDetalleOrden(idOrden, idTec);
        if (orden == null) return Contexto.error("La orden no existe, no es tuya o ya fue terminada.", "inicio");
        if (Conv.empty(orden.get("hora_entrada"))) return Contexto.error("Primero desliza «Iniciar servicio» en Hoy al llegar al punto.", "inicio");
        return new Contexto(idOrden, idTec, orden, null, null);
    }

    private static Map<String, Object> fallo(String msj, String redirect) {
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("success", false);
        r.put("msj", msj);
        if (redirect != null) r.put("redirect", redirect);
        return r;
    }

    private Map<String, Object> exito(int idOrden) {
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("success", true);
        r.putAll(flujo.estado(idOrden));
        return r;
    }

    @GetMapping(params = "accion=flujo")
    public Map<String, Object> flujo(Req req) {
        Contexto c = contexto(req, req.intv("orden", 0));
        if (c.error() != null) return fallo(c.error(), c.redirect());
        flujo.asegurar(c.idOrden(), c.orden());
        Map<String, Object> r = exito(c.idOrden());
        r.put("orden", c.orden());
        r.put("titulos", FlujoServicio.TITULOS);
        r.put("reglas", Map.of("min_fotos", FlujoServicio.MIN_FOTOS, "espera_soporte_min", FlujoServicio.ESPERA_SOPORTE_MIN));
        r.put("remisiones", m.obtenerRemisionesTecnico(c.idTec()));
        r.put("estados", m.obtenerEstadosMaquina());
        r.put("calificaciones", m.obtenerCalificaciones());
        r.put("modalidades", m.obtenerModalidades());
        r.put("tiposManto", flujo.tiposServicio());
        r.put("inventario", m.obtenerInventarioTecnico(c.idTec()));
        r.put("todosLosRepuestos", m.obtenerTodosLosRepuestos());
        return r;
    }

    @PostMapping(params = "accion=flujoPaso")
    public Map<String, Object> flujoPaso(Req req) {
        Contexto c = contexto(req, req.intv("id_orden", 0));
        if (c.error() != null) return fallo(c.error(), c.redirect());
        flujo.asegurar(c.idOrden(), c.orden());
        try {
            String aviso = flujo.guardarPaso(c.idOrden(), c.idTec(), req.intv("paso", 0), req.str("accion_paso", ""), new LinkedHashMap<>(Conv.map(req.get("datos"))));
            Map<String, Object> r = exito(c.idOrden());
            if (aviso != null) r.put("aviso", aviso);
            return r;
        } catch (FlujoServicio.Rechazo e) {
            return fallo(e.getMessage(), null);
        } catch (Exception e) {
            log.error("Error guardando paso del flujo {}: {}", c.idOrden(), e.getMessage(), e);
            return fallo("No se pudo guardar el paso. Revisa tu conexión e intenta de nuevo.", null);
        }
    }

    @PostMapping(params = "accion=flujoVolver")
    public Map<String, Object> flujoVolver(Req req) {
        Contexto c = contexto(req, req.intv("id_orden", 0));
        if (c.error() != null) return fallo(c.error(), c.redirect());
        flujo.asegurar(c.idOrden(), c.orden());
        try {
            flujo.volver(c.idOrden());
            return exito(c.idOrden());
        } catch (FlujoServicio.Rechazo e) {
            return fallo(e.getMessage(), null);
        }
    }

    @PostMapping(params = "accion=flujoFinalizar")
    public Map<String, Object> flujoFinalizar(Req req) {
        Contexto c = contexto(req, req.intv("id_orden", 0));
        if (c.error() != null) return fallo(c.error(), c.redirect());
        String lat = req.str("latitud", "").trim();
        String lon = req.str("longitud", "").trim();
        if (!Conv.esNumero(lat) || !Conv.esNumero(lon) || Conv.toDouble(lat) == 0 || Conv.toDouble(lon) == 0) {
            return fallo("La ubicación GPS es obligatoria para terminar el servicio.", null);
        }
        flujo.asegurar(c.idOrden(), c.orden());
        try {
            String msj = flujo.terminar(c.idOrden(), c.idTec(), c.orden(), lat, lon);
            Map<String, Object> r = exito(c.idOrden());
            r.put("msj", msj);
            return r;
        } catch (FlujoServicio.Rechazo e) {
            Map<String, Object> r = fallo(e.getMessage(), null);
            r.putAll(flujo.estado(c.idOrden()));
            r.put("success", false);
            return r;
        } catch (Exception e) {
            log.error("Error terminando el flujo {}: {}", c.idOrden(), e.getMessage(), e);
            return fallo("No se pudo terminar el servicio. Revisa tu conexión e intenta de nuevo.", null);
        }
    }
}
