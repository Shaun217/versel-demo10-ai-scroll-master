let model = null;
const video = document.getElementById('video');
const canvas = document.getElementById('output');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const dummyContent = document.getElementById('dummy-content');

// 填充长内容
for(let i=1; i<=20; i++) {
    const div = document.createElement('div');
    div.className = 'article-block';
    div.innerHTML = `<h3>第 ${i} 章：AI 的魔法</h3><p>保持食指在画面中。向上移动食指，页面上滑；向下移动食指，页面下滑。这是一种基于计算机视觉的无接触交互体验...</p><p>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>`;
    dummyContent.appendChild(div);
}

// 1. 设置摄像头
async function setupCamera() {
    const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240 },
        audio: false
    });
    video.srcObject = stream;
    return new Promise((resolve) => {
        video.onloadedmetadata = () => {
            // 匹配画布尺寸
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            video.play();
            resolve(video);
        };
    });
}

// 2. 主逻辑
async function main() {
    await setupCamera();
    
    statusEl.innerText = "🧠 加载模型中...";
    model = await handpose.load();
    
    statusEl.innerText = "✅ 准备就绪 | 请举手";
    predict();
}

// 3. 预测循环
async function predict() {
    // 镜像绘制视频
    ctx.save();
    ctx.scale(-1, 1);
    ctx.translate(-canvas.width, 0);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    ctx.restore();

    const predictions = await model.estimateHands(video);

    if (predictions.length > 0) {
        // 获取食指指尖 (Index Finger Tip - Index 8)
        const indexTip = predictions[0].landmarks[8];
        const x = indexTip[0];
        const y = indexTip[1]; // y=0 是顶部，y=240 是底部

        // 绘制指尖红点 (注意 x 坐标需要镜像翻转)
        drawPoint(canvas.width - x, y);

        // --- 摇杆逻辑 ---
        const centerY = canvas.height / 2; // 中心点 (120)
        const deadZone = 30; // 静止区半径 (30px)

        // 计算偏移量
        const deltaY = y - centerY;

        // 如果在静止区内 (-30 < delta < 30)，不动
        if (Math.abs(deltaY) < deadZone) {
            statusEl.innerText = "⏸️ 悬停静止";
            statusEl.style.color = "#ccc";
        } else {
            // 计算滚动速度 (距离越远，速度越快)
            // 减去死区，让速度从 0 开始平滑增加
            let speed = (Math.abs(deltaY) - deadZone) * 0.4; 
            
            // 限制最大速度
            if (speed > 15) speed = 15;

            if (deltaY < 0) {
                // 指尖在上方 -> 向上滚动 (Scroll Up)
                statusEl.innerText = `⬆️ 上滑 (速度 ${Math.round(speed)})`;
                statusEl.style.color = "#4ecca3";
                window.scrollBy(0, -speed);
            } else {
                // 指尖在下方 -> 向下滚动 (Scroll Down)
                statusEl.innerText = `⬇️ 下滑 (速度 ${Math.round(speed)})`;
                statusEl.style.color = "#ff6b6b";
                window.scrollBy(0, speed);
            }
        }
    } else {
        statusEl.innerText = "👀 未检测到手";
        statusEl.style.color = "white";
    }

    requestAnimationFrame(predict);
}

function drawPoint(x, y) {
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, 2 * Math.PI);
    ctx.fillStyle = "#00ff88";
    ctx.strokeStyle = "white";
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();
}

main();