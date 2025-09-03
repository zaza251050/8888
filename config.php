<?php
// Database configuration
// สำหรับการทดสอบในเครื่อง local
$host = 'localhost';
$dbname = 'health_app';
$username = 'root';
$password = '';

// สำหรับ InfinityFree (comment ออกเมื่อใช้ local)
// $host = 'sql123.epizy.com';
// $dbname = 'epiz_12345678_health_app';
// $username = 'epiz_12345678';
// $password = 'your_password';

// ตั้งค่า session ก่อนเริ่ม session
if (session_status() === PHP_SESSION_NONE) {
    ini_set('session.cookie_httponly', 1);
    ini_set('session.use_only_cookies', 1);
    ini_set('session.cookie_secure', 0);
}

try {
    $dsn = "mysql:host={$host};port=3306;dbname={$dbname};charset=utf8";
    $pdo = new PDO($dsn, $username, $password, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_PERSISTENT => false,
    ]);

    // สร้างตารางอัตโนมัติถ้ายังไม่มี
    createTablesIfNotExist($pdo);

} catch (PDOException $e) {
    // คืนค่าเป็น JSON เพื่อให้ frontend แสดงผลได้ชัดเจน
    if (!headers_sent()) {
        header('Content-Type: application/json; charset=utf-8');
    }
    http_response_code(500);
    echo json_encode([
        'error' => 'การเชื่อมต่อฐานข้อมูลล้มเหลว',
        'details' => $e->getMessage(),
        'host' => $host,
        'dbname' => $dbname,
        'username' => $username
    ]);
    exit;
}

// ฟังก์ชันสร้างตารางอัตโนมัติ
function createTablesIfNotExist($pdo) {
    try {
        // สร้างตาราง users
        $pdo->exec("CREATE TABLE IF NOT EXISTS `users` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `name` varchar(100) NOT NULL,
            `email` varchar(255) NOT NULL,
            `password` varchar(255) NOT NULL,
            `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
            PRIMARY KEY (`id`),
            UNIQUE KEY `email` (`email`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

        // สร้างตาราง workout_plans
        $pdo->exec("CREATE TABLE IF NOT EXISTS `workout_plans` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `user_id` int(11) NOT NULL,
            `plan_name` varchar(255) NOT NULL,
            `description` text DEFAULT NULL,
            `start_date` date DEFAULT NULL,
            `end_date` date DEFAULT NULL,
            `status` enum('active','completed','paused','cancelled') NOT NULL DEFAULT 'active',
            `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
            `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
            PRIMARY KEY (`id`),
            KEY `user_id` (`user_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

        // สร้างตาราง workout_exercises
        $pdo->exec("CREATE TABLE IF NOT EXISTS `workout_exercises` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `plan_id` int(11) NOT NULL,
            `exercise_name` varchar(255) NOT NULL,
            `sets` int(11) NOT NULL DEFAULT 1,
            `reps` int(11) NOT NULL DEFAULT 0,
            `duration_minutes` int(11) NOT NULL DEFAULT 0,
            `rest_minutes` int(11) NOT NULL DEFAULT 0,
            `day_of_week` varchar(20) NOT NULL DEFAULT 'monday',
            `order_index` int(11) NOT NULL DEFAULT 0,
            `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
            PRIMARY KEY (`id`),
            KEY `plan_id` (`plan_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

        // สร้างตาราง workout_logs
        $pdo->exec("CREATE TABLE IF NOT EXISTS `workout_logs` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `user_id` int(11) NOT NULL,
            `plan_id` int(11) DEFAULT NULL,
            `exercise_id` int(11) DEFAULT NULL,
            `exercise_name` varchar(255) NOT NULL,
            `sets_completed` int(11) NOT NULL DEFAULT 0,
            `reps_completed` int(11) NOT NULL DEFAULT 0,
            `duration_minutes` int(11) NOT NULL DEFAULT 0,
            `weight_used` decimal(8,2) NOT NULL DEFAULT 0.00,
            `notes` text DEFAULT NULL,
            `workout_date` date NOT NULL,
            `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
            `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
            PRIMARY KEY (`id`),
            KEY `user_id` (`user_id`),
            KEY `plan_id` (`plan_id`),
            KEY `exercise_id` (`exercise_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

        // สร้างตาราง health_logs
        $pdo->exec("CREATE TABLE IF NOT EXISTS `health_logs` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `user_id` int(11) NOT NULL,
            `log_date` date NOT NULL,
            `weight` decimal(6,2) DEFAULT NULL,
            `body_fat_percentage` decimal(5,2) DEFAULT NULL,
            `muscle_mass` decimal(6,2) DEFAULT NULL,
            `blood_pressure_systolic` smallint(6) DEFAULT NULL,
            `blood_pressure_diastolic` smallint(6) DEFAULT NULL,
            `heart_rate` smallint(6) DEFAULT NULL,
            `sleep_hours` decimal(4,2) DEFAULT NULL,
            `water_intake_liters` decimal(5,2) DEFAULT NULL,
            `mood` varchar(50) DEFAULT NULL,
            `notes` text DEFAULT NULL,
            `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
            `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
            PRIMARY KEY (`id`),
            UNIQUE KEY `user_log_date_unique` (`user_id`,`log_date`),
            KEY `user_id` (`user_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

        // เพิ่มข้อมูลทดสอบถ้ายังไม่มีผู้ใช้
        $stmt = $pdo->prepare("SELECT COUNT(*) FROM users");
        $stmt->execute();
        if ($stmt->fetchColumn() == 0) {
            // สร้างผู้ใช้ทดสอบ
            $testPassword = password_hash('test123', PASSWORD_DEFAULT);
            $pdo->exec("INSERT INTO users (name, email, password) VALUES ('ผู้ใช้ทดสอบ', 'test@example.com', '{$testPassword}')");
        }

    } catch (PDOException $e) {
        // บันทึก error log แต่ไม่หยุดการทำงาน
        error_log("Error creating tables: " . $e->getMessage());
    }
}
?>