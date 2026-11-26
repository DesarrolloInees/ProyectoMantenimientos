package co.inees.mantenimientos.core;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

/**
 * Línea gráfica inees.com.co para todos los PDF.
 *
 * Arma las piezas comunes del HTML que Chrome convierte en PDF: la letra Archivo incrustada, la hoja
 * {@code plantillas/marca/marca-pdf.css}, la banda azul noche con logo y franjas, el pie con el número de página,
 * los íconos Lucide (en lugar de emojis) y la hoja de Tailwind compilada con la paleta de la marca
 * ({@code plantillas/marca/pdf-tailwind.css}, ver backend/pdf-estilos/LEEME.md).
 *
 * Solo cambia la presentación: cada plantilla sigue mostrando exactamente los mismos datos.
 */
@Component
public class PdfMarca {

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private final Archivos archivos;
    private final Map<String, String> cache = new ConcurrentHashMap<>();
    private volatile Map<String, String> iconos;

    public PdfMarca(Archivos archivos) {
        this.archivos = archivos;
    }

    // ================================================================ recursos

    private byte[] bytes(String ruta) {
        try (var in = new ClassPathResource(ruta).getInputStream()) {
            return in.readAllBytes();
        } catch (Exception e) {
            return new byte[0];
        }
    }

    private String texto(String ruta) {
        return cache.computeIfAbsent("t:" + ruta, k -> new String(bytes(ruta), StandardCharsets.UTF_8));
    }

    private String dataUri(String ruta, String mime) {
        return cache.computeIfAbsent("d:" + ruta, k -> {
            byte[] b = bytes(ruta);
            return b.length == 0 ? "" : "data:" + mime + ";base64," + Base64.getEncoder().encodeToString(b);
        });
    }

    /** Logo INEES para fondo azul noche (kit de marca «INEES Secure Ai Systems»). */
    public String logoInees() {
        return dataUri("plantillas/marca/inees-logo-sobre-azul.svg", "image/svg+xml");
    }

    /** Logo INEES a color, para fondo blanco. */
    public String logoIneesColor() {
        return dataUri("plantillas/marca/inees-logo.svg", "image/svg+xml");
    }

    /**
     * Logo de Transbank que hoy lleva el reporte de servicio (decisión del usuario: se conserva).
     * Se toma de LEGACY_ROOT como antes; si no está, de la copia del proyecto.
     */
    public String logoTransbank() {
        try {
            if (archivos.existe("app/logos/logoTransBank.jpg")) {
                return "data:image/jpeg;base64," + Base64.getEncoder().encodeToString(archivos.leer("app/logos/logoTransBank.jpg"));
            }
        } catch (Exception ignored) {
        }
        return dataUri("plantillas/marca/logoTransBank.jpg", "image/jpeg");
    }

    // ================================================================ piezas del documento

    /** Letra Archivo (variable: ancho 62–125 %, peso 100–900) incrustada: no depende de internet. */
    public String fuente() {
        return cache.computeIfAbsent("fuente", k -> "<style>@font-face{font-family:'Archivo';src:url("
                + dataUri("plantillas/marca/Archivo-var.ttf", "font/ttf")
                + ") format('truetype');font-weight:100 900;font-stretch:62.5% 125%;font-style:normal;}</style>");
    }

    /** Hoja común de la marca. */
    public String estilos() {
        return "<style>" + texto("plantillas/marca/marca-pdf.css") + "</style>";
    }

    /** Utilidades de Tailwind ya compiladas con la paleta de la marca (sin CDN). */
    public String tailwind() {
        return "<style>" + texto("plantillas/marca/pdf-tailwind.css") + "</style>";
    }

    /** {@code <meta>}, {@code <title>}, letra y hoja común: va dentro de {@code <head>}. */
    public String cabeza(String titulo) {
        return "<meta charset=\"UTF-8\"><title>" + Conv.h(titulo) + "</title>" + fuente() + estilos();
    }

    /**
     * Regla {@code @page}: tamaño, márgenes (los laterales los pone el cuerpo para que la banda llegue al borde) y pie.
     *
     * @param tamano      p. ej. "A4", "A4 landscape", "Letter"
     * @param pieIzquierda texto del pie a la izquierda (el que ya tenía el reporte) o null
     * @param pieCentro   texto del pie al centro o null
     */
    public String pagina(String tamano, String pieIzquierda, String pieCentro) {
        String caja = "font-family:'Archivo',sans-serif;font-size:7.5pt;font-weight:600;color:#5c6976;";
        StringBuilder s = new StringBuilder("<style>@page{size:").append(tamano).append(";margin:13mm 0 15mm;");
        if (pieIzquierda != null && !pieIzquierda.isBlank()) {
            s.append("@bottom-left{content:\"").append(css(pieIzquierda)).append("\";padding-left:12mm;letter-spacing:.06em;").append(caja).append('}');
        }
        if (pieCentro != null && !pieCentro.isBlank()) {
            s.append("@bottom-center{content:\"").append(css(pieCentro)).append("\";").append(caja).append('}');
        }
        s.append("@bottom-right{content:\"Página \" counter(page) \" de \" counter(pages);padding-right:12mm;").append(caja).append('}');
        s.append("}@page:first{margin-top:0;}</style>");
        return s.toString();
    }

    private static String css(String t) {
        return t.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", " ");
    }

    /**
     * Banda azul noche de la primera página.
     *
     * @param logo     src del logo (data URI) o vacío
     * @param cliente  true si el logo es de un cliente (se muestra como sello, sin recolorear)
     * @param titulo   título del documento (texto plano)
     * @param subHtml  línea bajo el título (HTML ya escapado) o null
     * @param metaHtml bloque derecho (HTML ya escapado) o null
     */
    public String banda(String logo, boolean cliente, String titulo, String subHtml, String metaHtml) {
        StringBuilder s = new StringBuilder("<header class=\"mx-banda\"><div class=\"mx-banda-izq\">");
        if (logo != null && !logo.isEmpty()) {
            s.append("<img class=\"").append(cliente ? "mx-logo-cliente" : "mx-logo").append("\" src=\"").append(logo).append("\" alt=\"")
                    .append(cliente ? "Logo del cliente" : "INEES").append("\">");
        }
        s.append("<div><h1 class=\"mx-titulo\">").append(Conv.h(titulo)).append("</h1>");
        if (subHtml != null && !subHtml.isEmpty()) s.append("<p class=\"mx-sub\">").append(subHtml).append("</p>");
        s.append("</div></div>");
        if (metaHtml != null && !metaHtml.isEmpty()) s.append("<div class=\"mx-meta\">").append(metaHtml).append("</div>");
        return s.append(franjas()).append("</header>").toString();
    }

    public String franjas() {
        return "<span class=\"mx-franjas\" aria-hidden=\"true\"><i></i><i></i><i></i></span>";
    }

    /** Las tres franjas en pequeño, delante de un título de sección. */
    public String trazo() {
        return "<span class=\"mx-trazo\" aria-hidden=\"true\"><i></i><i></i><i></i></span>";
    }

    /** Ícono Lucide en línea (trazo 2, color del texto). Reemplaza los emojis de las plantillas PHP. */
    public String icono(String nombre) {
        return icono(nombre, "mx-i");
    }

    public String icono(String nombre, String clase) {
        String cuerpo = iconos().getOrDefault(nombre, "");
        return "<svg class=\"" + clase + "\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" "
                + "stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\">" + cuerpo + "</svg>";
    }

    /** Todos los íconos como JSON {nombre: svg}, para las plantillas que se arman con JavaScript. */
    public Map<String, String> iconosSvg() {
        Map<String, String> r = new LinkedHashMap<>();
        iconos().keySet().forEach(k -> r.put(k, icono(k)));
        return r;
    }

    private Map<String, String> iconos() {
        if (iconos == null) {
            try {
                iconos = JSON.readValue(texto("plantillas/marca/iconos.json"), new TypeReference<LinkedHashMap<String, String>>() {
                });
            } catch (Exception e) {
                iconos = Map.of();
            }
        }
        return iconos;
    }
}
