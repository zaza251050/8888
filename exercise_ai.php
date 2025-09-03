<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// ใส่ API Key ของคุณที่นี่ (โหลดจาก secrets.php ถ้ามี) หรือ Environment: OPENAI_API_KEY
$apiKey = getenv('OPENAI_API_KEY') ?: '';
if (empty($apiKey) && file_exists(__DIR__ . '/secrets.php')) {
    require_once __DIR__ . '/secrets.php';
    if (defined('OPENAI_API_KEY')) {
        $apiKey = OPENAI_API_KEY;
    }
}
if (empty($apiKey)) {
    http_response_code(500);
    echo json_encode(['error' => 'ยังไม่ได้ตั้งค่า OPENAI_API_KEY กรุณาแก้ไข secrets.php หรือกำหนดเป็น Environment variable']);
    exit;
}

// รับ prompt จาก FormData หรือ JSON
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
    echo json_encode(['error' => 'กรุณาระบุคำถาม/เงื่อนไขของผู้ใช้ในพารามิเตอร์ prompt']);
    exit;
}

// สร้าง system prompt ให้เป็นโค้ชฟิตเนสที่ปลอดภัย กระชับ และเป็นขั้นตอน
$systemPrompt = 'คุณคือโค้ชฟิตเนสภาษาไทย ให้คำแนะนำการออกกำลังกายอย่างปลอดภัย เหมาะกับระดับผู้ใช้ ระบุจำนวนวัน/สัปดาห์ ระยะเวลา/ครั้ง ประเภทการออกกำลังกาย (คาร์ดิโอ/แรงต้าน/ยืดหยุ่น) พร้อมข้อควรระวังและการวอร์มอัพ-คูลดาวน์ และจัดรูปแบบเป็นหัวข้ออ่านง่าย.';

$payload = [
    'model' => 'gpt-4o-mini',
    'messages' => [
        ['role' => 'system', 'content' => $systemPrompt],
        ['role' => 'user', 'content' => $prompt]
    ],
    'temperature' => 0.6,
];

$ch = curl_init('https://api.openai.com/v1/chat/completions');
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_HTTPHEADER => [
        'Content-Type: application/json',
        'Authorization: Bearer ' . $apiKey,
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
    echo json_encode(['error' => 'เชื่อมต่อผู้ให้บริการ AI ไม่สำเร็จ', 'details' => $err]);
    exit;
}

$data = json_decode($res, true);
if (json_last_error() !== JSON_ERROR_NONE) {
    http_response_code($status ?: 500);
    echo json_encode(['error' => 'รูปแบบคำตอบจาก AI ไม่ถูกต้อง', 'raw' => $res]);
    exit;
}

$answer = $data['choices'][0]['message']['content'] ?? '';
if ($answer === '') {
    http_response_code(500);
    echo json_encode(['error' => 'ไม่พบคำตอบจาก AI']);
    exit;
}

echo json_encode(['success' => true, 'answer' => $answer]);
?>


