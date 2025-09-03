<?php
// ไฟล์เก็บ API Keys (อย่าลืมเพิ่ม .htaccess เพื่อป้องกันการเข้าถึง)
// คัดลอกจาก secrets.sample.php และใส่คีย์จริง

// Google Gemini API Key
define('GEMINI_API_KEY', 'AIzaSyBZ6zCXM07euOStXsSr6I3ncfJOAdSDEQg'); // คีย์จริง

// OpenAI API Key (ถ้ามี)
define('OPENAI_API_KEY', 'YOUR_OPENAI_API_KEY_HERE'); // ใส่คีย์ OpenAI จริง (ถ้ามี)

// ตัวอย่างการใช้งาน:
// define('GEMINI_API_KEY', 'AIzaSyC...'); // ใส่คีย์จริงจาก Google AI Studio
// define('OPENAI_API_KEY', 'sk-...'); // ใส่คีย์จริงจาก OpenAI
?>
