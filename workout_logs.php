<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE');
header('Access-Control-Allow-Headers: Content-Type');
 
// Central DB config
require_once 'config.php';

// Use default user ID for demo (no authentication required)
$user_id = 1;

$method = $_SERVER['REQUEST_METHOD'];
// Method override support for hosts that don't allow PUT/DELETE
if (isset($_GET['_method']) && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $method = strtoupper($_GET['_method']);
}

switch($method) {
    case 'GET':
        $where_conditions = ["wl.user_id = ?"];
        $params = [$user_id];
        
        // Filter by date range (preferred)
        if (isset($_GET['start_date']) && isset($_GET['end_date'])) {
            $where_conditions[] = "wl.workout_date BETWEEN ? AND ?";
            $params[] = $_GET['start_date'];
            $params[] = $_GET['end_date'];
        } elseif (isset($_GET['date'])) { // backward compatibility
            $where_conditions[] = "wl.workout_date = ?";
            $params[] = $_GET['date'];
        }
        
        // Filter by plan
        if (isset($_GET['plan_id'])) {
            $where_conditions[] = "wl.plan_id = ?";
            $params[] = $_GET['plan_id'];
        }

        // (ลบระบบค้นหาคีย์เวิร์ดออก)
        
        $where_clause = implode(" AND ", $where_conditions);
        
        $stmt = $pdo->prepare("
            SELECT wl.*, wp.plan_name
            FROM workout_logs wl
            LEFT JOIN workout_plans wp ON wl.plan_id = wp.id
            WHERE $where_clause
            ORDER BY wl.workout_date DESC, wl.created_at DESC
        ");
        $stmt->execute($params);
        $logs = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        echo json_encode($logs);
        break;

    case 'POST':
        $data = json_decode(file_get_contents('php://input'), true);
        if (!isset($data['exercise_name']) || !isset($data['workout_date'])) {
            http_response_code(400);
            echo json_encode(['error' => 'ข้อมูลไม่ครบถ้วน']);
            exit;
        }
        
        $stmt = $pdo->prepare("
            INSERT INTO workout_logs
            (user_id, plan_id, exercise_id, exercise_name, sets_completed, reps_completed,
             duration_minutes, weight_used, notes, workout_date)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $user_id,
            $data['plan_id'] ?? null,
            $data['exercise_id'] ?? null,
            $data['exercise_name'],
            $data['sets_completed'] ?? 0,
            $data['reps_completed'] ?? 0,
            $data['duration_minutes'] ?? 0,
            $data['weight_used'] ?? 0,
            $data['notes'] ?? '',
            $data['workout_date']
        ]);
        $log_id = $pdo->lastInsertId();
        
        echo json_encode(['id' => $log_id, 'message' => 'บันทึกการออกกำลังกายสำเร็จ']);
        break;

    case 'PUT':
        if (!isset($_GET['id'])) {
            http_response_code(400);
            echo json_encode(['error' => 'ไม่ระบุ ID log']);
            exit;
        }
        
        $data = json_decode(file_get_contents('php://input'), true);
        $stmt = $pdo->prepare("
            UPDATE workout_logs 
            SET exercise_name = ?, sets_completed = ?, reps_completed = ?, 
                duration_minutes = ?, weight_used = ?, notes = ?, workout_date = ?
            WHERE id = ? AND user_id = ?
        ");
        $stmt->execute([
            $data['exercise_name'],
            $data['sets_completed'] ?? 0,
            $data['reps_completed'] ?? 0,
            $data['duration_minutes'] ?? 0,
            $data['weight_used'] ?? 0,
            $data['notes'] ?? '',
            $data['workout_date'],
            $_GET['id'],
            $user_id
        ]);
        
        echo json_encode(['message' => 'อัปเดตการออกกำลังกายสำเร็จ']);
        break;

    case 'DELETE':
        if (!isset($_GET['id'])) {
            http_response_code(400);
            echo json_encode(['error' => 'ไม่ระบุ ID log']);
            exit;
        }
        
        $stmt = $pdo->prepare("DELETE FROM workout_logs WHERE id = ? AND user_id = ?");
        $stmt->execute([$_GET['id'], $user_id]);
        
        echo json_encode(['message' => 'ลบการออกกำลังกายสำเร็จ']);
        break;

    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}
?>
