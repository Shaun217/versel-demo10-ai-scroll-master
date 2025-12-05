let model = null;
const video = document.getElementById('video');
const canvas = document.getElementById('output');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const topZone = document.querySelector('.top-zone');
const bottomZone = document.querySelector('.bottom-zone');

// 填充假文，让页面变得很长
const dummyText = document.getElementById('dummy-text');
const dummyParagraph = "<p>这是一个AI测试段落。在这个由GitHub和Vercel构建的世界里，我们可以通过手势控制网页。保持手指移动，体验隔空滚动的魔法。Technology brings magic to life. Keep scrolling...</p>";
dummyText.innerHTML = dummyParagraph.repeat(50); // 重复50次

// 1. 初始化摄像头
async function setupCamera() {
    const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240 },
        audio: false
    });
    video.srcObject = stream;
    return new Promise((resolve) => {
        video.onloadedmetadata = () => {
            resolve(video);
        };
    });
}

// 2. 加载模型
async function main() {
    await setupCamera();
    video.play();
    
    // 加载 Handpose 模型
    model = await handpose.load();
    statusEl.innerText = "✅ AI 已就绪 | 请举手";
    
    // 开始预测循环
    predict();
}

// 3. 核心循环
async function predict() {
    // 获取手部数据
    const predictions = await model.estimateHands(video);

    // 绘制摄像头画面
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // 重置区域颜色
    topZone.classList.remove('active-up');
    bottomZone.classList.remove('active-down');

    if (predictions.length > 0) {
        // 找到食指指尖 (Index Finger Tip)
        // landmarks[8] 是食指指尖的坐标
        const indexTip = predictions[0].landmarks[8];
        const x = indexTip[0];
        const y = indexTip[1];

        // 绘制指尖红点
        ctx.beginPath();
        ctx.arc(x, y, 10, 0, 2 * Math.PI);
        ctx.fillStyle = "red";
        ctx.fill();

        // --- 核心滚动逻辑 ---
        // 注意：Webcam 坐标系里，0 是最上面，240 是最下面
        
        // 判断是否在顶部区域 (前 20%)
        if (y < 50) { 
            statusEl.innerText = "⬆️ 向上滚动";
            topZone.classList.add('active-up');
            // 执行滚动: scrollBy(x, y)
            window.scrollBy({ top: -15, behavior: 'smooth' }); // 负数向上
        }
        // 判断是否在底部区域 (后 20%)
        else if (y > 190) {
            statusEl.innerText = "⬇️ 向下滚动";
            bottomZone.classList.add('active-down');
            window.scrollBy({ top: 15, behavior: 'smooth' }); // 正数向下
        } 
        else {
            statusEl.innerText = "⏸️ 静止区";
        }
    } else {
        statusEl.innerText = "👀 未检测到手";
    }

    requestAnimationFrame(predict);
}

main();