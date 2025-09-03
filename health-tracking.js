// Global variables
let currentUser = {
    id: 1, // Default user ID for demo
    name: 'ผู้ใช้',
    email: 'user@example.com'
};



// โหลดบันทึกสุขภาพ
async function loadHealthLogs() {
    try {
        let url = 'health_logs.php?summary=true';
        const params = [];
        
        if (params.length > 0) {
            url += '&' + params.join('&');
        }
        
        const response = await fetch(url);
        const summary = await response.json();
        
        updateSummary(summary);
        
        // โหลดข้อมูลตาราง
        url = 'health_logs.php';
        
        const tableResponse = await fetch(url);
        const logs = await tableResponse.json();
        
        // อัปเดต cache/ตารางเฉพาะเมื่อมีข้อมูลจากเซิร์ฟเวอร์
        if (Array.isArray(logs) && logs.length > 0) {
            cacheHealthLogs(logs);
            displayHealthTable(logs);
        } else {
            // ถ้าเซิร์ฟเวอร์ตอบว่าง ให้คงผลจาก cache เดิมไว้
            const cached = getCachedLogs();
            if (!cached || cached.length === 0) {
                displayHealthTable([]);
            }
        }
    } catch (error) {
        console.error('Error loading health logs:', error);
        showNotification('เกิดข้อผิดพลาดในการโหลดข้อมูล', 'error');
    }
}

// อัปเดตสรุป
function updateSummary(summary) {
    const latestEl = document.getElementById('latestWeight');
    const changeEl = document.getElementById('weightChange');
    const avgEl = document.getElementById('avgWeight');
    const totalEl = document.getElementById('totalRecords');
    
    totalEl.textContent = summary.total_records ?? 0;
    
    const latest = parseFloat(summary.latest_weight);
    latestEl.textContent = Number.isFinite(latest) ? latest.toFixed(1) : '-';
    
    const change = parseFloat(summary.weight_change);
    if (Number.isFinite(change)) {
        const changeText = change > 0 ? `+${change.toFixed(1)}` : change.toFixed(1);
        changeEl.textContent = changeText;
        changeEl.className = change > 0 ? 'stat-value positive' : 'stat-value negative';
    } else {
        changeEl.textContent = '-';
        changeEl.className = 'stat-value';
    }
    
    const avg = parseFloat(summary.average_weight);
    avgEl.textContent = Number.isFinite(avg) ? avg.toFixed(1) : '-';
}

// แสดงตารางสุขภาพ
function displayHealthTable(logs) {
    const tbody = document.getElementById('healthTableBody');
    tbody.innerHTML = '';
    
    if (logs.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="no-data">ยังไม่มีบันทึกสุขภาพ</td></tr>';
        return;
    }
    
    logs.forEach(log => {
        const row = document.createElement('tr');
        
        const thaiDate = new Date(log.log_date).toLocaleDateString('th-TH');
        
        const moodText = {
            'excellent': 'ยอดเยี่ยม',
            'good': 'ดี',
            'neutral': 'ปกติ',
            'bad': 'ไม่ดี',
            'terrible': 'แย่มาก'
        }[log.mood] || '-';
        
        const weightText = formatNumberOrDash(log.weight);
        const muscleText = formatNumberOrDash(log.muscle_mass);
        const sleepText = formatNumberOrDash(log.sleep_hours);
        const waterText = formatNumberOrDash(log.water_intake_liters);
        const heartText = parseInt(log.heart_rate) || '-';
        
        row.innerHTML = `
            <td>${thaiDate}</td>
            <td>${weightText}</td>
            <td>${muscleText}</td>
            <td>${heartText}</td>
            <td>${sleepText}</td>
            <td>${waterText}</td>
            <td>${moodText}</td>
            <td>
                <button onclick="editHealthLog(${log.id})" class="btn btn-sm btn-secondary">
                    <i class="fas fa-edit"></i>
                </button>
                <button onclick="deleteHealthLog(${log.id})" class="btn btn-sm btn-danger">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        `;
        
        tbody.appendChild(row);
    });
}

function formatNumberOrDash(value, digits = 1) {
    const num = parseFloat(value);
    return Number.isFinite(num) ? num.toFixed(digits) : '-';
}

// บันทึกสุขภาพ
async function saveHealth(formData) {
    try {
        const response = await fetch('health_logs.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                log_date: formData.get('logDate'),
                weight: formData.get('weight') ? parseFloat(formData.get('weight')) : null,
                muscle_mass: formData.get('muscleMass') ? parseFloat(formData.get('muscleMass')) : null,
                heart_rate: formData.get('heartRate') ? parseInt(formData.get('heartRate')) : null,
                sleep_hours: formData.get('sleepHours') ? parseFloat(formData.get('sleepHours')) : null,
                water_intake_liters: formData.get('waterIntakeLiters') ? parseFloat(formData.get('waterIntakeLiters')) : null,
                mood: formData.get('mood') || null,
                notes: formData.get('notes') || ''
            })
        });
        
        const result = await response.json();
        
        if (result.error) {
            showNotification(result.error, 'error');
        } else {
            showNotification(result.message, 'success');
            document.getElementById('healthForm').reset();
            // ดึงบันทึกล่าสุดจาก ID ที่สร้างและเติมเข้าตารางทันที
            if (result.id) {
                try {
                    const res = await fetch(`health_logs.php?id=${result.id}`);
                    const newLog = await res.json();
                    if (newLog && !newLog.error) {
                        prependHealthRow(newLog);
                        addLogToCache(newLog);
                    }
                } catch (e) {}
            }
        }
    } catch (error) {
        console.error('Error saving health log:', error);
        showNotification('เกิดข้อผิดพลาดในการบันทึก', 'error');
    }
}

// เติมบันทึกใหม่ที่หัวตารางทันที
function prependHealthRow(log) {
    const tbody = document.getElementById('healthTableBody');
    const row = document.createElement('tr');
    const thaiDate = new Date(log.log_date).toLocaleDateString('th-TH');
    const moodText = {
        'excellent': 'ยอดเยี่ยม',
        'good': 'ดี',
        'neutral': 'ปกติ',
        'bad': 'ไม่ดี',
        'terrible': 'แย่มาก'
    }[log.mood] || '-';

    row.innerHTML = `
        <td>${thaiDate}</td>
        <td>${log.weight ? Number(log.weight).toFixed(1) : '-'}</td>
        <td>${log.muscle_mass ? Number(log.muscle_mass).toFixed(1) : '-'}</td>
        <td>${log.heart_rate || '-'}</td>
        <td>${log.sleep_hours ? Number(log.sleep_hours).toFixed(1) : '-'}</td>
        <td>${log.water_intake_liters ? Number(log.water_intake_liters).toFixed(1) : '-'}</td>
        <td>${moodText}</td>
        <td>
            <button onclick="editHealthLog(${log.id})" class="btn btn-sm btn-secondary">
                <i class="fas fa-edit"></i>
            </button>
            <button onclick="deleteHealthLog(${log.id})" class="btn btn-sm btn-danger">
                <i class="fas fa-trash"></i>
            </button>
        </td>
    `;

    if (tbody.firstChild) {
        tbody.insertBefore(row, tbody.firstChild);
    } else {
        tbody.appendChild(row);
    }
}

// Caching helpers
const HEALTH_LOGS_CACHE_KEY = 'healthLogsCache_v1';

function cacheHealthLogs(logs) {
    try {
        localStorage.setItem(HEALTH_LOGS_CACHE_KEY, JSON.stringify(logs));
    } catch (e) {}
}

function loadHealthLogsFromCache() {
    try {
        const raw = localStorage.getItem(HEALTH_LOGS_CACHE_KEY);
        if (!raw) return;
        const logs = JSON.parse(raw);
        if (Array.isArray(logs)) {
            displayHealthTable(logs);
        }
    } catch (e) {}
}

function addLogToCache(newLog) {
    try {
        const raw = localStorage.getItem(HEALTH_LOGS_CACHE_KEY);
        const logs = raw ? JSON.parse(raw) : [];
        const existingIndex = logs.findIndex(l => l.id === newLog.id);
        if (existingIndex !== -1) {
            logs.splice(existingIndex, 1);
        }
        logs.unshift(newLog);
        localStorage.setItem(HEALTH_LOGS_CACHE_KEY, JSON.stringify(logs));
    } catch (e) {}
}

function getCachedLogs() {
    try {
        const raw = localStorage.getItem(HEALTH_LOGS_CACHE_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch (e) { return []; }
}

// แก้ไขบันทึกสุขภาพ
async function editHealthLog(logId) {
    try {
        const response = await fetch(`health_logs.php?id=${logId}`);
        const log = await response.json();
        
        if (log.error) {
            showNotification(log.error, 'error');
            return;
        }
        
        // เติมข้อมูลในฟอร์ม
        document.getElementById('editId').value = log.id;
        document.getElementById('editWeight').value = log.weight || '';
        document.getElementById('editMuscleMass').value = log.muscle_mass || '';
        document.getElementById('editHeartRate').value = log.heart_rate || '';
        document.getElementById('editSleepHours').value = log.sleep_hours || '';
        document.getElementById('editWaterIntakeLiters').value = log.water_intake_liters || '';
        document.getElementById('editMood').value = log.mood || '';
        document.getElementById('editNotes').value = log.notes || '';
        
        // เปิด modal
        document.getElementById('editModal').style.display = 'block';
        
    } catch (error) {
        console.error('Error loading health log for edit:', error);
        showNotification('เกิดข้อผิดพลาดในการโหลดข้อมูล', 'error');
    }
}

// อัปเดตบันทึกสุขภาพ
async function updateHealthLog(formData) {
    const logId = document.getElementById('editId').value;
    
    try {
        const response = await fetch(`health_logs.php?id=${logId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                weight: formData.get('editWeight') ? parseFloat(formData.get('editWeight')) : null,
                muscle_mass: formData.get('editMuscleMass') ? parseFloat(formData.get('editMuscleMass')) : null,
                heart_rate: formData.get('editHeartRate') ? parseInt(formData.get('editHeartRate')) : null,
                sleep_hours: formData.get('editSleepHours') ? parseFloat(formData.get('editSleepHours')) : null,
                water_intake_liters: formData.get('editWaterIntakeLiters') ? parseFloat(formData.get('editWaterIntakeLiters')) : null,
                mood: formData.get('editMood') || null,
                notes: formData.get('editNotes') || ''
            })
        });
        
        const result = await response.json();
        
        if (result.error) {
            showNotification(result.error, 'error');
        } else {
            showNotification(result.message, 'success');
            closeEditModal();
            loadHealthLogs();
        }
    } catch (error) {
        console.error('Error updating health log:', error);
        showNotification('เกิดข้อผิดพลาดในการอัปเดต', 'error');
    }
}

// ลบบันทึกสุขภาพ
async function deleteHealthLog(logId) {
    if (!confirm('คุณแน่ใจหรือไม่ที่จะลบบันทึกนี้?')) {
        return;
    }
    
    try {
        const response = await fetch(`health_logs.php?id=${logId}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (result.error) {
            showNotification(result.error, 'error');
        } else {
            showNotification(result.message, 'success');
            loadHealthLogs();
        }
    } catch (error) {
        console.error('Error deleting health log:', error);
        showNotification('เกิดข้อผิดพลาดในการลบ', 'error');
    }
}

// ล้างตัวกรอง
function clearFilters() {
    document.getElementById('filterStartDate').value = '';
    document.getElementById('filterEndDate').value = '';
    // แสดงจาก cache ทันที จากนั้นค่อยดึงข้อมูลล่าสุดจากเซิร์ฟเวอร์
    loadHealthLogsFromCache();
    loadHealthLogs();
}

// ปิด modal แก้ไข
function closeEditModal() {
    document.getElementById('editModal').style.display = 'none';
    document.getElementById('editForm').reset();
}

// แสดงการแจ้งเตือน
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.remove();
    }, 3000);
}

// Event Listeners
document.addEventListener('DOMContentLoaded', function() {
    // ตั้งค่าวันที่เริ่มต้นเป็นวันนี้
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('logDate').value = today;
    
    loadHealthLogs();
    
    // Form submission
    document.getElementById('healthForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        await saveHealth(formData);
        // หลังบันทึกแล้วโหลดตารางใหม่ทันทีและเลื่อนไปยังตาราง
        await loadHealthLogs();
        document.getElementById('healthTable').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    
    document.getElementById('editForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        updateHealthLog(formData);
    });
    
    // Modal close buttons
    document.querySelectorAll('.close').forEach(button => {
        button.addEventListener('click', () => {
            document.querySelectorAll('.modal').forEach(modal => {
                modal.style.display = 'none';
            });
        });
    });
    
    // Close modal when clicking outside
    window.addEventListener('click', (e) => {
        document.querySelectorAll('.modal').forEach(modal => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });
    });
});
