<?php
// ตั้งค่า session ก่อนเริ่ม session
if (session_status() === PHP_SESSION_NONE) {
    ini_set('session.cookie_httponly', 1);
    ini_set('session.use_only_cookies', 1);
    ini_set('session.cookie_secure', 0);
    session_start();
}

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once 'config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

try {
    // รองรับได้ทั้ง JSON, x-www-form-urlencoded และ form-data
    $rawBody = file_get_contents('php://input');
    $input = [];

    if (!empty($rawBody)) {
        $decoded = json_decode($rawBody, true);
        if (json_last_error() === JSON_ERROR_NONE && is_array($decoded)) {
            $input = $decoded;
        } else {
            parse_str($rawBody, $parsed);
            if (!empty($parsed)) {
                $input = $parsed;
            }
        }
    }

    if (empty($input) && !empty($_POST)) {
        $input = $_POST;
    }

    $email = trim($input['email'] ?? '');
    $password = $input['password'] ?? '';

    if (empty($email) || empty($password)) {
        http_response_code(400);
        throw new Exception('กรุณากรอกอีเมลและรหัสผ่าน');
    }

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        http_response_code(400);
        throw new Exception('รูปแบบอีเมลไม่ถูกต้อง');
    }

    $stmt = $pdo->prepare("SELECT id, name, email, password FROM users WHERE email = ?");
    $stmt->execute([$email]);
    $user = $stmt->fetch();

    // Debug information
    if (!$user) {
        http_response_code(401);
        throw new Exception('ไม่พบผู้ใช้อีเมล: ' . $email);
    }

    // ตรวจสอบรหัสผ่าน
    $passwordValid = password_verify($password, $user['password']);
    
    if (!$passwordValid) {
        http_response_code(401);
        throw new Exception('รหัสผ่านไม่ถูกต้องสำหรับอีเมล: ' . $email);
    }

    // สร้างและรีเจน session id เพื่อความปลอดภัย
    session_regenerate_id(true);
    $_SESSION['user_id'] = $user['id'];
    $_SESSION['user_name'] = $user['name'];
    $_SESSION['user_email'] = $user['email'];
    $_SESSION['logged_in'] = true;

    echo json_encode([
        'success' => true,
        'message' => 'เข้าสู่ระบบสำเร็จ',
        'user' => [
            'id' => $user['id'],
            'name' => $user['name'],
            'email' => $user['email']
        ]
    ]);

} catch (Exception $e) {
    if (http_response_code() === 200) {
        http_response_code(400);
    }
    
    // Debug information
    $debugInfo = [
        'error' => $e->getMessage(),
        'debug' => [
            'email_received' => $email ?? 'ไม่ได้รับ',
            'password_received' => !empty($password) ? 'ได้รับแล้ว' : 'ไม่ได้รับ',
            'input_data' => $input,
            'post_data' => $_POST,
            'raw_input' => $rawBody ?? 'ไม่มี'
        ]
    ];
    
    echo json_encode($debugInfo);
}
?>