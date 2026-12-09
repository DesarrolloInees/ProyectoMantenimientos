package co.inees.mantenimientos.modulos.tecnico;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import co.inees.mantenimientos.core.Archivos;
import co.inees.mantenimientos.core.Conv;
import co.inees.mantenimientos.core.Db;
import co.inees.mantenimientos.core.Req;

/**
 * Port de tecnicoReporteControlador.php: fotos y novedades del servicio (las usan el flujo guiado y la edición).
 * Atender y terminar el servicio ya no es un formulario único: va paso a paso en {@link FlujoServicioController}.
 */
@RestController
@RequestMapping("/api/tecnicoReporte")
public class TecnicoReporteController {

    private final TecnicoReporteModelo m;
    private final Archivos archivos;
    private final Db db;

    public TecnicoReporteController(TecnicoReporteModelo m, Archivos archivos, Db db) {
        this.m = m;
        this.archivos = archivos;
        this.db = db;
    }

    private static int usuario(Req req) {
        return req.sesion().has("usuario_id") ? req.sesion().usuarioId() : 0;
    }

    @PostMapping(params = "accion=ajaxObtenerEvidencias")
    public Map<String, Object> ajaxObtenerEvidencias(Req req) {
        List<Map<String, Object>> evs = new ArrayList<>();
        for (var e : m.obtenerEvidenciasPorOrden(req.intv("id_orden", 0))) {
            Map<String, Object> x = new LinkedHashMap<>(e);
            x.put("ruta_archivo", "/app/" + Conv.str(e.get("ruta_archivo")));
            evs.add(x);
        }
        return Map.of("success", true, "data", evs);
    }

    @PostMapping(params = "accion=ajaxSubirFotoUnica")
    public Map<String, Object> ajaxSubirFotoUnica(Req req) {
        return subirFoto(req, m, archivos);
    }

    /** Compartido con tecnicoReporteEditar */
    static Map<String, Object> subirFoto(Req req, TecnicoReporteModelo m, Archivos archivos) {
        int idOrden = req.intv("id_orden", 0);
        String tipo = req.str("tipo_evidencia", "");
        String rem = !Conv.empty(req.get("numero_remision")) ? req.str("numero_remision") : "SIN_REMISION_" + idOrden;
        MultipartFile foto = req.file("foto");
        if (foto == null) return Map.of("success", false, "msj", "No se recibió la foto. Verifica los límites de php.ini (post_max_size).");
        if (idOrden > 0) {
            String nombre = "REM-" + rem + "_TEC_" + tipo + "_" + Archivos.uniqid() + ".jpg";
            String rutaBD = "uploads/imagenes_servicios/" + rem + "/" + nombre;
            if (archivos.guardarImagenOptimizada(foto, "app/" + rutaBD, 800, 70, true)) {
                if (m.guardarEvidenciaFoto(idOrden, tipo, rutaBD)) return Map.of("success", true, "msj", "Foto subida correctamente", "ruta", rutaBD);
                return Map.of("success", false, "msj", "La foto se guardó en el servidor, pero falló el insert en la Base de Datos.");
            }
            return Map.of("success", false, "msj", "Fallo al comprimir o mover la imagen a la carpeta final.");
        }
        return Map.of("success", false, "msj", "ID de orden no válido.");
    }

    @PostMapping(params = "accion=ajaxEliminarFotoUnica")
    public Map<String, Object> ajaxEliminarFotoUnica(Req req) {
        return eliminarFoto(req, m, archivos);
    }

    static Map<String, Object> eliminarFoto(Req req, TecnicoReporteModelo m, Archivos archivos) {
        int id = req.intv("id_evidencia", 0);
        if (id > 0) {
            Map<String, Object> r = m.eliminarEvidencia(id);
            if (Boolean.TRUE.equals(r.get("success"))) {
                archivos.borrar("app/" + Conv.str(r.get("ruta")));
                return Map.of("success", true);
            }
            return Map.of("success", false, "msj", r.get("msj"));
        }
        return Map.of("success", false, "msj", "El ID de la evidencia llegó vacío al servidor.");
    }

    @PostMapping(params = "accion=ajaxObtenerCatalogoNovedades")
    public Object ajaxObtenerCatalogoNovedades() {
        try {
            return db.list("SELECT id_tipo_novedad, nombre_novedad, estado FROM tipo_novedad WHERE estado = 1 ORDER BY nombre_novedad ASC");
        } catch (Exception e) {
            return List.of();
        }
    }

    /** La orden debe pertenecer al técnico (pendiente o, si no, en edición). */
    static boolean ordenDelTecnico(TecnicoReporteModelo m, int idOrden, int idTec) {
        if (m.obtenerDetalleOrden(idOrden, idTec) != null) return true;
        Map<String, Object> e = m.obtenerDetalleOrdenParaEdicion(idOrden);
        return e != null && Conv.toInt(e.get("id_tecnico")) == idTec;
    }

    @PostMapping(params = "accion=ajaxGuardarNovedadTecnico")
    public Map<String, Object> ajaxGuardarNovedadTecnico(Req req) {
        return guardarNovedad(req, m);
    }

    static Map<String, Object> guardarNovedad(Req req, TecnicoReporteModelo m) {
        int uid = usuario(req);
        int idOrden = req.intv("id_orden", 0);
        if (uid == 0 || idOrden == 0) return Map.of("success", false, "msj", "Sesion expirada o ID de orden invalido.");
        List<Object> crudas = new ArrayList<>(Req.asList(req.get("novedades")));
        int idTec = m.obtenerIdTecnicoPorUsuario(uid);
        if (!ordenDelTecnico(m, idOrden, idTec)) return Map.of("success", false, "msj", "La orden no existe o no te pertenece.");
        List<Integer> novs = crudas.stream().map(Conv::toInt).filter(v -> v > 0).toList();
        List<Integer> validas = new ArrayList<>();
        for (Integer n : novs) if (Boolean.TRUE.equals(m.verificarNovedad(n).get("valido"))) validas.add(n);
        if (validas.isEmpty() && !novs.isEmpty()) return Map.of("success", false, "msj", "Ninguna novedad seleccionada es valida en el catalogo.");
        boolean ok = m.guardarNovedadesTecnico(idOrden, validas);
        return Map.of("success", ok, "msj", ok ? "Novedad guardada correctamente." : "Error al guardar la novedad.");
    }

    @PostMapping(params = "accion=ajaxObtenerNovedadesTecnico")
    public Map<String, Object> ajaxObtenerNovedadesTecnico(Req req) {
        return obtenerNovedades(req, m);
    }

    static Map<String, Object> obtenerNovedades(Req req, TecnicoReporteModelo m) {
        int uid = usuario(req);
        int idOrden = req.intv("id_orden", 0);
        if (uid == 0 || idOrden == 0) return Map.of("success", false, "ids", List.of(), "msj", "Sesion expirada o ID de orden invalido.");
        int idTec = m.obtenerIdTecnicoPorUsuario(uid);
        if (!ordenDelTecnico(m, idOrden, idTec)) return Map.of("success", false, "ids", List.of(), "msj", "La orden no existe o no te pertenece.");
        List<Integer> ids = m.obtenerNovedadesOrden(idOrden);
        return Map.of("success", true, "ids", ids, "msj", ids.isEmpty() ? "Sin novedades registradas." : ids.size() + " novedad(es) registradas.");
    }

    @PostMapping(params = "accion=ajaxVerificarNovedad")
    public Map<String, Object> ajaxVerificarNovedad(Req req) {
        return m.verificarNovedad(req.intv("id_novedad", 0));
    }
}
