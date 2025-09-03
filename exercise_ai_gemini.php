<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// โหลด GEMINI_API_KEY จาก secrets.php หรือ Environment
$geminiKey = getenv('GEMINI_API_KEY') ?: '';
if (empty($geminiKey) && file_exists(__DIR__ . '/secrets.php')) {
    require_once __DIR__ . '/secrets.php';
    if (defined('GEMINI_API_KEY')) {
        $geminiKey = GEMINI_API_KEY;
    }
}
if (empty($geminiKey)) {
    http_response_code(500);
    echo json_encode(['error' => 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY กรุณาแก้ไข secrets.php หรือกำหนดเป็น Environment variable']);
    exit;
}

// รับ prompt
$prompt = '';
if (!empty($_POST['prompt'])) {
    $prompt = trim($_POST['prompt']);
} else {
    $raw = file_get_contents('php://input');
    if (!empty($raw)) {
        $json = json_decode($raw, true);
        if (json_last_error() === JSON_ERROR_NONE && isset($json['prompt'])) {
            $prompt = trim((string)$json['prompt']);
        }
    }
}

if ($prompt === '') {
    http_response_code(400);
    echo json_encode(['error' => 'กรุณาระบุ prompt']);
    exit;
}

// สร้างคำขอไปยัง Gemini 2.0 Flash
$url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';
$payload = [
    'contents' => [
        [
            'parts' => [
                ['text' => 'คุณคือโค้ชฟิตเนสภาษาไทย ให้แผนออกกำลังกายปลอดภัย เป็นขั้นตอน สรุปอ่านง่าย'],
                ['text' => $prompt]
            ]
        ]
    ]
];

$ch = curl_init($url);
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_HTTPHEADER => [
        'Content-Type: application/json',
        'X-goog-api-key: ' . $geminiKey,
    ],
    CURLOPT_POSTFIELDS => json_encode($payload, JSON_UNESCAPED_UNICODE),
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 45,
]);

$res = curl_exec($ch);
$errno = curl_errno($ch);
$err  = curl_error($ch);
$status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($errno) {
    http_response_code(502);
    echo json_encode(['error' => 'เชื่อมต่อ Gemini ไม่สำเร็จ', 'details' => $err]);
    exit;
}

$data = json_decode($res, true);
if (json_last_error() !== JSON_ERROR_NONE) {
    http_response_code($status ?: 500);
    echo json_encode(['error' => 'รูปแบบคำตอบจาก Gemini ไม่ถูกต้อง', 'raw' => $res]);
    exit;
}

// ดึงข้อความออกมา (โครงสร้าง Gemini)
$answer = '';
if (!empty($data['candidates'][0]['content']['parts'])) {
    foreach ($data['candidates'][0]['content']['parts'] as $p) {
        if (isset($p['text'])) { $answer .= $p['text']; }
    }
}

if ($answer === '') {
    http_response_code(500);
    echo json_encode(['error' => 'ไม่พบข้อความคำตอบจาก Gemini', 'raw' => $data]);
    exit;
}

echo json_encode(['success' => true, 'answer' => $answer]);
?>


