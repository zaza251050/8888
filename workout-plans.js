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
        
        const plansList = document.getElementById('plansList');
        plansList.innerHTML = '';
        
        if (plans.length === 0) {
            plansList.innerHTML = '<p class="no-data">ยังไม่มีแผนการออกกำลังกาย</p>';
            return;
        }
        
        plans.forEach(plan => {
            const planCard = createPlanCard(plan);
            plansList.appendChild(planCard);
        });
    } catch (error) {
        console.error('Error loading plans:', error);
        showNotification('เกิดข้อผิดพลาดในการโหลดแผน', 'error');
    }
}

// สร้างการ์ดแผน
function createPlanCard(plan) {
    const card = document.createElement('div');
    card.className = 'plan-card';
    
    const statusClass = plan.status === 'active' ? 'status-active' : 
                       plan.status === 'completed' ? 'status-completed' : 'status-paused';
    
    const statusText = plan.status === 'active' ? 'กำลังดำเนินการ' : 
                      plan.status === 'completed' ? 'เสร็จสิ้น' : 'หยุดชั่วคราว';
    
    const startDate = new Date(plan.start_date).toLocaleDateString('th-TH');
    const endDate = new Date(plan.end_date).toLocaleDateString('th-TH');
    
    card.innerHTML = `
        <div class="plan-header">
            <h3>${plan.plan_name}</h3>
            <span class="status ${statusClass}">${statusText}</span>
        </div>
        <div class="plan-body">
            <p class="plan-description">${plan.description || 'ไม่มีรายละเอียด'}</p>
            <div class="plan-dates">
                <span><i class="fas fa-calendar-alt"></i> ${startDate} - ${endDate}</span>
            </div>
            <div class="plan-stats">
                <span><i class="fas fa-dumbbell"></i> ${plan.exercise_count || 0} การออกกำลังกาย</span>
                <span><i class="fas fa-check-circle"></i> ${plan.completed_workouts || 0} ครั้งที่เสร็จสิ้น</span>
            </div>
        </div>
        <div class="plan-actions">
            <button onclick="viewPlan(${plan.id})" class="btn btn-primary">
                <i class="fas fa-eye"></i> ดูรายละเอียด
            </button>
            <button onclick="editPlan(${plan.id})" class="btn btn-secondary">
                <i class="fas fa-edit"></i> แก้ไข
            </button>
            <button onclick="deletePlan(${plan.id})" class="btn btn-danger">
                <i class="fas fa-trash"></i> ลบ
            </button>
        </div>
    `;
    
    return card;
}

// ดูรายละเอียดแผน
async function viewPlan(planId) {
    try {
        const response = await fetch(`workout_plans.php?id=${planId}`);
        const plan = await response.json();
        
        if (plan.error) {
            showNotification(plan.error, 'error');
            return;
        }
        
        document.getElementById('modalTitle').textContent = plan.plan_name;
        
        const planDetails = document.getElementById('planDetails');
        const startDate = new Date(plan.start_date).toLocaleDateString('th-TH');
        const endDate = new Date(plan.end_date).toLocaleDateString('th-TH');
        
        planDetails.innerHTML = `
            <div class="plan-info">
                <p><strong>รายละเอียด:</strong> ${plan.description || 'ไม่มีรายละเอียด'}</p>
                <p><strong>วันที่:</strong> ${startDate} - ${endDate}</p>
                <p><strong>สถานะ:</strong> ${plan.status}</p>
            </div>
        `;
        
        // โหลดและสรุปความก้าวหน้าจากบันทึกสำหรับแผนนี้
        const logsResp = await fetch(`workout_logs.php?plan_id=${planId}`);
        const logs = await logsResp.json();
        const progressByExercise = {};
        (logs || []).forEach(l => {
            const key = (l.exercise_id || '') + '|' + (l.exercise_name || '');
            if (!progressByExercise[key]) {
                progressByExercise[key] = { count: 0, totalSets: 0, totalReps: 0, totalMinutes: 0 };
            }
            progressByExercise[key].count += 1;
            progressByExercise[key].totalSets += Number(l.sets_completed || 0);
            progressByExercise[key].totalReps += Number(l.reps_completed || 0);
            progressByExercise[key].totalMinutes += Number(l.duration_minutes || 0);
        });

        // แสดงรายการออกกำลังกายพร้อม badge ความคืบหน้า
        displayExercises((plan.exercises || []).map(ex => {
            const key = (ex.id || '') + '|' + (ex.exercise_name || '');
            const pr = progressByExercise[key] || { count: 0, totalSets: 0, totalReps: 0, totalMinutes: 0 };
            return { ...ex, __progress: pr };
        }));
        
        // เปิด modal
        document.getElementById('planModal').style.display = 'block';
        
        // เก็บ plan ID สำหรับเพิ่มการออกกำลังกาย
        document.getElementById('addExerciseBtn').onclick = () => openExerciseModal(planId);
        
    } catch (error) {
        console.error('Error viewing plan:', error);
        showNotification('เกิดข้อผิดพลาดในการดูรายละเอียดแผน', 'error');
    }
}

// แสดงรายการออกกำลังกาย
function displayExercises(exercises) {
    const exercisesList = document.getElementById('exercisesList');
    exercisesList.innerHTML = '';
    
    if (exercises.length === 0) {
        exercisesList.innerHTML = '<p class="no-data">ยังไม่มีรายการออกกำลังกาย</p>';
        return;
    }
    
    // จัดกลุ่มตามวัน
    const exercisesByDay = {};
    exercises.forEach(exercise => {
        const day = exercise.day_of_week;
        if (!exercisesByDay[day]) {
            exercisesByDay[day] = [];
        }
        exercisesByDay[day].push(exercise);
    });
    
    const dayNames = {
        'monday': 'จันทร์',
        'tuesday': 'อังคาร',
        'wednesday': 'พุธ',
        'thursday': 'พฤหัสบดี',
        'friday': 'ศุกร์',
        'saturday': 'เสาร์',
        'sunday': 'อาทิตย์'
    };
    
    Object.keys(exercisesByDay).forEach(day => {
        const daySection = document.createElement('div');
        daySection.className = 'day-section';
        daySection.innerHTML = `<h4>${dayNames[day]}</h4>`;
        
        exercisesByDay[day].forEach(exercise => {
            const exerciseItem = document.createElement('div');
            exerciseItem.className = 'exercise-item';
            const quickLogUrl = `workout-tracking.html?plan_id=${encodeURIComponent(exercise.plan_id)}&exercise_name=${encodeURIComponent(exercise.exercise_name)}`;
            const pr = exercise.__progress || { count: 0, totalSets: 0, totalReps: 0, totalMinutes: 0 };
            const progressBadge = pr.count > 0 ? `<span class="badge badge-success" title="บันทึกแล้ว ${pr.count} ครั้ง">${pr.count} ครั้ง</span>` : '';
            exerciseItem.innerHTML = `
                <div class="exercise-info">
                    <h5>${exercise.exercise_name} ${progressBadge}</h5>
                    <div class="exercise-details">
                        <span>${exercise.sets} เซ็ต x ${exercise.reps} ครั้ง</span>
                        ${exercise.duration_minutes > 0 ? `<span>${exercise.duration_minutes} นาที</span>` : ''}
                        <span>พัก ${exercise.rest_minutes} นาที</span>
                        ${pr.totalMinutes > 0 ? `<span class="text-muted">รวมที่ทำ: ${pr.totalMinutes} นาที</span>` : ''}
                    </div>
                </div>
                <div class="exercise-actions">
                    <a href="${quickLogUrl}" class="btn btn-sm btn-primary" title="บันทึกการทำตามแผนนี้">
                        <i class="fas fa-plus-circle"></i>
                    </a>
                    <button onclick="editExercise(${exercise.id})" class="btn btn-sm btn-secondary">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button onclick="deleteExercise(${exercise.id})" class="btn btn-sm btn-danger">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            `;
            daySection.appendChild(exerciseItem);
        });
        
        exercisesList.appendChild(daySection);
    });
}

// สร้างแผนใหม่
async function createPlan(formData) {
    try {
        const response = await fetch('workout_plans.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                plan_name: formData.get('planName'),
                description: formData.get('description'),
                start_date: formData.get('startDate'),
                end_date: formData.get('endDate')
            })
        });
        
        const result = await response.json();
        
        if (result.error) {
            showNotification(result.error, 'error');
        } else {
            showNotification(result.message, 'success');
            document.getElementById('planForm').reset();
            loadWorkoutPlans();
        }
    } catch (error) {
        console.error('Error creating plan:', error);
        showNotification('เกิดข้อผิดพลาดในการสร้างแผน', 'error');
    }
}

// ลบแผน
async function deletePlan(planId) {
    if (!confirm('คุณแน่ใจหรือไม่ที่จะลบแผนนี้?')) {
        return;
    }
    
    try {
        const response = await fetch(`workout_plans.php?id=${planId}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (result.error) {
            showNotification(result.error, 'error');
        } else {
            showNotification(result.message, 'success');
            loadWorkoutPlans();
        }
    } catch (error) {
        console.error('Error deleting plan:', error);
        showNotification('เกิดข้อผิดพลาดในการลบแผน', 'error');
    }
}

// เปิด modal เพิ่มการออกกำลังกาย
function openExerciseModal(planId) {
    document.getElementById('exerciseModal').style.display = 'block';
    document.getElementById('exerciseForm').dataset.planId = planId;
}

// ปิด modal เพิ่มการออกกำลังกาย
function closeExerciseModal() {
    document.getElementById('exerciseModal').style.display = 'none';
    document.getElementById('exerciseForm').reset();
}

// เพิ่มการออกกำลังกาย
async function addExercise(formData) {
    const planId = document.getElementById('exerciseForm').dataset.planId;
    
    try {
        const response = await fetch('workout_exercises.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                plan_id: planId,
                exercise_name: formData.get('exerciseName'),
                sets: parseInt(formData.get('sets')),
                reps: parseInt(formData.get('reps')),
                duration_minutes: parseInt(formData.get('duration')),
                rest_minutes: parseInt(formData.get('rest')),
                day_of_week: formData.get('dayOfWeek')
            })
        });
        
        const result = await response.json();
        
        if (result.error) {
            showNotification(result.error, 'error');
        } else {
            showNotification(result.message, 'success');
            closeExerciseModal();
            // รีเฟรชรายการออกกำลังกาย
            viewPlan(planId);
        }
    } catch (error) {
        console.error('Error adding exercise:', error);
        showNotification('เกิดข้อผิดพลาดในการเพิ่มการออกกำลังกาย', 'error');
    }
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
    loadWorkoutPlans();
    
    // Form submission
    document.getElementById('planForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        createPlan(formData);
    });
    
    document.getElementById('exerciseForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        addExercise(formData);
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

// ฟังก์ชันที่ยังไม่ได้ implement
function editPlan(planId) {
    showNotification('ฟีเจอร์นี้จะเปิดใช้งานเร็วๆ นี้', 'info');
}

function editExercise(exerciseId) {
    showNotification('ฟีเจอร์นี้จะเปิดใช้งานเร็วๆ นี้', 'info');
}

function deleteExercise(exerciseId) {
    showNotification('ฟีเจอร์นี้จะเปิดใช้งานเร็วๆ นี้', 'info');
}
