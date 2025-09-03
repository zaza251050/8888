// Global variables
let currentUser = {
    id: 1, // Default user ID for demo
    name: 'ผู้ใช้',
    email: 'user@example.com'
};

// โหลดแผนการออกกำลังกาย
async function loadWorkoutPlans() {
    try {
        const response = await fetch('workout_plans.php');
        const plans = await response.json();
        
        const planSelects = ['planId', 'filterPlan'];
        planSelects.forEach(selectId => {
            const select = document.getElementById(selectId);
            if (select) {
                // เก็บตัวเลือกแรก
                const firstOption = select.innerHTML;
                select.innerHTML = firstOption;
                
                plans.forEach(plan => {
                    const option = document.createElement('option');
                    option.value = plan.id;
                    option.textContent = plan.plan_name;
                    select.appendChild(option);
                });
            }
        });
    } catch (error) {
        console.error('Error loading plans:', error);
    }
}

// โหลดบันทึกการออกกำลังกาย
async function loadWorkoutLogs() {
    try {
        
        const filterPlan = document.getElementById('filterPlan').value;
        
        let url = 'workout_logs.php';
        const params = [];
        
        if (filterPlan) params.push(`plan_id=${encodeURIComponent(filterPlan)}`);
        
        if (params.length > 0) {
            url += '?' + params.join('&');
        }
        
        const response = await fetch(url);
        const logs = await response.json();
        
        displayWorkoutLogs(logs);
        updateStats(logs);
    } catch (error) {
        console.error('Error loading workout logs:', error);
        showNotification('เกิดข้อผิดพลาดในการโหลดข้อมูล', 'error');
    }
}

// แสดงบันทึกการออกกำลังกาย
function displayWorkoutLogs(logs) {
    const logsContainer = document.getElementById('workoutLogs');
    logsContainer.innerHTML = '';
    
    if (logs.length === 0) {
        logsContainer.innerHTML = '<p class="no-data">ยังไม่มีบันทึกการออกกำลังกาย</p>';
        return;
    }
    
    // จัดกลุ่มตามวันที่
    const logsByDate = {};
    logs.forEach(log => {
        const date = log.workout_date;
        if (!logsByDate[date]) {
            logsByDate[date] = [];
        }
        logsByDate[date].push(log);
    });
    
    Object.keys(logsByDate).sort().reverse().forEach(date => {
        const dateSection = document.createElement('div');
        dateSection.className = 'date-section';
        
        const thaiDate = new Date(date).toLocaleDateString('th-TH', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        
        dateSection.innerHTML = `<h3>${thaiDate}</h3>`;
        
        logsByDate[date].forEach(log => {
            const logItem = createLogItem(log);
            dateSection.appendChild(logItem);
        });
        
        logsContainer.appendChild(dateSection);
    });
}

// สร้างรายการบันทึก
function createLogItem(log) {
    const item = document.createElement('div');
    item.className = 'log-item';
    
    const workoutDate = new Date(log.workout_date).toLocaleDateString('th-TH');
    
    item.innerHTML = `
        <div class="log-header">
            <h4>${log.exercise_name}</h4>
            <span class="log-date">${workoutDate}</span>
        </div>
        <div class="log-details">
            ${log.sets_completed > 0 ? `<span><i class="fas fa-layer-group"></i> ${log.sets_completed} เซ็ต</span>` : ''}
            ${log.reps_completed > 0 ? `<span><i class="fas fa-redo"></i> ${log.reps_completed} ครั้ง</span>` : ''}
            ${log.duration_minutes > 0 ? `<span><i class="fas fa-clock"></i> ${log.duration_minutes} นาที</span>` : ''}
            ${log.weight_used > 0 ? `<span><i class="fas fa-weight-hanging"></i> ${log.weight_used} กก.</span>` : ''}
            ${log.plan_name ? `<span><i class="fas fa-dumbbell"></i> ${log.plan_name}</span>` : ''}
        </div>
        ${log.notes ? `<div class="log-notes"><i class="fas fa-sticky-note"></i> ${log.notes}</div>` : ''}
        <div class="log-actions">
            <button onclick="editLog(${log.id})" class="btn btn-sm btn-secondary">
                <i class="fas fa-edit"></i> แก้ไข
            </button>
            <button onclick="deleteLog(${log.id})" class="btn btn-sm btn-danger">
                <i class="fas fa-trash"></i> ลบ
            </button>
        </div>
    `;
    
    return item;
}

// อัปเดตสถิติ
function updateStats(logs) {
    const totalWorkouts = logs.length;
    const totalDuration = logs.reduce((sum, log) => sum + (log.duration_minutes || 0), 0);
    const avgDuration = totalWorkouts > 0 ? Math.round(totalDuration / totalWorkouts) : 0;
    
    // คำนวณวันติดต่อกัน
    const streakDays = calculateStreakDays(logs);
    
    document.getElementById('totalWorkouts').textContent = totalWorkouts;
    document.getElementById('totalDuration').textContent = totalDuration;
    document.getElementById('avgDuration').textContent = avgDuration;
    document.getElementById('streakDays').textContent = streakDays;
}

// คำนวณวันติดต่อกัน
function calculateStreakDays(logs) {
    if (logs.length === 0) return 0;
    
    const dates = [...new Set(logs.map(log => log.workout_date))].sort().reverse();
    let streak = 0;
    let currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);
    
    for (let i = 0; i < dates.length; i++) {
        const logDate = new Date(dates[i]);
        logDate.setHours(0, 0, 0, 0);
        
        const diffTime = currentDate - logDate;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays === streak) {
            streak++;
        } else {
            break;
        }
    }
    
    return streak;
}

// บันทึกการออกกำลังกาย
async function saveWorkout(formData) {
    try {
        const response = await fetch('workout_logs.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                exercise_name: formData.get('exerciseName'),
                workout_date: formData.get('workoutDate'),
                plan_id: formData.get('planId') || null,
                sets_completed: parseInt(formData.get('setsCompleted')) || 0,
                reps_completed: parseInt(formData.get('repsCompleted')) || 0,
                duration_minutes: parseInt(formData.get('durationMinutes')) || 0,
                weight_used: parseFloat(formData.get('weightUsed')) || 0,
                notes: formData.get('notes') || ''
            })
        });
        
        const result = await response.json();
        
        if (result.error) {
            showNotification(result.error, 'error');
        } else {
            showNotification(result.message, 'success');
            document.getElementById('workoutForm').reset();
            loadWorkoutLogs();
        }
    } catch (error) {
        console.error('Error saving workout:', error);
        showNotification('เกิดข้อผิดพลาดในการบันทึก', 'error');
    }
}

// แก้ไขบันทึก
async function editLog(logId) {
    try {
        const response = await fetch(`workout_logs.php?id=${logId}`);
        const log = await response.json();
        
        if (log.error) {
            showNotification(log.error, 'error');
            return;
        }
        
        // เติมข้อมูลในฟอร์ม
        document.getElementById('editId').value = log.id;
        document.getElementById('editExerciseName').value = log.exercise_name;
        document.getElementById('editSetsCompleted').value = log.sets_completed;
        document.getElementById('editRepsCompleted').value = log.reps_completed;
        document.getElementById('editDurationMinutes').value = log.duration_minutes;
        document.getElementById('editWeightUsed').value = log.weight_used;
        document.getElementById('editNotes').value = log.notes || '';
        
        // เปิด modal
        document.getElementById('editModal').style.display = 'block';
        
    } catch (error) {
        console.error('Error loading log for edit:', error);
        showNotification('เกิดข้อผิดพลาดในการโหลดข้อมูล', 'error');
    }
}

// อัปเดตบันทึก
async function updateLog(formData) {
    const logId = document.getElementById('editId').value;
    
    try {
        const response = await fetch(`workout_logs.php?id=${logId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                exercise_name: formData.get('editExerciseName'),
                sets_completed: parseInt(formData.get('editSetsCompleted')) || 0,
                reps_completed: parseInt(formData.get('editRepsCompleted')) || 0,
                duration_minutes: parseInt(formData.get('editDurationMinutes')) || 0,
                weight_used: parseFloat(formData.get('editWeightUsed')) || 0,
                notes: formData.get('editNotes') || ''
            })
        });
        
        const result = await response.json();
        
        if (result.error) {
            showNotification(result.error, 'error');
        } else {
            showNotification(result.message, 'success');
            closeEditModal();
            loadWorkoutLogs();
        }
    } catch (error) {
        console.error('Error updating log:', error);
        showNotification('เกิดข้อผิดพลาดในการอัปเดต', 'error');
    }
}

// ลบบันทึก
async function deleteLog(logId) {
    if (!confirm('คุณแน่ใจหรือไม่ที่จะลบบันทึกนี้?')) {
        return;
    }
    
    try {
        const response = await fetch(`workout_logs.php?id=${logId}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (result.error) {
            showNotification(result.error, 'error');
        } else {
            showNotification(result.message, 'success');
            loadWorkoutLogs();
        }
    } catch (error) {
        console.error('Error deleting log:', error);
        showNotification('เกิดข้อผิดพลาดในการลบ', 'error');
    }
}

// ล้างตัวกรอง
function clearFilters() {
    document.getElementById('filterDate').value = '';
    document.getElementById('filterPlan').value = '';
    loadWorkoutLogs();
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
    document.getElementById('workoutDate').value = today;

    // Prefill from URL params (plan and exercise)
    const params = new URLSearchParams(window.location.search);
    const prefillPlanId = params.get('plan_id');
    const prefillExercise = params.get('exercise_name');
    const prefillDate = params.get('date');
    if (prefillExercise) {
        document.getElementById('exerciseName').value = prefillExercise;
    }
    if (prefillDate) {
        document.getElementById('workoutDate').value = prefillDate;
    }
    
    loadWorkoutPlans().then(() => {
        // Set plan select after plans are loaded
        if (prefillPlanId) {
            const planSelect = document.getElementById('planId');
            if (planSelect && [...planSelect.options].some(o => o.value === prefillPlanId)) {
                planSelect.value = prefillPlanId;
            }
            const filterPlan = document.getElementById('filterPlan');
            if (filterPlan && [...filterPlan.options].some(o => o.value === prefillPlanId)) {
                filterPlan.value = prefillPlanId;
            }
        }
        loadWorkoutLogs();
    });
    
    // Form submission
    document.getElementById('workoutForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        saveWorkout(formData);
    });
    
    document.getElementById('editForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        updateLog(formData);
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
