// เรียกใช้งาน AI เพื่อแนะนำการออกกำลังกาย
async function askExerciseAI(promptText, provider = 'gemini') {
    const body = new FormData();
    body.append('prompt', promptText);
    const endpoint = provider === 'openai' ? 'exercise_ai.php' : 'exercise_ai_gemini.php';
    const res = await fetch(endpoint, { method: 'POST', body });
    const text = await res.text();
    try {
        const json = JSON.parse(text);
        if (json.success) return json.answer;
        throw new Error(json.error || 'ขอคำแนะนำไม่สำเร็จ');
    } catch (e) {
        throw new Error('รูปแบบคำตอบไม่ถูกต้อง');
    }
}

// Hook ปุ่มบนหน้า exercise-guide.html ถ้ามี
document.addEventListener('DOMContentLoaded', () => {
    const aiBtn = document.getElementById('askExerciseAI');
    const aiOut = document.getElementById('exerciseAIResult');
    const aiProvider = document.getElementById('aiProvider');
    if (!aiBtn || !aiOut) return;

    aiBtn.addEventListener('click', async () => {
        aiBtn.disabled = true;
        aiBtn.innerHTML = '<span class="ai-icon">⏳</span><span class="ai-text">กำลังขอคำแนะนำ...</span>';
        try {
            // เก็บบริบทจากแบบฟอร์มหลัก ถ้ามี
            const age = (document.getElementById('exerciseAge') || {}).value || '';
            const weight = (document.getElementById('exerciseWeight') || {}).value || '';
            const prompt = `ช่วยแนะนำโปรแกรมออกกำลังกายสำหรับผู้ใช้: อายุช่วง ${age || 'ไม่ระบุ'}, น้ำหนัก ${weight || 'ไม่ระบุ'} 

กรุณาให้คำแนะนำในรูปแบบต่อไปนี้ (ให้ข้อความสั้นกระชับ ไม่ยาวเกินไป):

📅 ตารางการออกกำลังกาย:
จันทร์ - [กิจกรรมสั้นๆ]
อังคาร - [กิจกรรมสั้นๆ]
พุธ - [กิจกรรมสั้นๆ]
พฤหัสบดี - [กิจกรรมสั้นๆ]
ศุกร์ - [กิจกรรมสั้นๆ]
เสาร์ - [กิจกรรมสั้นๆ]
อาทิตย์ - [กิจกรรมสั้นๆ]

💪 การออกกำลังกายที่แนะนำ:
• [รายการสั้นๆ 1]
• [รายการสั้นๆ 2]
• [รายการสั้นๆ 3]

🏃 คาร์ดิโอ:
• [รายการสั้นๆ 1]
• [รายการสั้นๆ 2]

🧘 ยืดหยุ่น:
• [รายการสั้นๆ 1]
• [รายการสั้นๆ 2]

💡 คำแนะนำเพิ่มเติม:
• [คำแนะนำสั้นๆ 1]
• [คำแนะนำสั้นๆ 2]

⚠️ ข้อควรระวัง:
• [ข้อควรระวังสั้นๆ 1]
• [ข้อควรระวังสั้นๆ 2]

กรุณาให้คำแนะนำที่เหมาะสม ปลอดภัย และกระชับ`;
            const provider = aiProvider ? aiProvider.value : 'gemini';
            const answer = await askExerciseAI(prompt, provider);
            aiOut.innerHTML = formatAIResponse(answer);
        } catch (err) {
            aiOut.innerHTML = `<p>${err.message}</p>`;
        } finally {
            aiBtn.disabled = false;
            aiBtn.innerHTML = '<span class="ai-icon">✨</span><span class="ai-text">ขอคำแนะนำจาก AI</span>';
        }
    });
});

// ฟังก์ชันจัดรูปแบบการตอบกลับจาก AI
function formatAIResponse(text) {
    // แยกข้อความเป็นบรรทัด
    const lines = text.split('\n').filter(line => line.trim() !== '');
    
    let formattedHTML = '<div class="ai-response-content">';
    
    lines.forEach(line => {
        const trimmedLine = line.trim();
        
        // ตรวจสอบหัวข้อหลัก (มี emoji หรือเป็นหัวข้อใหญ่)
        if (trimmedLine.includes('📅') || 
            trimmedLine.includes('💪') || 
            trimmedLine.includes('🏃') || 
            trimmedLine.includes('🧘') ||
            trimmedLine.includes('💡') ||
            trimmedLine.includes('⚠️') ||
            trimmedLine.match(/^[#*•\-\s]*[A-Zก-๙][^:]*:$/) || 
            trimmedLine.match(/^[#*•\-\s]*[A-Zก-๙][^:]*\s*$/)) {
            
            formattedHTML += `<h4 class="ai-section-title">${trimmedLine}</h4>`;
        }
        // ตรวจสอบรายการ (มี - หรือ • หรือตัวเลข)
        else if (trimmedLine.match(/^[\s]*[-•*]\s/) || 
                 trimmedLine.match(/^[\s]*\d+\.\s/)) {
            
            // แยกข้อความหลังเครื่องหมาย
            const match = trimmedLine.match(/^[\s]*[-•*]\s*(.+)/);
            if (match) {
                const content = match[1];
                formattedHTML += `<div class="ai-list-item"><span class="ai-bullet">•</span><span class="ai-content">${content}</span></div>`;
            } else {
                formattedHTML += `<div class="ai-list-item">${trimmedLine}</div>`;
            }
        }
        // ตรวจสอบรูปแบบ "วัน - กิจกรรม"
        else if (trimmedLine.match(/^[\s]*[A-Zก-๙][^:]*\s*[-:]\s*/)) {
            const parts = trimmedLine.split(/[-:]/);
            if (parts.length >= 2) {
                const day = parts[0].trim();
                const activity = parts[1].trim();
                formattedHTML += `
                    <div class="ai-schedule-item">
                        <span class="ai-day">${day}</span>
                        <span class="ai-activity">${activity}</span>
                    </div>
                `;
            } else {
                formattedHTML += `<div class="ai-text">${trimmedLine}</div>`;
            }
        }
        // ข้อความทั่วไป
        else {
            formattedHTML += `<div class="ai-text">${trimmedLine}</div>`;
        }
    });
    
    formattedHTML += '</div>';
    return formattedHTML;
}
