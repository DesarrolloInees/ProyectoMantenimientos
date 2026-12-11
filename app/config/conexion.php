<?php
// app/config/conexion.php

// Configuración de correo centralizada mediante Microsoft Graph API
// (OAuth2 client credentials — autenticación moderna, compatible con Security Defaults).
// Los secretos SIEMPRE vienen de variables de entorno / .env (cargado con vlucas/phpdotenv).
// No poner credenciales reales en este archivo ni en ningún controlador.
function graphEnv(string $key, $default = null)
{
    $val = getenv($key);
    if ($val !== false && $val !== '') {
        return $val;
    }
    if (isset($_ENV[$key]) && $_ENV[$key] !== '') {
        return $_ENV[$key];
    }
    if (isset($_SERVER[$key]) && $_SERVER[$key] !== '') {
        return $_SERVER[$key];
    }
    return $default;
}

class Conexion
{
    // Configuración de base de datos
    private $host = 'localhost';
    private $db_name = 'inees_mantenimientos';
    private $username = 'root';
    private $password = '';
    private $port = '3306';

    public $conn;

    public function getConexion()
    {
        $this->conn = null;

        try {
            $dsn = "mysql:host=" . $this->host .
                ";port=" . $this->port .
                ";dbname=" . $this->db_name .
                ";charset=utf8mb4";

            $this->conn = new PDO(
                $dsn,
                $this->username,
                $this->password,
                [
                    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                    PDO::ATTR_EMULATE_PREPARES => false,
                ]
            );
        } catch (PDOException $e) {
            echo "Error de conexión: " . $e->getMessage();
            exit;
        }

        return $this->conn;
    }
}

/**
 * Configuración de la cuenta remitente para Microsoft Graph.
 * Centralizada para evitar credenciales dispersas en los controladores.
 *
 * Lee únicamente de variables de entorno / .env:
 *   MS_TENANT_ID, MS_CLIENT_ID, MS_CLIENT_SECRET, MS_MAIL_FROM, MS_MAIL_FROM_NAME
 */
function getGraphMailConfig(): array
{
    $tenantId     = (string) graphEnv('MS_TENANT_ID', '');
    $clientId     = (string) graphEnv('MS_CLIENT_ID', '');
    $clientSecret = (string) graphEnv('MS_CLIENT_SECRET', '');
    $from         = (string) graphEnv('MS_MAIL_FROM', '');
    $fromName     = (string) graphEnv('MS_MAIL_FROM_NAME', 'Sistema I-Nexis');

    if ($tenantId === '' || $clientId === '' || $clientSecret === '' || $from === '') {
        throw new RuntimeException(
            'Faltan variables MS_TENANT_ID / MS_CLIENT_ID / MS_CLIENT_SECRET / MS_MAIL_FROM en el .env. ' .
            'Configúralas sin commitear secretos (.env ya está en .gitignore).'
        );
    }

    return [
        'tenant_id'     => $tenantId,
        'client_id'     => $clientId,
        'client_secret' => $clientSecret,
        'from'          => $from,
        'from_name'     => $fromName,
    ];
}

/**
 * Obtiene (y cachea en memoria durante la petición) un access token de Microsoft Graph
 * usando el flujo OAuth2 client credentials de la aplicación registrada en Entra ID.
 */
function obtenerTokenGraph(): string
{
    static $tokenCache = null; // ['token' => string, 'exp' => int]

    $ahora = time();
    if ($tokenCache !== null && $tokenCache['exp'] > $ahora + 60) {
        return $tokenCache['token'];
    }

    $cfg = getGraphMailConfig();
    $url = 'https://login.microsoftonline.com/' . rawurlencode($cfg['tenant_id']) . '/oauth2/v2.0/token';

    $payload = [
        'grant_type'    => 'client_credentials',
        'client_id'     => $cfg['client_id'],
        'client_secret' => $cfg['client_secret'],
        'scope'         => 'https://graph.microsoft.com/.default',
    ];

    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => http_build_query($payload),
        CURLOPT_HTTPHEADER     => ['Content-Type: application/x-www-form-urlencoded'],
        CURLOPT_TIMEOUT        => 30,
        CURLOPT_CONNECTTIMEOUT => 15,
    ]);

    $response  = curl_exec($ch);
    $httpCode  = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlError = curl_error($ch);
    curl_close($ch);

    if ($response === false || $httpCode !== 200) {
        $detalle = is_string($response) ? substr($response, 0, 500) : '';
        throw new RuntimeException("No se pudo obtener el token de Microsoft Graph (HTTP $httpCode). $curlError $detalle");
    }

    $data = json_decode($response, true);
    if (!is_array($data) || !isset($data['access_token'])) {
        throw new RuntimeException('Respuesta del token sin access_token: ' . substr((string) $response, 0, 500));
    }

    $expiresIn  = isset($data['expires_in']) ? (int) $data['expires_in'] : 3600;
    $tokenCache = ['token' => (string) $data['access_token'], 'exp' => $ahora + $expiresIn];

    return $tokenCache['token'];
}

/**
 * Envía un correo HTML mediante Microsoft Graph API (POST /users/{remitente}/sendMail).
 * Autenticación moderna OAuth2 con la App registrada en Entra ID (compatible con Security Defaults).
 *
 * @param string|array $destinatarios  Correo o correos destino (string separado por , o ;, o array).
 * @param string       $asunto         Asunto del correo.
 * @param string       $cuerpoHtml     Cuerpo del correo en HTML.
 * @param string|null  $textoAlternativo Texto plano opcional (fallback).
 * @param array        $opciones       Opcionales: 'cc' (array), 'bcc' (array), 'from_name' (string),
 *                                     'adjuntos' (array de ['ruta'=>..,'nombre'=>..] o ['nombre'=>..,'contenido_base64'=>..]).
 * @return bool        true si Microsoft aceptó el envío (HTTP 202).
 * @throws RuntimeException si la configuración, el token o el envío fallan.
 */
function enviarCorreoGraph($destinatarios, string $asunto, string $cuerpoHtml, ?string $textoAlternativo = null, array $opciones = []): bool
{
    $cfg = getGraphMailConfig();

    // Normalizar destinatarios: acepta un string separado por , o ; , o un array
    if (is_string($destinatarios)) {
        $destinatarios = preg_split('/[;,]+/', $destinatarios);
    }

    $toRecipients = [];
    foreach ((array) $destinatarios as $correo) {
        $correoLimpio = trim((string) $correo);
        if ($correoLimpio !== '' && filter_var($correoLimpio, FILTER_VALIDATE_EMAIL)) {
            $toRecipients[] = ['emailAddress' => ['address' => $correoLimpio]];
        }
    }

    if (empty($toRecipients)) {
        throw new RuntimeException('enviarCorreoGraph: no hay destinatarios válidos.');
    }

    // CC y BCC opcionales
    $ccRecipients = [];
    foreach ((array) ($opciones['cc'] ?? []) as $correo) {
        $correoLimpio = trim((string) $correo);
        if ($correoLimpio !== '' && filter_var($correoLimpio, FILTER_VALIDATE_EMAIL)) {
            $ccRecipients[] = ['emailAddress' => ['address' => $correoLimpio]];
        }
    }
    $bccRecipients = [];
    foreach ((array) ($opciones['bcc'] ?? []) as $correo) {
        $correoLimpio = trim((string) $correo);
        if ($correoLimpio !== '' && filter_var($correoLimpio, FILTER_VALIDATE_EMAIL)) {
            $bccRecipients[] = ['emailAddress' => ['address' => $correoLimpio]];
        }
    }

    // Adjuntos opcionales
    $attachments = [];
    foreach ((array) ($opciones['adjuntos'] ?? []) as $adj) {
        if (is_string($adj) && is_file($adj)) {
            $adj = ['ruta' => $adj];
        }
        if (!is_array($adj)) {
            continue;
        }
        if (!empty($adj['ruta']) && is_file($adj['ruta'])) {
            $contenido = @file_get_contents($adj['ruta']);
            if ($contenido === false) {
                continue;
            }
            $attachments[] = [
                '@odata.type'  => '#microsoft.graph.fileAttachment',
                'name'         => $adj['nombre'] ?? basename($adj['ruta']),
                'contentBytes' => base64_encode($contenido),
            ];
        } elseif (!empty($adj['contenido_base64'])) {
            $attachments[] = [
                '@odata.type'  => '#microsoft.graph.fileAttachment',
                'name'         => $adj['nombre'] ?? 'adjunto',
                'contentBytes' => $adj['contenido_base64'],
            ];
        }
    }

    $mensaje = [
        'subject'      => $asunto,
        'body'         => [
            'contentType' => 'HTML',
            'content'     => $cuerpoHtml,
        ],
        'toRecipients' => $toRecipients,
        'from'         => [
            'emailAddress' => [
                'address' => $cfg['from'],
                'name'    => (string) ($opciones['from_name'] ?? $cfg['from_name']),
            ],
        ],
    ];

    if (!empty($ccRecipients)) {
        $mensaje['ccRecipients'] = $ccRecipients;
    }
    if (!empty($bccRecipients)) {
        $mensaje['bccRecipients'] = $bccRecipients;
    }
    if (!empty($attachments)) {
        $mensaje['attachments'] = $attachments;
    }

    $payload = ['message' => $mensaje];

    $token   = obtenerTokenGraph();
    $urlSend = 'https://graph.microsoft.com/v1.0/users/' . rawurlencode($cfg['from']) . '/sendMail';

    $ch = curl_init($urlSend);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => json_encode($payload, JSON_UNESCAPED_UNICODE),
        CURLOPT_HTTPHEADER     => [
            'Authorization: Bearer ' . $token,
            'Content-Type: application/json',
        ],
        CURLOPT_TIMEOUT        => 30,
        CURLOPT_CONNECTTIMEOUT => 15,
    ]);

    $response  = curl_exec($ch);
    $httpCode  = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlError = curl_error($ch);
    curl_close($ch);

    // Microsoft Graph responde 202 Accepted cuando acepta el envío
    if ($response === false || !in_array($httpCode, [200, 202], true)) {
        $detalle = is_string($response) ? substr($response, 0, 800) : '';
        throw new RuntimeException("Microsoft Graph rechazó el envío (HTTP $httpCode). $curlError $detalle");
    }

    return true;
}
