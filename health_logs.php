<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

// Use central DB config ($pdo)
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
        $where_conditions = ["hl.user_id = ?"];
        $params = [$user_id];
        
        // Filter by date
        if (isset($_GET['date'])) {
            $where_conditions[] = "hl.log_date = ?";
            $params[] = $_GET['date'];
        }
        
        // Filter by date range
        if (isset($_GET['start_date']) && isset($_GET['end_date'])) {
            $where_conditions[] = "hl.log_date BETWEEN ? AND ?";
            $params[] = $_GET['start_date'];
            $params[] = $_GET['end_date'];
        }

        // (ลบระบบค้นหาคีย์เวิร์ดออก)
        
        $where_clause = implode(" AND ", $where_conditions);
        
        // If requesting single ID, return that record only
        if (isset($_GET['id'])) {
            $stmt = $pdo->prepare("SELECT hl.* FROM health_logs hl WHERE hl.id = ? AND hl.user_id = ? LIMIT 1");
            $stmt->execute([$_GET['id'], $user_id]);
            $log = $stmt->fetch(PDO::FETCH_ASSOC);
            echo json_encode($log ?: ['error' => 'ไม่พบบันทึกที่ระบุ']);
            break;
        }

        $stmt = $pdo->prepare("
            SELECT hl.* FROM health_logs hl
            WHERE $where_clause
            ORDER BY hl.log_date DESC, hl.id DESC
        ");
        $stmt->execute($params);
        $logs = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Return summary if requested
        if (isset($_GET['summary']) && $_GET['summary'] === 'true') {
            $summary = [
                'total_records' => count($logs),
                'latest_weight' => null,
                'weight_change' => null,
                'average_weight' => null,
                'weight_trend' => []
            ];
            
            if (count($logs) > 0) {
                // Get weight data for calculations
                $weight_logs = array_filter($logs, function($log) {
                    return isset($log['weight']) && $log['weight'] > 0;
                });
                
                if (count($weight_logs) > 0) {
                    // Sort by date
                    usort($weight_logs, function($a, $b) {
                        return strtotime($a['log_date']) - strtotime($b['log_date']);
                    });
                    
                    $summary['latest_weight'] = end($weight_logs)['weight'];
                    $summary['average_weight'] = array_sum(array_column($weight_logs, 'weight')) / count($weight_logs);
                    
                    // Calculate weight change (latest - earliest)
                    if (count($weight_logs) > 1) {
                        $summary['weight_change'] = end($weight_logs)['weight'] - reset($weight_logs)['weight'];
                    }
                    
                    // Get weight trend (last 7 records)
                    $recent_logs = array_slice($weight_logs, -7);
                    $summary['weight_trend'] = array_map(function($log) {
                        return [
                            'date' => $log['log_date'],
                            'weight' => $log['weight']
                        ];
                    }, $recent_logs);
                }
            }
            
            echo json_encode($summary);
        } else {
            echo json_encode($logs);
        }
        break;

    case 'POST':
        $data = json_decode(file_get_contents('php://input'), true);
        if (!isset($data['log_date'])) {
            http_response_code(400);
            echo json_encode(['error' => 'ข้อมูลไม่ครบถ้วน']);
            exit;
        }
        
        // Check for duplicate date
        $stmt = $pdo->prepare("SELECT id FROM health_logs WHERE user_id = ? AND log_date = ?");
        $stmt->execute([$user_id, $data['log_date']]);
        if ($stmt->fetch()) {
            http_response_code(400);
            echo json_encode(['error' => 'มีข้อมูลสำหรับวันที่นี้แล้ว']);
            exit;
        }
        
        $stmt = $pdo->prepare("
            INSERT INTO health_logs
            (user_id, log_date, weight, body_fat_percentage, muscle_mass, 
             blood_pressure_systolic, blood_pressure_diastolic, heart_rate,
             sleep_hours, water_intake_liters, mood, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $user_id,
            $data['log_date'],
            $data['weight'] ?? null,
            $data['body_fat_percentage'] ?? null,
            $data['muscle_mass'] ?? null,
            $data['blood_pressure_systolic'] ?? null,
            $data['blood_pressure_diastolic'] ?? null,
            $data['heart_rate'] ?? null,
            $data['sleep_hours'] ?? null,
            $data['water_intake_liters'] ?? null,
            $data['mood'] ?? null,
            $data['notes'] ?? ''
        ]);
        $log_id = $pdo->lastInsertId();
        
        echo json_encode(['id' => $log_id, 'message' => 'บันทึกข้อมูลสุขภาพสำเร็จ']);
        break;

    case 'PUT':
        if (!isset($_GET['id'])) {
            http_response_code(400);
            echo json_encode(['error' => 'ไม่ระบุ ID log']);
            exit;
        }
        
        $data = json_decode(file_get_contents('php://input'), true);
        // Update without touching log_date
        $stmt = $pdo->prepare("
            UPDATE health_logs 
            SET weight = ?, body_fat_percentage = ?, muscle_mass = ?,
                blood_pressure_systolic = ?, blood_pressure_diastolic = ?, heart_rate = ?,
                sleep_hours = ?, water_intake_liters = ?, mood = ?, notes = ?
            WHERE id = ? AND user_id = ?
        ");
        $stmt->execute([
            $data['weight'] ?? null,
            $data['body_fat_percentage'] ?? null,
            $data['muscle_mass'] ?? null,
            $data['blood_pressure_systolic'] ?? null,
            $data['blood_pressure_diastolic'] ?? null,
            $data['heart_rate'] ?? null,
            $data['sleep_hours'] ?? null,
            $data['water_intake_liters'] ?? null,
            $data['mood'] ?? null,
            $data['notes'] ?? '',
            $_GET['id'],
            $user_id
        ]);
        
        echo json_encode(['message' => 'อัปเดตข้อมูลสุขภาพสำเร็จ']);
        break;

    case 'DELETE':
        if (!isset($_GET['id'])) {
            http_response_code(400);
            echo json_encode(['error' => 'ไม่ระบุ ID log']);
            exit;
        }
        
        $stmt = $pdo->prepare("DELETE FROM health_logs WHERE id = ? AND user_id = ?");
        $stmt->execute([$_GET['id'], $user_id]);
        
        echo json_encode(['message' => 'ลบข้อมูลสุขภาพสำเร็จ']);
        break;

    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}
?>
