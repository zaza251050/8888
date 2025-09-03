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

// Use default user ID for demo (no authentication required)
$user_id = 1;

$method = $_SERVER['REQUEST_METHOD'];

switch($method) {
    case 'GET':
        if (isset($_GET['plan_id'])) {
            $stmt = $pdo->prepare("
                SELECT we.* FROM workout_exercises we
                JOIN workout_plans wp ON we.plan_id = wp.id
                WHERE we.plan_id = ? AND wp.user_id = ?
                ORDER BY we.day_of_week, we.order_index
            ");
            $stmt->execute([$_GET['plan_id'], $user_id]);
            $exercises = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode($exercises);
        } else {
            http_response_code(400);
            echo json_encode(['error' => 'ไม่ระบุ plan_id']);
        }
        break;

    case 'POST':
        $data = json_decode(file_get_contents('php://input'), true);
        if (!isset($data['plan_id']) || !isset($data['exercise_name'])) {
            http_response_code(400);
            echo json_encode(['error' => 'ข้อมูลไม่ครบถ้วน']);
            exit;
        }
        
        // Check if plan belongs to user
        $stmt = $pdo->prepare("SELECT id FROM workout_plans WHERE id = ? AND user_id = ?");
        $stmt->execute([$data['plan_id'], $user_id]);
        if (!$stmt->fetch()) {
            http_response_code(403);
            echo json_encode(['error' => 'ไม่มีสิทธิ์เข้าถึงแผนนี้']);
            exit;
        }
        
        $stmt = $pdo->prepare("
            INSERT INTO workout_exercises
            (plan_id, exercise_name, sets, reps, duration_minutes, rest_minutes, day_of_week, order_index)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $data['plan_id'],
            $data['exercise_name'],
            $data['sets'] ?? 1,
            $data['reps'] ?? 10,
            $data['duration_minutes'] ?? 0,
            $data['rest_minutes'] ?? 1,
            $data['day_of_week'] ?? 'monday',
            $data['order_index'] ?? 0
        ]);
        $exercise_id = $pdo->lastInsertId();
        
        echo json_encode(['id' => $exercise_id, 'message' => 'เพิ่มรายการออกกำลังกายสำเร็จ']);
        break;

    case 'PUT':
        if (!isset($_GET['id'])) {
            http_response_code(400);
            echo json_encode(['error' => 'ไม่ระบุ ID exercise']);
            exit;
        }
        
        $data = json_decode(file_get_contents('php://input'), true);
        $stmt = $pdo->prepare("
            UPDATE workout_exercises we
            JOIN workout_plans wp ON we.plan_id = wp.id
            SET we.exercise_name = ?, we.sets = ?, we.reps = ?, 
                we.duration_minutes = ?, we.rest_minutes = ?, we.day_of_week = ?, we.order_index = ?
            WHERE we.id = ? AND wp.user_id = ?
        ");
        $stmt->execute([
            $data['exercise_name'],
            $data['sets'] ?? 1,
            $data['reps'] ?? 10,
            $data['duration_minutes'] ?? 0,
            $data['rest_minutes'] ?? 1,
            $data['day_of_week'] ?? 'monday',
            $data['order_index'] ?? 0,
            $_GET['id'],
            $user_id
        ]);
        
        echo json_encode(['message' => 'อัปเดตรายการออกกำลังกายสำเร็จ']);
        break;

    case 'DELETE':
        if (!isset($_GET['id'])) {
            http_response_code(400);
            echo json_encode(['error' => 'ไม่ระบุ ID exercise']);
            exit;
        }
        
        $stmt = $pdo->prepare("
            DELETE we FROM workout_exercises we
            JOIN workout_plans wp ON we.plan_id = wp.id
            WHERE we.id = ? AND wp.user_id = ?
        ");
        $stmt->execute([$_GET['id'], $user_id]);
        
        echo json_encode(['message' => 'ลบรายการออกกำลังกายสำเร็จ']);
        break;

    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}
?>
