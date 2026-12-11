<?php
// app/controllers/login/solicitarCodigoControlador.php

if (!defined('ENTRADA_PRINCIPAL')) die("Acceso denegado.");

// 1. IMPORTAR ARCHIVO DE CONEXIÓN (Igual que en tu ejemplo)
require_once __DIR__ . '/../../config/conexion.php';

// 2. El envío de correos se realiza de forma centralizada mediante
//    Microsoft Graph API (ver app/config/conexion.php → enviarCorreoGraph()).

class enviarCodigoControlador
{

    private $modelo;
    private $db; // Variable para guardar la conexión

    public function __construct()
    {
        if (session_status() === PHP_SESSION_NONE) {
            session_start();
        }

        // 3. CONEXIÓN A LA BASE DE DATOS (Tu método)
        $conexionObj = new Conexion();
        $this->db = $conexionObj->getConexion();

        // 4. CARGAR EL MODELO
        // Usamos __DIR__ para asegurar la ruta correcta
        require_once __DIR__ . "/../../models/login/loginModelo.php";

        // Pasamos la conexión ($this->db) al modelo
        $this->modelo = new LoginModelo($this->db);
    }

    public function index()
    {
        $titulo = "Recuperar Contraseña";
        $vistaContenido = "app/views/login/solicitarCodigoVista.php";
        include "app/views/plantillaVista.php";
    }

    public function enviarCodigo()
    {
        if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['email'])) {
            $email = $_POST['email'];
            $usuario = $this->modelo->obtenerUsuarioPorEmail($email);

            if ($usuario) {
                // Lógica de generación de código
                $codigo = random_int(100000, 999999);
                $codigo_hash = password_hash((string)$codigo, PASSWORD_BCRYPT);
                $expiracion = date('Y-m-d H:i:s', time() + 900);

                $this->modelo->guardarCodigoReset($email, $codigo_hash, $expiracion);

                // Enviar el correo
                $this->ejecutarEnvioEmail($email, $codigo);
            }

            // Redirigir
            header('Location: ' . BASE_URL . 'solicitarCodigo/mensajeEnviado');
            exit();
        }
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
