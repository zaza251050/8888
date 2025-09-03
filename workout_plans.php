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

switch($method) {
    case 'GET':
        if (isset($_GET['id'])) {
            // Get single plan
            $stmt = $pdo->prepare("
                SELECT wp.*, 
                       COUNT(we.id) as exercise_count
                FROM workout_plans wp
                LEFT JOIN workout_exercises we ON wp.id = we.plan_id
                WHERE wp.id = ? AND wp.user_id = ?
                GROUP BY wp.id
            ");
            $stmt->execute([$_GET['id'], $user_id]);
            $plan = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$plan) {
                http_response_code(404);
                echo json_encode(['error' => 'ไม่พบแผนการออกกำลังกาย']);
                exit;
            }
            
            // Get exercises for this plan
            $stmt = $pdo->prepare("
                SELECT * FROM workout_exercises 
                WHERE plan_id = ? 
                ORDER BY day_of_week, order_index
            ");
            $stmt->execute([$_GET['id']]);
            $plan['exercises'] = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            echo json_encode($plan);
        } else {
            // Get all plans
            $stmt = $pdo->prepare("
                SELECT wp.*, 
                       COUNT(we.id) as exercise_count
                FROM workout_plans wp
                LEFT JOIN workout_exercises we ON wp.id = we.plan_id
                WHERE wp.user_id = ?
                GROUP BY wp.id
                ORDER BY wp.created_at DESC
            ");
            $stmt->execute([$user_id]);
            $plans = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode($plans);
        }
        break;

    case 'POST':
        $data = json_decode(file_get_contents('php://input'), true);
        if (!isset($data['plan_name']) || !isset($data['start_date']) || !isset($data['end_date'])) {
            http_response_code(400);
            echo json_encode(['error' => 'ข้อมูลไม่ครบถ้วน']);
            exit;
        }
        
        $stmt = $pdo->prepare("
            INSERT INTO workout_plans (user_id, plan_name, description, start_date, end_date)
            VALUES (?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $user_id,
            $data['plan_name'],
            $data['description'] ?? '',
            $data['start_date'],
            $data['end_date']
        ]);
        $plan_id = $pdo->lastInsertId();
        
        // Add exercises if provided
        if (isset($data['exercises']) && is_array($data['exercises'])) {
            foreach ($data['exercises'] as $exercise) {
                $stmt = $pdo->prepare("
                    INSERT INTO workout_exercises
                    (plan_id, exercise_name, sets, reps, duration_minutes, rest_minutes, day_of_week, order_index)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                ");
                $stmt->execute([
                    $plan_id,
                    $exercise['exercise_name'],
                    $exercise['sets'] ?? 1,
                    $exercise['reps'] ?? 10,
                    $exercise['duration_minutes'] ?? 0,
                    $exercise['rest_minutes'] ?? 1,
                    $exercise['day_of_week'] ?? 'monday',
                    $exercise['order_index'] ?? 0
                ]);
            }
        }
        
        echo json_encode(['id' => $plan_id, 'message' => 'สร้างแผนการออกกำลังกายสำเร็จ']);
        break;

    case 'PUT':
        if (!isset($_GET['id'])) {
            http_response_code(400);
            echo json_encode(['error' => 'ไม่ระบุ ID แผน']);
            exit;
        }
        
        $data = json_decode(file_get_contents('php://input'), true);
        $stmt = $pdo->prepare("
            UPDATE workout_plans 
            SET plan_name = ?, description = ?, start_date = ?, end_date = ?, status = ?
            WHERE id = ? AND user_id = ?
        ");
        $stmt->execute([
            $data['plan_name'],
            $data['description'] ?? '',
            $data['start_date'],
            $data['end_date'],
            $data['status'] ?? 'active',
            $_GET['id'],
            $user_id
        ]);
        
        echo json_encode(['message' => 'อัปเดตแผนการออกกำลังกายสำเร็จ']);
        break;

    case 'DELETE':
        if (!isset($_GET['id'])) {
            http_response_code(400);
            echo json_encode(['error' => 'ไม่ระบุ ID แผน']);
            exit;
        }
        
        $stmt = $pdo->prepare("DELETE FROM workout_plans WHERE id = ? AND user_id = ?");
        $stmt->execute([$_GET['id'], $user_id]);
        
        echo json_encode(['message' => 'ลบแผนการออกกำลังกายสำเร็จ']);
        break;

    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}
?>
