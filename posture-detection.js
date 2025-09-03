(function() {
    let detector = null;
    let videoEl = null;
    let canvasEl = null;
    let ctx = null;
    let running = false;
    let lastFrameTime = 0;
    let currentExercise = 'standing';
    let lastRoboflowAt = 0;

    const statusBadge = () => document.getElementById('statusBadge');
    const fpsVal = () => document.getElementById('fpsVal');
    const scoreVal = () => document.getElementById('scoreVal');
    const angleVal = () => document.getElementById('angleVal');
    const resultVal = () => document.getElementById('resultVal');

    async function createDetector() {
        const model = poseDetection.SupportedModels.MoveNet;
        return await poseDetection.createDetector(model, {
            modelType: poseDetection.movenet.modelType.SINGLEPOSE_LIGHTNING,
            enableSmoothing: true,
            runtime: 'tfjs'
        });
    }

    async function setupCamera() {
        videoEl = document.getElementById('video');
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
        videoEl.srcObject = stream;
        await videoEl.play();
        return new Promise(resolve => {
            videoEl.onloadedmetadata = () => resolve();
        });
    }

    function setupCanvas() {
        canvasEl = document.getElementById('output');
        ctx = canvasEl.getContext('2d');
        canvasEl.width = videoEl.videoWidth;
        canvasEl.height = videoEl.videoHeight;
    }

    function drawResult(poses) {
        ctx.drawImage(videoEl, 0, 0, canvasEl.width, canvasEl.height);
        if (!poses || poses.length === 0) return;
        const pose = poses[0];
        const keypoints = pose.keypoints || pose.keypoints3D || [];

        // Draw keypoints
        keypoints.forEach(kp => {
            if (kp.score >= 0.3) {
                ctx.beginPath();
                ctx.arc(kp.x, kp.y, 4, 0, 2 * Math.PI);
                ctx.fillStyle = '#00e676';
                ctx.fill();
            }
        });

        // Simple skeleton connections using common pairs
        const adjacentPairs = [
            ['leftShoulder','rightShoulder'],
            ['leftHip','rightHip'],
            ['leftShoulder','leftElbow'],
            ['leftElbow','leftWrist'],
            ['rightShoulder','rightElbow'],
            ['rightElbow','rightWrist'],
            ['leftHip','leftKnee'],
            ['leftKnee','leftAnkle'],
            ['rightHip','rightKnee'],
            ['rightKnee','rightAnkle'],
            ['leftShoulder','leftHip'],
            ['rightShoulder','rightHip']
        ];
        const map = {};
        keypoints.forEach(kp => map[kp.name || kp.part] = kp);
        ctx.strokeStyle = 'rgba(0, 230, 118, 0.8)';
        ctx.lineWidth = 3;
        adjacentPairs.forEach(([a,b]) => {
            const p1 = map[a];
            const p2 = map[b];
            if (p1 && p2 && p1.score >= 0.3 && p2.score >= 0.3) {
                ctx.beginPath();
                ctx.moveTo(p1.x, p1.y);
                ctx.lineTo(p2.x, p2.y);
                ctx.stroke();
            }
        });
    }

    function calculateAngle(a, b, c) {
        // angle at point b given three keypoints {x,y}
        if (!a || !b || !c) return null;
        const ab = { x: a.x - b.x, y: a.y - b.y };
        const cb = { x: c.x - b.x, y: c.y - b.y };
        const dot = (ab.x * cb.x + ab.y * cb.y);
        const magAB = Math.hypot(ab.x, ab.y);
        const magCB = Math.hypot(cb.x, cb.y);
        if (magAB === 0 || magCB === 0) return null;
        const cos = dot / (magAB * magCB);
        const angle = Math.acos(Math.min(1, Math.max(-1, cos))) * 180 / Math.PI;
        return Math.round(angle);
    }

    function evaluatePosture(pose, exercise) {
        if (!pose || !pose.keypoints) return { ok: false, score: 0, angle: null, message: 'ไม่พบคน' };
        const kp = {};
        pose.keypoints.forEach(k => kp[k.name || k.part] = k);

        let angle = null;
        let ok = false;
        let message = 'กำลังประเมิน...';

        if (exercise === 'standing') {
            // check shoulder-hip alignment (vertical)
            const ls = kp['leftShoulder'];
            const lh = kp['leftHip'];
            const rs = kp['rightShoulder'];
            const rh = kp['rightHip'];
            if (ls && lh && rs && rh) {
                const dx1 = Math.abs(ls.x - lh.x);
                const dx2 = Math.abs(rs.x - rh.x);
                const avgDx = (dx1 + dx2) / 2;
                ok = avgDx < (canvasEl.width * 0.05);
                message = ok ? 'ยืนตรงดีมาก' : 'เอียงตัวเล็กน้อย ลองจัดไหล่-สะโพกให้ตรง';
                angle = null;
            }
        } else if (exercise === 'squat') {
            // knee angle using hip-knee-ankle (left side)
            const a = kp['leftHip'];
            const b = kp['leftKnee'];
            const c = kp['leftAnkle'];
            angle = calculateAngle(a,b,c);
            if (angle != null) {
                ok = angle <= 90 && angle >= 60; // target depth range
                message = ok ? 'ความลึกกำลังดี' : (angle > 100 ? 'ลึกไม่พอ ลองงอเข่าเพิ่ม' : 'ลึกมากไป ระวังเข่า');
            }
        } else if (exercise === 'pushup') {
            // elbow angle shoulder-elbow-wrist (right side)
            const a = kp['rightShoulder'];
            const b = kp['rightElbow'];
            const c = kp['rightWrist'];
            angle = calculateAngle(a,b,c);
            if (angle != null) {
                ok = angle <= 100 && angle >= 70; // mid-lower phase
                message = ok ? 'มุมศอกเหมาะสม' : (angle > 120 ? 'งอศอกมากขึ้น' : 'ศอกงอมากไป');
            }
        }

        const score = pose.score ? Math.round(pose.score * 100) / 100 : 0;
        return { ok, score, angle, message };
    }

    async function sendResultToServer(payload) {
        try {
            await fetch('posture_api.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
        } catch (e) {
            // ignore network errors silently for optional API
        }
    }

    // === Roboflow Serverless Workflow Integration ===
    const ROBOFLOW_ENDPOINT = 'https://serverless.roboflow.com/infer/workflows/workout-assistance/custom-workflow';
    const ROBOFLOW_API_KEY = 'Ra7KaqSOmtRwWYnCOERH'; // ใส่คีย์ของคุณที่นี่

    async function sendToRoboflowFromCanvas() {
        if (!canvasEl) return;
        // จำกัดความถี่การเรียก (ทุก ~1.5 วินาที)
        const now = Date.now();
        if (now - lastRoboflowAt < 1500) return;
        lastRoboflowAt = now;

        try {
            const dataUrl = canvasEl.toDataURL('image/jpeg', 0.8);
            const body = {
                api_key: ROBOFLOW_API_KEY,
                inputs: {
                    image: { type: 'base64', value: dataUrl }
                }
            };
            const resp = await fetch(ROBOFLOW_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            const json = await resp.json();
            // แสดงผลลัพธ์บางส่วนถ้ามี
            if (json && resultVal()) {
                const summary = Array.isArray(json.outputs) ? JSON.stringify(json.outputs[0] || {}) : JSON.stringify(json);
                resultVal().textContent = `AI: ${summary}`;
            }
        } catch (e) {
            // เงียบไว้ถ้าล้มเหลว เพื่อไม่รบกวนการทำงานหลัก
        }
    }

    async function renderLoop() {
        if (!running) return;
        const now = performance.now();
        const dt = now - lastFrameTime;
        lastFrameTime = now;
        const fps = dt > 0 ? Math.round(1000 / dt) : '-';

        const poses = await detector.estimatePoses(videoEl, { flipHorizontal: true });
        drawResult(poses);

        let result = { ok: false, score: 0, angle: null, message: 'ไม่พบคน' };
        if (poses && poses[0]) {
            result = evaluatePosture(poses[0], currentExercise);
        }

        // UI
        fpsVal().textContent = String(fps);
        scoreVal().textContent = String(result.score);
        angleVal().textContent = result.angle == null ? '-' : String(result.angle);
        resultVal().textContent = result.message;
        const badge = statusBadge();
        badge.textContent = result.ok ? 'ท่าถูกต้อง' : 'ควรปรับท่า';
        badge.style.background = result.ok ? '#2ecc71' : '#e67e22';

        if (document.getElementById('sendToServer').checked) {
            sendResultToServer({
                timestamp: Date.now(),
                exercise: currentExercise,
                ok: result.ok,
                score: result.score,
                angle: result.angle
            });
            // ส่งภาพไปยัง Roboflow เพื่อช่วยประเมินเสริม
            sendToRoboflowFromCanvas();
        }

        requestAnimationFrame(renderLoop);
    }

    async function start() {
        try {
            document.getElementById('startBtn').disabled = true;
            document.getElementById('stopBtn').disabled = false;
            statusBadge().textContent = 'กำลังโหลดโมเดล...';
            await tf.setBackend('webgl');
            await setupCamera();
            setupCanvas();
            detector = await createDetector();
            running = true;
            statusBadge().textContent = 'กำลังตรวจจับ...';
            requestAnimationFrame(renderLoop);
        } catch (e) {
            running = false;
            document.getElementById('startBtn').disabled = false;
            document.getElementById('stopBtn').disabled = true;
            if (window.showMessage) {
                showMessage('ไม่สามารถเปิดกล้องหรือโหลดโมเดลได้', 'error');
            } else {
                alert('ไม่สามารถเปิดกล้องหรือโหลดโมเดลได้');
            }
        }
    }

    function stop() {
        running = false;
        const stream = videoEl && videoEl.srcObject;
        if (stream) {
            stream.getTracks().forEach(t => t.stop());
        }
        document.getElementById('startBtn').disabled = false;
        document.getElementById('stopBtn').disabled = true;
        statusBadge().textContent = 'หยุดแล้ว';
    }

    document.addEventListener('DOMContentLoaded', function() {
        const select = document.getElementById('exerciseSelect');
        if (select) {
            select.addEventListener('change', () => {
                currentExercise = select.value;
            });
            currentExercise = select.value;
        }
        const startBtn = document.getElementById('startBtn');
        const stopBtn = document.getElementById('stopBtn');
        if (startBtn) startBtn.addEventListener('click', start);
        if (stopBtn) stopBtn.addEventListener('click', stop);
    });
})();


