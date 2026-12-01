package co.inees.mantenimientos.core;

/**
 * Port de app/helpers/formatoHorasExtra.php (V-11.02).
 *
 * En la base de datos, registro_horas_extra.total_horas se guarda en DECIMAL
 * (2.75 = 2 horas 45 minutos) para que las sumas y la nómina cuadren.
 * Para MOSTRARLAS se usa notación sexagesimal "H.MM", donde la parte
 * fraccionaria son minutos de 00 a 59 (2.75 -> "2.45").
 */
public final class FormatoHorasExtra {

    private FormatoHorasExtra() {
    }

    /**
     * Horas decimales (base 100) -> "H.MM" (base 60), redondeando al minuto.
     * 1.50 -> "1.30" · 2.75 -> "2.45" · 4.25 -> "4.15" · null/negativo -> "0.00"
     */
    public static String decimalASexagesimal(Object horasDecimal) {
        double h = Conv.toDouble(horasDecimal);
        if (h < 0) h = 0;
        long minutosTotales = Math.round(h * 60);
        return String.format("%d.%02d", minutosTotales / 60, minutosTotales % 60);
    }
}
