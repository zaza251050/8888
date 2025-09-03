<?php
// ไฟล์ debug สำหรับตรวจสอบปัญหาการ login
header('Content-Type: text/html; charset=utf-8');

echo "<h2>🔍 Debug การ Login</h2>";

try {
    require_once 'config.php';
    echo "<p style='color: green;'>✅ การเชื่อมต่อฐานข้อมูลสำเร็จ</p>";
    
    // ตรวจสอบข้อมูลในตาราง users
    $stmt = $pdo->query("SELECT id, name, email, password, created_at FROM users");
    $users = $stmt->fetchAll();
    
    if ($users) {
        echo "<h3>👥 ผู้ใช้ในระบบ:</h3>";
        echo "<table border='1' style='border-collapse: collapse; width: 100%;'>";
        echo "<tr><th>ID</th><th>ชื่อ</th><th>อีเมล</th><th>รหัสผ่าน (Hash)</th><th>วันที่สร้าง</th></tr>";
        
        foreach ($users as $user) {
            echo "<tr>";
            echo "<td>{$user['id']}</td>";
            echo "<td>{$user['name']}</td>";
            echo "<td>{$user['email']}</td>";
            echo "<td style='font-size: 10px; max-width: 200px; word-break: break-all;'>{$user['password']}</td>";
            echo "<td>{$user['created_at']}</td>";
            echo "</tr>";
        }
        echo "</table>";
        
        // ทดสอบการ verify password
        echo "<h3>🔐 ทดสอบการ Verify Password:</h3>";
        foreach ($users as $user) {
            $testPassword = 'test123'; // รหัสผ่านที่ใช้ทดสอบ
            $isValid = password_verify($testPassword, $user['password']);
            
            echo "<p>";
            echo "<strong>อีเมล:</strong> {$user['email']}<br>";
            echo "<strong>รหัสผ่านทดสอบ:</strong> {$testPassword}<br>";
            echo "<strong>ผลการตรวจสอบ:</strong> ";
            if ($isValid) {
                echo "<span style='color: green;'>✅ ถูกต้อง</span>";
            } else {
                echo "<span style='color: red;'>❌ ไม่ถูกต้อง</span>";
            }
            echo "</p>";
        }
        
    } else {
        echo "<p style='color: red;'>❌ ไม่มีผู้ใช้ในระบบ</p>";
    }
    
} catch (Exception $e) {
    echo "<p style='color: red;'>❌ เกิดข้อผิดพลาด: " . $e->getMessage() . "</p>";
}

echo "<hr>";
echo "<h3>📝 ข้อมูลสำหรับทดสอบ Login:</h3>";
echo "<p><strong>อีเมล:</strong> test@example.com</p>";
echo "<p><strong>รหัสผ่าน:</strong> test123</p>";

echo "<hr>";
echo "<h3>🧪 ทดสอบ Login API:</h3>";
echo "<form id='testForm' style='border: 1px solid #ccc; padding: 20px; border-radius: 5px;'>";
echo "<p><label>อีเมล: <input type='email' id='testEmail' value='test@example.com' style='width: 300px;'></label></p>";
echo "<p><label>รหัสผ่าน: <input type='password' id='testPassword' value='test123' style='width: 300px;'></label></p>";
echo "<p><button type='submit'>ทดสอบ Login</button></p>";
echo "</form>";
echo "<div id='result' style='margin-top: 20px; padding: 10px; border-radius: 5px;'></div>";

echo "<script>
document.getElementById('testForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const email = document.getElementById('testEmail').value;
    const password = document.getElementById('testPassword').value;
    const resultDiv = document.getElementById('result');
    
    resultDiv.innerHTML = 'กำลังทดสอบ...';
    
    try {
        const response = await fetch('login.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: 'email=' + encodeURIComponent(email) + '&password=' + encodeURIComponent(password)
        });
        
        const data = await response.json();
        
        if (data.success) {
            resultDiv.innerHTML = '<div style=\"background: #d4edda; color: #155724; padding: 10px; border-radius: 5px;\">✅ ' + data.message + '</div>';
            resultDiv.innerHTML += '<pre>' + JSON.stringify(data, null, 2) + '</pre>';
        } else {
            resultDiv.innerHTML = '<div style=\"background: #f8d7da; color: #721c24; padding: 10px; border-radius: 5px;\">❌ ' + data.error + '</div>';
        }
        
    } catch (error) {
        resultDiv.innerHTML = '<div style=\"background: #f8d7da; color: #721c24; padding: 10px; border-radius: 5px;\">❌ เกิดข้อผิดพลาด: ' + error.message + '</div>';
    }
});
</script>";
?>
