<?php
// ไฟล์ทดสอบการเชื่อมต่อฐานข้อมูล
header('Content-Type: application/json; charset=utf-8');

try {
    // ทดสอบการเชื่อมต่อ
    require_once 'config.php';
    
    // ทดสอบการ query
    $stmt = $pdo->query("SELECT COUNT(*) as user_count FROM users");
    $result = $stmt->fetch();
    
    echo json_encode([
        'success' => true,
        'message' => 'การเชื่อมต่อฐานข้อมูลสำเร็จ',
        'user_count' => $result['user_count'],
        'database_info' => [
            'host' => $host ?? 'ไม่ระบุ',
            'database' => $dbname ?? 'ไม่ระบุ',
            'username' => $username ?? 'ไม่ระบุ'
        ]
    ]);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => 'เกิดข้อผิดพลาดในการเชื่อมต่อ',
        'details' => $e->getMessage()
    ]);
}
?> 