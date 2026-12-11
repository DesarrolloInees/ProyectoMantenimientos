<?php
// app/controllers/login/solicitarCodigoControlador.php

if (!defined('ENTRADA_PRINCIPAL')) die("Acceso denegado.");

require_once __DIR__ . '/../../config/conexion.php';

// El envío de correos se realiza de forma centralizada mediante
// Microsoft Graph API (ver app/config/conexion.php → enviarCorreoGraph()).

class solicitarCodigoControlador
{

    private $modelo;
    private $db;

    public function __construct()
    {
        if (session_status() === PHP_SESSION_NONE) {
            session_start();
        }
        $conexionObj = new Conexion();
        $this->db = $conexionObj->getConexion();

        require_once __DIR__ . "/../../models/login/loginModelo.php";
        $this->modelo = new LoginModelo($this->db);
    }

    // --- AQUÍ ESTÁ EL CAMBIO ---
    public function index()
    {
        // NO definimos $vistaContenido ni llamamos a plantillaVista.php

        // Simplemente cargamos la vista "suelta", ya que tiene su propio HTML completo
        require_once "app/views/login/solicitarCodigoVista.php";
    }
    // ---------------------------

    public function enviarCodigo()
    {
        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $email = $_POST['email'];
            $usuario = $this->modelo->obtenerUsuarioPorEmail($email);

            if ($usuario) {
                $codigo = random_int(100000, 999999);
                $codigo_hash = password_hash((string)$codigo, PASSWORD_BCRYPT);
                $expiracion = date('Y-m-d H:i:s', time() + 900); // 15 min

                $this->modelo->guardarCodigoReset($email, $codigo_hash, $expiracion);
                $this->ejecutarEnvioEmail($email, $codigo);
            }

            // Redirigir pasando la acción para mostrar el mensaje de éxito
            header('Location: ' . BASE_URL . 'solicitarCodigo?accion=mensajeEnviado');
            exit();
        }
    }

    // ESTE TAMBIÉN DEBE CARGARSE SOLO (SIN PLANTILLA)
    public function mensajeEnviado()
    {
        require_once "app/views/login/mensajeEnviadoVista.php";
    }

    private function ejecutarEnvioEmail($email, $codigo)
    {
        try {
            $asunto = 'Tu código de recuperación I-Nexis';
            $cuerpoHtml = "Hola,<br><br>Tu código para recuperar tu contraseña es: <b>$codigo</b><br>Expira en 15 min.";
            $textoAlternativo = "Hola, tu código para recuperar tu contraseña es: $codigo. Expira en 15 min.";

            // Envío centralizado vía Microsoft Graph API (OAuth2)
            enviarCorreoGraph([$email], $asunto, $cuerpoHtml, $textoAlternativo);
        } catch (\Throwable $e) {
            error_log("Error enviando código de recuperación (Graph): " . $e->getMessage());
        }
    }
}
