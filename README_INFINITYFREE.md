# คู่มือการติดตั้งระบบ Login บน InfinityFree

## ขั้นตอนการติดตั้ง

### 1. สร้างฐานข้อมูลใน InfinityFree

1. เข้าสู่ InfinityFree Control Panel
2. ไปที่ "MySQL Databases"
3. สร้างฐานข้อมูลใหม่:
   - Database Name: `health_app` (หรือชื่อที่คุณต้องการ)
   - Username: `your_username` (หรือชื่อที่คุณต้องการ)
   - Password: `your_password` (รหัสผ่านที่ปลอดภัย)
4. บันทึกข้อมูลเหล่านี้ไว้

### 2. แก้ไขไฟล์ config.php

เปิดไฟล์ `config.php` และแก้ไขข้อมูลการเชื่อมต่อ:

```php
$host = 'sql.infinityfree.com'; // หรือค่าที่ได้จาก InfinityFree
$dbname = 'health_app'; // ชื่อฐานข้อมูลที่คุณสร้าง
$username = 'your_username'; // username ที่ได้จาก InfinityFree
$password = 'your_password'; // password ที่ได้จาก InfinityFree
```

### 3. อัปโหลดไฟล์

อัปโหลดไฟล์ทั้งหมดไปยัง InfinityFree hosting:
- ไฟล์ HTML, CSS, JS
- ไฟล์ PHP
- ไฟล์ .htaccess

### 4. ทดสอบการเชื่อมต่อ

1. เข้าไปที่ `yourdomain.com/test_connection.php`
2. ตรวจสอบว่าการเชื่อมต่อสำเร็จ
3. หากสำเร็จ จะมีข้อมูลทดสอบอัตโนมัติ

### 5. ทดสอบระบบ Login

1. ไปที่ `yourdomain.com/login.html`
2. ใช้ข้อมูลทดสอบ:
   - อีเมล: `test@example.com`
   - รหัสผ่าน: `123456`
3. หรือสมัครสมาชิกใหม่

## การแก้ไขปัญหา

### ปัญหา: ไม่สามารถเชื่อมต่อฐานข้อมูลได้

**วิธีแก้:**
1. ตรวจสอบข้อมูลใน `config.php`
2. ตรวจสอบว่าสร้างฐานข้อมูลใน InfinityFree แล้ว
3. ตรวจสอบ username และ password
4. ตรวจสอบชื่อฐานข้อมูล

### ปัญหา: Session ไม่ทำงาน

**วิธีแก้:**
1. ตรวจสอบไฟล์ `.htaccess`
2. ตรวจสอบการตั้งค่า session ใน `config.php`
3. ตรวจสอบว่า PHP session เปิดใช้งาน

### ปัญหา: CORS Error

**วิธีแก้:**
1. ตรวจสอบไฟล์ `.htaccess`
2. ตรวจสอบ header ในไฟล์ PHP
3. ตรวจสอบการตั้งค่า Access-Control-Allow-Origin

### ปัญหา: ระบบ Login ไม่ตอบสนอง

**วิธีแก้:**
1. ตรวจสอบ Console ใน Developer Tools
2. ตรวจสอบ Network tab สำหรับ error
3. ตรวจสอบไฟล์ error log ของ InfinityFree

## ข้อมูลสำคัญ

### ไฟล์ที่สำคัญ:
- `config.php` - การตั้งค่าฐานข้อมูล
- `.htaccess` - การตั้งค่า server
- `login.php` - ระบบเข้าสู่ระบบ
- `register.php` - ระบบสมัครสมาชิก
- `check_auth.php` - ตรวจสอบสถานะ
- `logout.php` - ออกจากระบบ

### การตั้งค่า Session:
- Session timeout: 30 นาที
- Cookie secure: ปิด (สำหรับ HTTP)
- Cookie httponly: เปิด

### ความปลอดภัย:
- รหัสผ่านเข้ารหัสด้วย `password_hash()`
- ป้องกัน SQL Injection ด้วย Prepared Statements
- ตรวจสอบรูปแบบอีเมล
- ตรวจสอบความยาวรหัสผ่าน

## การบำรุงรักษา

### การสำรองข้อมูล:
1. สำรองฐานข้อมูลผ่าน phpMyAdmin
2. สำรองไฟล์ PHP และ HTML
3. เก็บข้อมูลการตั้งค่าไว้

### การอัปเดต:
1. ตรวจสอบเวอร์ชัน PHP
2. อัปเดตโค้ดตามความจำเป็น
3. ทดสอบหลังการอัปเดต

## การติดต่อ

หากมีปัญหาในการติดตั้ง กรุณาตรวจสอบ:
1. InfinityFree Documentation
2. PHP Documentation
3. MySQL Documentation

---

**หมายเหตุ:** ไฟล์นี้ใช้สำหรับ InfinityFree hosting เท่านั้น สำหรับ hosting อื่นๆ อาจต้องปรับการตั้งค่าเพิ่มเติม
