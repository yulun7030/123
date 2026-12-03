let renderer; // 宣告全域變數儲存 Three.js WebGL 渲染器
let camera; // 宣告全域變數儲存 Three.js 透視攝影機
let clock; // 宣告全域變數儲存計時器

let viewSize = 1.0; // 宣告 viewSize 控制滑鼠滾輪縮放倍率（預設 1.0）
let camYaw = Math.PI / 4; // 設定攝影機初始水平方位角 45 度（右上方視角）
let camPitch = Math.PI / 4; // 設定攝影機初始俯視仰角 45 度（從上往下看）
let baseDistance = 46; // 設定攝影機距離場景中心的基準距離

let isDragging = false; // 記錄滑鼠左鍵是否按住拖曳中
let prevMouseX = 0; // 記錄上一幀滑鼠 X 座標
let prevMouseY = 0; // 記錄上一幀滑鼠 Y 座標
let playerAnimTime = 0; // 記錄玩家走路擺動動畫計時器

// 故事主線、現金、連擊 Combo 與商店升級狀態
let cash = 0; // 玩家累積獲得的現金金額
let comboCount = 0; // 連續滿意出餐的 Combo 連擊數
let currentIslandId = 0; // 玩家目前所在的島嶼編號（0: 起點碼頭, 1~5: 五座美食島）
let servedCountByIsland = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }; // 記錄每座美食島已完成的訂單數量
let upgrades = { shoes: false, pan: false, decor: false }; // 記錄現金商店已購買的升級項目

// 五島專屬廚房遊戲狀態變數
let isCookingModalOpen = false; // 廚房工作台是否開啟中
let currentOrder = null; // 當前客人訂單物件
let patienceLeft = 25.0; // 客人剩餘耐心秒數
const MAX_PATIENCE = 25.0; // 客人最大耐心時間
let kitchenState = {}; // 儲存各島專屬廚房的即時互動狀態

// Web Audio 合成音效引擎
let audioCtx = null; // 宣告 Web Audio 上下文

function playSound(type) { // 定義即時合成遊戲音效的函式
  if (!audioCtx) { // 初始化 AudioContext
    const AudioContextClass = window.AudioContext || window.webkitAudioContext; // 取得音訊 API
    if (AudioContextClass) audioCtx = new AudioContextClass(); // 建立上下文
  } // 結束初始化判斷
  if (!audioCtx) return; // 不支援則返回
  if (audioCtx.state === 'suspended') audioCtx.resume(); // 解除靜音限制

  const now = audioCtx.currentTime; // 目前時間
  const osc = audioCtx.createOscillator(); // 振盪器
  const gain = audioCtx.createGain(); // 音量包絡
  osc.connect(gain); gain.connect(audioCtx.destination); // 連接輸出

  if (type === 'order') { // 新客人點單叮咚聲
    osc.type = 'sine'; osc.frequency.setValueAtTime(587.33, now); osc.frequency.setValueAtTime(880, now + 0.12); // 音高
    gain.gain.setValueAtTime(0.15, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35); // 漸弱
    osc.start(now); osc.stop(now + 0.35); // 播放
  } else if (type === 'pop') { // 放入配料／擠球／翻面音效
    osc.type = 'triangle'; osc.frequency.setValueAtTime(440, now); osc.frequency.exponentialRampToValueAtTime(680, now + 0.12); // 音高
    gain.gain.setValueAtTime(0.15, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14); // 漸弱
    osc.start(now); osc.stop(now + 0.14); // 播放
  } else if (type === 'perfect') { // 完美料理高音和弦
    osc.type = 'triangle'; osc.frequency.setValueAtTime(523.25, now); osc.frequency.setValueAtTime(659.25, now + 0.08); osc.frequency.setValueAtTime(1046.5, now + 0.16); // 音高
    gain.gain.setValueAtTime(0.2, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45); // 漸弱
    osc.start(now); osc.stop(now + 0.45); // 播放
  } else if (type === 'angry') { // 客人不滿意或燒焦警報音
    osc.type = 'sawtooth'; osc.frequency.setValueAtTime(175, now); osc.frequency.linearRampToValueAtTime(90, now + 0.35); // 音高
    gain.gain.setValueAtTime(0.16, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38); // 漸弱
    osc.start(now); osc.stop(now + 0.38); // 播放
  } else if (type === 'cash') { // 收銀機收現金叮噹聲
    osc.type = 'sine'; osc.frequency.setValueAtTime(987.77, now); osc.frequency.setValueAtTime(1318.5, now + 0.09); // 音高
    gain.gain.setValueAtTime(0.22, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45); // 漸弱
    osc.start(now); osc.stop(now + 0.45); // 播放
  } // 結束音效類型判斷
} // 結束 playSound 函式

// 熊大上菜風：可愛動物客人頭像與名字資料庫
const CUSTOMERS = [ // 宣告客人清單
  { avatar: '🐻', name: '熊大主廚迷' }, // 客人 1
  { avatar: '🐰', name: '愛喝甜的兔兔' }, // 客人 2
  { avatar: '🐥', name: '嘴饞的莎莉' }, // 客人 3
  { avatar: '🐸', name: '挑剔的雷納德' }, // 客人 4
  { avatar: '🐱', name: '大學生小喵' } // 客人 5
]; // 結束客人清單

function setup() { // p5.js 初始化函式
  noCanvas(); // 停用預設 2D 畫布，由 Three.js 接管畫面

  renderer = new THREE.WebGLRenderer({ antialias: true }); // 建立抗鋸齒 WebGL 渲染器
  renderer.setSize(windowWidth, windowHeight); // 設定全螢幕尺寸
  renderer.setPixelRatio(window.devicePixelRatio); // 設定高解析度像素比
  renderer.shadowMap.enabled = true; // 啟用柔和陰影貼圖
  renderer.shadowMap.type = THREE.PCFSoftShadowMap; // 設定柔和陰影類型
  document.body.appendChild(renderer.domElement); // 將畫布加入網頁

  camera = new THREE.PerspectiveCamera(35, windowWidth / windowHeight, 0.1, 1000); // 建立透視攝影機（初始 35 度）
  clock = new THREE.Clock(); // 初始化時鐘

  initScene(); // 呼叫 scene.js 建立海陸空與土耳其風五島場景
  updateStoryAndHUD(); // 初始化故事主線與介面數值
  updateCameraPosition(); // 設定初始右上方 45 度俯視鏡頭
} // 結束 setup 函式

function draw() { // p5.js 主動畫迴圈（每秒約 60 次）
  const deltaTime = Math.min(clock.getDelta(), 0.1); // 取得幀時間差並限制最大值
  const elapsedTime = clock.getElapsedTime(); // 取得總經過時間

  if (!isCookingModalOpen) { // 未開啟廚房面板時允許玩家在五島間移動
    updatePlayerMovement(deltaTime); // 更新玩家移動
    detectCurrentIsland(); // 偵測目前所在島嶼
  } else { // 開啟廚房面板時持續更新該島專屬料理物理與客人耐心條
    updateKitchenLoop(deltaTime); // 更新廚房即時互動狀態
  } // 結束狀態分支

  const patienceRatio = patienceLeft / MAX_PATIENCE; // 計算客人耐心比例
  updateScene(deltaTime, elapsedTime, patienceRatio, camera.position); // 更新水面、水下魚群、天上熱氣球、路人與客人
  updateCameraPosition(); // 更新攝影機位置
  renderer.render(scene, camera); // 渲染 3D 畫面
} // 結束 draw 函式

function updatePlayerMovement(deltaTime) { // 定義處理玩家鍵盤移動與安全陸地限制的函式
  if (!playerObj) return; // 若玩家未建立則返回

  let moveX = 0; // X 軸方向
  let moveZ = 0; // Z 軸方向

  if (keyIsDown(87) || keyIsDown(UP_ARROW)) moveZ -= 1; // W 或上鍵往北
  if (keyIsDown(83) || keyIsDown(DOWN_ARROW)) moveZ += 1; // S 或下鍵往南
  if (keyIsDown(65) || keyIsDown(LEFT_ARROW)) moveX -= 1; // A 或左鍵往西
  if (keyIsDown(68) || keyIsDown(RIGHT_ARROW)) moveX += 1; // D 或右鍵往東

  if (moveX !== 0 || moveZ !== 0) { // 若有移動輸入
    const len = Math.hypot(moveX, moveZ); // 正規化向量長度
    moveX /= len; // X 分量
    moveZ /= len; // Z 分量

    const speed = upgrades.shoes ? 11.2 : 7.2; // 疾風跑鞋提升移動速度
    const nextX = playerObj.group.position.x + moveX * speed * deltaTime; // 預計新 X
    const nextZ = playerObj.group.position.z + moveZ * speed * deltaTime; // 預計新 Z

    if (isWalkable(nextX, nextZ) && !hitsCollider(nextX, nextZ)) { // 確認在安全島嶼或關渡紅橋上
      playerObj.group.position.x = nextX; // 更新 X
      playerObj.group.position.z = nextZ; // 更新 Z
    } // 結束通行判斷

    playerObj.group.rotation.y = Math.atan2(moveX, moveZ); // 面向移動方向
    playerAnimTime += deltaTime * speed * 4.5; // 累加走路計時器
    playerObj.leftLeg.rotation.x = Math.sin(playerAnimTime) * 0.55; // 左腿擺動
    playerObj.rightLeg.rotation.x = -Math.sin(playerAnimTime) * 0.55; // 右腿擺動
    playerObj.group.position.y = 0.6 + Math.abs(Math.cos(playerAnimTime)) * 0.04; // 身體微幅律動
  } // 結束移動判斷
} // 結束 updatePlayerMovement 函式

function isWalkable(x, z) { // 定義檢查座標是否在食物形狀島嶼或關渡紅橋走廊上的函式
  const margin = 0.55; // 邊緣安全間距
  for (let isl of ISLANDS) { // 檢查是否位於起點或五座食物形狀島嶼範圍內
    if (Math.hypot(x - isl.x, z - isl.z) <= isl.radius - margin) return true; // 允許在食物島嶼內通行
  } // 結束島嶼迴圈

  for (let [idA, idB] of BRIDGE_LINKS) { // 檢查是否位於紅色鋼拱橋通道上
    const a = ISLANDS[idA]; // 起點島
    const b = ISLANDS[idB]; // 終點島
    const vx = b.x - a.x; // 向量 X
    const vz = b.z - a.z; // 向量 Z
    const lenSq = vx * vx + vz * vz; // 長度平方
    const t = constrain(((x - a.x) * vx + (z - a.z) * vz) / lenSq, 0, 1); // 投影比例
    const projX = a.x + t * vx; // 最近點 X
    const projZ = a.z + t * vz; // 最近點 Z
    if (Math.hypot(x - projX, z - projZ) <= 1.25) return true; // 橋面寬度內允許通行
  } // 結束橋樑迴圈

  return false; // 避免掉入水中
} // 結束 isWalkable 函式

function hitsCollider(x, z) { // 定義檢查是否撞到攤位、樹木、長椅或路燈的函式
  for (let c of colliders) { // 走訪碰撞體
    if (Math.hypot(x - c.x, z - c.z) < c.r + 0.35) return true; // 發生碰撞
  } // 結束迴圈
  return false; // 無碰撞
} // 結束 hitsCollider 函式

function detectCurrentIsland() { // 定義偵測玩家目前站在哪一座島嶼上的函式
  if (!playerObj) return; // 若玩家未建立則返回
  const px = playerObj.group.position.x; // 玩家 X
  const pz = playerObj.group.position.z; // 玩家 Z

  for (let isl of ISLANDS) { // 走訪島嶼
    if (Math.hypot(px - isl.x, pz - isl.z) < 6.8) { // 進入島嶼圈
      if (currentIslandId !== isl.id) { // 切換至新島嶼
        currentIslandId = isl.id; // 更新當前島嶼編號
        remove3DQueueCustomer(); // 清除前一座島的排隊客人
        updateStoryAndHUD(); // 更新介面
      } // 結束切換判斷
      return; // 找到後返回
    } // 結束距離判斷
  } // 結束迴圈
} // 結束 detectCurrentIsland 函式

function travelToIsland(id) { // 定義點擊右上角按鈕直接前往指定島嶼的函式
  closeChefWork(); // 關閉廚房視窗
  closeUpgradeShop(); // 關閉商店視窗
  const targetIsl = ISLANDS[id]; // 取得目標島嶼
  playerObj.group.position.set(targetIsl.x, 0.6, targetIsl.z + 1.5); // 傳送至該島廣場
  currentIslandId = id; // 更新島嶼編號
  remove3DQueueCustomer(); // 清除舊客人
  updateStoryAndHUD(); // 更新介面
} // 結束 travelToIsland 函式

function updateStoryAndHUD() { // 定義同步更新現金、Combo、稱號與五島集章的函式
  document.getElementById('cash-display').innerText = `💰 $${cash}`; // 更新現金
  document.getElementById('combo-display').innerText = `🔥 ${comboCount} COMBO`; // 更新連擊數

  let totalOrders = 0; // 總出餐數
  let masteredIslands = 0; // 已集章島數
  const shortNames = { 1: '🧋 珍奶', 2: '🍜 拉麵', 3: '🍨 冰品', 4: '🥩 牛排', 5: '🍛 咖哩' }; // 集章簡稱

  for (let id = 1; id <= 5; id++) { // 更新五島集章進度
    const cnt = servedCountByIsland[id] || 0; // 完成數
    totalOrders += cnt; // 累加總數
    const pill = document.getElementById(`q-${id}`); // 取得元素
    pill.innerText = `${shortNames[id]} ${cnt}/2`; // 顯示進度
    if (cnt >= 2) { pill.classList.add('done'); masteredIslands++; } // 點亮完成集章
  } // 結束迴圈

  const rankBadge = document.getElementById('rank-display'); // 稱號元素
  if (masteredIslands === 5 && cash >= 1200) rankBadge.innerText = '👑 傳說級群島美食大亨'; // 最高稱號
  else if (totalOrders >= 6 || cash >= 600) rankBadge.innerText = '⭐ 五島美食巡迴主廚'; // 進階稱號
  else if (totalOrders >= 2) rankBadge.innerText = '🍳 關渡紅橋見習生'; // 成長稱號
  else rankBadge.innerText = '🌱 實習小廚師'; // 初始稱號

  document.querySelectorAll('.nav-btn').forEach((btn, idx) => btn.classList.toggle('active', idx === currentIslandId)); // 高亮當前島按鈕
  const isl = ISLANDS[currentIslandId]; // 取得當前島
  document.getElementById('current-island-badge').innerText = `📍 ${isl.name}`; // 更新地點標籤

  const storyEl = document.getElementById('story-display'); // 故事文字
  const workBtn = document.getElementById('work-btn'); // 兼差按鈕

  if (currentIslandId === 0) { // 起點碼頭
    storyEl.innerText = masteredIslands === 5
      ? '🎉 恭喜五島美食全制霸！你可以繼續在各島衝高 Combo 連擊與累積更多現金！'
      : '從起點碼頭出發！前往 1~5 號美食島嶼當廚師，每間餐廳都有專屬的料理製作玩法！'; // 起點引導
    workBtn.disabled = true; // 禁用按鈕
    workBtn.innerText = '⚓ 請先前往美食島嶼'; // 按鈕文字
  } else { // 1~5 號美食島
    const modeNames = { 1: '長按倒珍奶水位', 2: '撈麵與配料組裝', 3: '三口味冰淇淋疊疊樂', 4: '雙面計時煎牛排', 5: '熬煮咖哩與防焦攪拌' }; // 各島玩法提示
    storyEl.innerText = `抵達「${isl.name}」！本島廚房特色：【${modeNames[currentIslandId]}】，按下兼差開始接單！`; // 島嶼提示
    workBtn.disabled = false; // 啟用按鈕
    workBtn.innerText = `👨‍🍳 接下「${isl.name}」廚師兼差`; // 按鈕文字
  } // 結束分支
} // 結束 updateStoryAndHUD 函式

function openChefWork() { // 定義開啟指定島嶼專屬廚房工作台並產生客人訂單的函式
  if (currentIslandId === 0) return; // 起點不可兼差
  closeUpgradeShop(); // 關閉商店

  const cust = CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)]; // 隨機挑選客人
  patienceLeft = MAX_PATIENCE; // 重置客人耐心 25 秒
  isCookingModalOpen = true; // 開啟工作台

  playSound('order'); // 播放新訂單音效
  spawn3DQueueCustomer(currentIslandId); // 在 3D 場景生成排隊客人

  const stageEl = document.getElementById('kitchen-stage'); // 廚房互動舞台
  const actionsEl = document.getElementById('chef-actions'); // 按鈕列
  const mult = upgrades.pan ? 1.5 : 1.0; // 黃金廚具加成倍率

  if (currentIslandId === 1) { // ================= 1. 珍珠奶茶島嶼（長按倒飲料控制水位） =================
    const basePrice = Math.round(100 * mult); // 基礎價格
    currentOrder = { customer: cust.name, dishName: '黑糖珍珠鮮奶茶（請倒滿 92%~100%）', basePrice }; // 設定訂單
    kitchenState = { fillLevel: 0, isPouring: false, finished: false }; // 初始化水位狀態

    document.getElementById('chef-modal-title').innerText = '🧋 珍珠奶茶島嶼・手搖吧檯'; // 標題
    stageEl.innerHTML = `
      <div id="boba-stream"></div>
      <div class="boba-cup-wrap">
        <div class="boba-target-line" title="完美滿杯區"></div>
        <div id="boba-liquid"></div>
        <div class="boba-pearls">⚫⚫⚫⚫⚫</div>
      </div>
      <div id="kitchen-feedback">按住「長按倒茶（或按住空白鍵）」倒入奶茶，放開即停止！</div>
    `; // 渲染透明手搖杯與滿杯線
    actionsEl.innerHTML = `
      <button class="action-btn primary-cook-btn" id="pour-btn"
        onmousedown="startPourBoba()" onmouseup="stopPourBoba()" onmouseleave="stopPourBoba()"
        ontouchstart="startPourBoba()" ontouchend="stopPourBoba()">🧋 長按倒茶（或按住空白鍵）</button>
    `; // 渲染長按倒飲料按鈕
  } else if (currentIslandId === 2) { // ================= 2. 拉麵島嶼（撈麵＋客製配料組裝） =================
    const toppingPool = [ // 可選配料庫
      { id: 'chashu', label: '🥩 炙燒叉燒' }, // 配料 1
      { id: 'egg', label: '🥚 溏心蛋' }, // 配料 2
      { id: 'nori', label: '🌿 脆海苔' }, // 配料 3
      { id: 'corn', label: '🌽 甜玉米' } // 配料 4
    ]; // 結束配料庫
    const shuffled = [...toppingPool].sort(() => Math.random() - 0.5); // 隨機洗牌
    const wanted = shuffled.slice(0, 2); // 客人隨機點 2 種配料
    const basePrice = Math.round(190 * mult); // 基礎價格
    currentOrder = {
      customer: cust.name,
      dishName: `豚骨拉麵（指定配料：${wanted[0].label} ＋ ${wanted[1].label}）`,
      basePrice,
      wantedIds: wanted.map(w => w.id)
    }; // 設定訂單
    kitchenState = { hasNoodle: false, addedToppings: [], mistakes: 0 }; // 初始化拉麵碗狀態

    document.getElementById('chef-modal-title').innerText = '🍜 拉麵島嶼・日式煮麵檯'; // 標題
    stageEl.innerHTML = `
      <div class="ramen-bowl-box" id="ramen-bowl-view">🥣 空拉麵碗</div>
      <div class="topping-grid">
        <button class="ing-btn" id="btn-noodle" onclick="addRamenNoodle()">🔥 1. 煮麵撈起入碗</button>
        ${toppingPool.map(t => `<button class="ing-btn" id="btn-top-${t.id}" onclick="addRamenTopping('${t.id}', '${t.label}')">${t.label}</button>`).join('')}
      </div>
      <div id="kitchen-feedback">步驟：先點「煮麵撈起入碗」，再放入客人指定的兩種配料！</div>
    `; // 渲染拉麵碗與配料盤
    actionsEl.innerHTML = `<button class="action-btn serve-btn" id="ramen-serve-btn" onclick="completeRamenOrder()" disabled>🍜 完成拉麵並出餐</button>`; // 出餐按鈕
  } else if (currentIslandId === 3) { // ================= 3. 冰淇淋島嶼（三口味選擇疊疊樂） =================
    const flavors = [ // 三種冰淇淋口味
      { id: 'strawberry', name: '🍓 草莓', color: '#f472b6' }, // 口味 1
      { id: 'matcha', name: '🍵 抹茶', color: '#34d399' }, // 口味 2
      { id: 'choco', name: '🍫 巧克力', color: '#78350f' } // 口味 3
    ]; // 結束口味表
    const targetScoops = [ // 客人指定 3 球口味組合
      flavors[Math.floor(Math.random() * 3)],
      flavors[Math.floor(Math.random() * 3)],
      flavors[Math.floor(Math.random() * 3)]
    ]; // 隨機 3 球
    const basePrice = Math.round(135 * mult); // 基礎價格
    currentOrder = {
      customer: cust.name,
      dishName: `三球甜筒（由下到上：${targetScoops.map(s => s.name).join(' → ')}）`,
      basePrice,
      targetScoops
    }; // 設定訂單
    kitchenState = { currentScoops: [], mistakes: 0 }; // 初始化甜筒球數

    document.getElementById('chef-modal-title').innerText = '🍨 冰淇淋島嶼・三色霜淇淋吧'; // 標題
    stageEl.innerHTML = `
      <div class="cone-display" id="cone-stack">
        <div class="cone-base"></div>
      </div>
      <div class="topping-grid">
        ${flavors.map(f => `<button class="ing-btn" onclick="scoopIceCream('${f.id}', '${f.name}', '${f.color}')">${f.name}球</button>`).join('')}
        <button class="ing-btn" onclick="resetIceCreamCone()">🗑️ 重做甜筒</button>
      </div>
      <div id="kitchen-feedback">請依照客人氣泡「由下到上」的順序點擊三種口味！</div>
    `; // 渲染甜筒與三口味機
    actionsEl.innerHTML = `<button class="action-btn serve-btn" id="ice-serve-btn" onclick="completeIceCreamOrder()" disabled>🍨 遞出三色冰淇淋</button>`; // 出餐按鈕
  } else if (currentIslandId === 4) { // ================= 4. 牛排島嶼（雙面計時煎烤＋翻面） =================
    const basePrice = Math.round(280 * mult); // 基礎價格
    currentOrder = { customer: cust.name, dishName: '五分熟炙燒沙朗牛排（正反兩面皆需煎至綠色黃金區！）', basePrice }; // 設定訂單
    kitchenState = { frontCook: 0, backCook: 0, activeSide: 'front', isDone: false }; // 初始化牛排雙面熟度

    document.getElementById('chef-modal-title').innerText = '🥩 牛排島嶼・高溫鐵板燒'; // 標題
    stageEl.innerHTML = `
      <div class="grill-pan">
        <div id="steak-meat">🔥 正在煎：正面</div>
      </div>
      <div class="steak-meters">
        <div class="meter-box">
          <div class="meter-label">正面熟度（目標 60%~85%）</div>
          <div class="meter-track"><div class="meter-gold-zone"></div><div class="meter-fill" id="steak-front-fill"></div></div>
        </div>
        <div class="meter-box">
          <div class="meter-label">背面熟度（目標 60%~85%）</div>
          <div class="meter-track"><div class="meter-gold-zone"></div><div class="meter-fill" id="steak-back-fill"></div></div>
        </div>
      </div>
      <div id="kitchen-feedback">正面快進入綠色黃金區時按「🔄 翻面」，背面也熟了就按「🍽️ 起鍋出餐」！</div>
    `; // 渲染鐵板牛排與正反熟度計
    actionsEl.innerHTML = `
      <button class="action-btn secondary-cook-btn" id="flip-steak-btn" onclick="flipSteakSide()">🔄 牛排翻面（或按空白鍵）</button>
      <button class="action-btn serve-btn" id="plate-steak-btn" onclick="finishSteakOrder()">🍽️ 起鍋出餐</button>
    `; // 渲染翻面與出餐按鈕
  } else if (currentIslandId === 5) { // ================= 5. 咖哩島嶼（火候熬煮＋攪拌防焦底） =================
    const basePrice = Math.round(185 * mult); // 基礎價格
    currentOrder = { customer: cust.name, dishName: '濃郁香料牛肉咖哩飯（熬煮至 100% 且鍋底不可燒焦！）', basePrice }; // 設定訂單
    kitchenState = { stewProgress: 0, burnLevel: 0, finished: false }; // 初始化熬煮度與焦底度

    document.getElementById('chef-modal-title').innerText = '🍛 咖哩島嶼・香料大鍋廚房'; // 標題
    stageEl.innerHTML = `
      <div class="curry-pot">
        <div id="curry-liquid">🍛</div>
      </div>
      <div class="steak-meters">
        <div class="meter-box">
          <div class="meter-label">咖哩濃郁完成度（達 100% 可出餐）</div>
          <div class="meter-track"><div class="meter-fill" id="curry-prog-fill" style="background:#10b981;"></div></div>
        </div>
        <div class="meter-box">
          <div class="meter-label">鍋底焦黑警戒（達 100% 會燒焦！）</div>
          <div class="meter-track"><div class="meter-fill" id="curry-burn-fill" style="background:#ef4444;"></div></div>
        </div>
      </div>
      <div id="kitchen-feedback">大鍋持續加熱中！不斷點擊「🥄 攪拌咖哩鍋」加速熟成並防止鍋底燒焦！</div>
    `; // 渲染咖哩大鍋與雙進度條
    actionsEl.innerHTML = `
      <button class="action-btn primary-cook-btn" onclick="stirCurryPot()">🥄 攪拌咖哩鍋（或連按空白鍵）</button>
    `; // 渲染攪拌按鈕
  } // 結束五島廚房生成分支

  document.getElementById('customer-avatar').innerText = cust.avatar; // 設定客人頭像
  document.getElementById('order-customer').innerText = `客人「${currentOrder.customer}」點餐：`; // 設定客人名
  document.getElementById('order-item').innerText = currentOrder.dishName; // 設定訂單內容
  document.getElementById('order-price').innerText = `+$${currentOrder.basePrice}`; // 設定基礎賞金
  document.getElementById('chef-modal').style.display = 'flex'; // 顯示工作台視窗
} // 結束 openChefWork 函式

function updateKitchenLoop(deltaTime) { // 定義每幀更新客人耐心條與持續型廚房物理（倒珍奶、煎牛排、熬咖哩）的函式
  if (!currentOrder) return; // 若無訂單則返回

  // 1. 更新客人耐心倒數條
  patienceLeft = Math.max(0, patienceLeft - deltaTime); // 扣除耐心秒數
  const ratio = patienceLeft / MAX_PATIENCE; // 剩餘比例
  const pFill = document.getElementById('patience-fill'); // 取得耐心條
  if (pFill) { // 更新寬度與顏色
    pFill.style.width = `${ratio * 100}%`; // 寬度
    pFill.style.background = ratio > 0.5 ? '#10b981' : (ratio > 0.25 ? '#f59e0b' : '#ef4444'); // 綠 -> 黃 -> 紅
  } // 結束耐心條更新

  // 2. 【珍奶島】長按倒飲料時持續升高水位
  if (currentIslandId === 1 && kitchenState.isPouring && !kitchenState.finished) { // 正在倒飲料
    kitchenState.fillLevel = Math.min(115, kitchenState.fillLevel + deltaTime * 46); // 水位上升速度
    const liq = document.getElementById('boba-liquid'); // 液體元素
    if (liq) liq.style.height = `${Math.min(100, kitchenState.fillLevel)}%`; // 更新杯內水位高度

    if (kitchenState.fillLevel > 102) { // 超過杯口滿出來了！
      stopPourBoba(); // 自動停止並結算溢出扣分
    } // 結束溢出判斷
  } // 結束珍奶水位更新

  // 3. 【牛排島】高溫鐵板持續加熱目前朝下的那一面
  if (currentIslandId === 4 && !kitchenState.isDone) { // 正在煎牛排
    const heatSpeed = 24; // 每秒增加 24% 熟度
    if (kitchenState.activeSide === 'front') { // 正面朝下受熱
      kitchenState.frontCook = Math.min(100, kitchenState.frontCook + deltaTime * heatSpeed); // 增加正面熟度
      const fBar = document.getElementById('steak-front-fill'); // 正面進度條
      if (fBar) fBar.style.width = `${kitchenState.frontCook}%`; // 更新寬度
    } else { // 背面朝下受熱
      kitchenState.backCook = Math.min(100, kitchenState.backCook + deltaTime * heatSpeed); // 增加背面熟度
      const bBar = document.getElementById('steak-back-fill'); // 背面進度條
      if (bBar) bBar.style.width = `${kitchenState.backCook}%`; // 更新寬度
    } // 結束正反受熱判斷

    const meatEl = document.getElementById('steak-meat'); // 取得牛排肉塊
    const curVal = kitchenState.activeSide === 'front' ? kitchenState.frontCook : kitchenState.backCook; // 當前受熱面熟度
    if (meatEl) { // 更新肉塊外觀
      if (curVal > 86) { meatEl.style.background = '#1e293b'; meatEl.innerText = '💨 快燒焦啦！'; } // 過熟焦黑
      else if (curVal >= 60) { meatEl.style.background = '#92400e'; meatEl.innerText = '✨ 黃金五分熟！'; } // 完美焦香
      else { meatEl.style.background = '#ef4444'; meatEl.innerText = kitchenState.activeSide === 'front' ? '🔥 正在煎：正面' : '🔥 正在煎：背面'; } // 持續煎烤中
    } // 結束肉塊外觀更新
  } // 結束牛排加熱更新

  // 4. 【咖哩島】大鍋持續熬煮並緩慢累積鍋底焦黑度
  if (currentIslandId === 5 && !kitchenState.finished) { // 正在熬煮咖哩
    kitchenState.stewProgress = Math.min(100, kitchenState.stewProgress + deltaTime * 12); // 自然熬煮進度
    kitchenState.burnLevel = Math.min(100, kitchenState.burnLevel + deltaTime * 19); // 鍋底焦黑度上升

    const pBar = document.getElementById('curry-prog-fill'); // 完成度條
    const bBar = document.getElementById('curry-burn-fill'); // 焦黑度條
    if (pBar) pBar.style.width = `${kitchenState.stewProgress}%`; // 更新完成度
    if (bBar) bBar.style.width = `${kitchenState.burnLevel}%`; // 更新焦黑度

    if (kitchenState.burnLevel >= 100) { // 沒攪拌導致鍋底燒焦！
      kitchenState.finished = true; // 結束本鍋
      finalizeOrderResult(0.4, false, '💥 哎呀！太久沒攪拌導致咖哩鍋底燒焦了，客人只付 40% 費用！'); // 扣錢結算
    } else if (kitchenState.stewProgress >= 100) { // 順利熬煮完成 100%！
      kitchenState.finished = true; // 結束本鍋
      const isClean = kitchenState.burnLevel < 45; // 焦黑度低於 45% 算完美香濃
      finalizeOrderResult(isClean ? 1.4 : 1.0, isClean, isClean ? '🌟 香濃滑順零焦底！客人超滿意給了高額小費！' : '👌 咖哩煮好啦！順利出餐！'); // 結算
    } // 結束咖哩完成判斷
  } // 結束咖哩更新
} // 結束 updateKitchenLoop 函式

// ==================== 【1. 珍奶島】倒飲料互動函式 ====================
function startPourBoba() { // 開始按住倒飲料
  if (currentIslandId !== 1 || kitchenState.finished) return; // 非珍奶島或已結束則返回
  kitchenState.isPouring = true; // 標記正在倒茶
  const stream = document.getElementById('boba-stream'); // 顯示茶飲水柱
  if (stream) stream.style.height = '135px'; // 水柱注入杯中
} // 結束 startPourBoba

function stopPourBoba() { // 放開按鍵停止倒飲料並依水位高低結算金額與客人情緒
  if (currentIslandId !== 1 || !kitchenState.isPouring || kitchenState.finished) return; // 未在倒茶則返回
  kitchenState.isPouring = false; // 停止倒茶
  kitchenState.finished = true; // 鎖定本杯結果
  const stream = document.getElementById('boba-stream'); // 隱藏水柱
  if (stream) stream.style.height = '0px'; // 收起水柱

  const lvl = Math.round(kitchenState.fillLevel); // 取得最終倒茶百分比
  if (lvl >= 92 && lvl <= 100) { // 完美倒滿（92% ~ 100%）
    finalizeOrderResult(1.5, true, `🌟 完美滿杯（${lvl}%）！客人超開心，多給 50% 小費！`); // 150% 金額
  } else if (lvl >= 75 && lvl < 92) { // 只倒了約 80%（75% ~ 91%）
    finalizeOrderResult(0.7, false, `😒 只有 ${lvl}% 滿！客人皺眉覺得偷工減料，少給了 30% 現金...`); // 70% 金額
  } else if (lvl > 100) { // 倒太滿溢出來
    finalizeOrderResult(0.5, false, `💦 倒太滿溢出來弄髒桌面了！客人有點生氣，只付一半！`); // 50% 金額
  } else { // 低於 75% 太少
    finalizeOrderResult(0.45, false, `😡 才倒 ${lvl}% 連半杯都不到！客人非常生氣，只付 45%！`); // 45% 金額
  } // 結束水位評分分支
} // 結束 stopPourBoba

// ==================== 【2. 拉麵島】煮麵與配料組裝函式 ====================
function addRamenNoodle() { // 步驟 1：煮麵撈起入碗
  if (kitchenState.hasNoodle) return; // 已加麵則返回
  kitchenState.hasNoodle = true; // 標記已有麵條
  playSound('pop'); // 音效
  document.getElementById('btn-noodle').disabled = true; // 禁用煮麵鈕
  document.getElementById('ramen-bowl-view').innerText = '🍜 熱騰騰拉麵'; // 更新碗畫面
  document.getElementById('kitchen-feedback').innerText = '麵條好啦！現在請加入客人指定的兩種配料！'; // 更新提示
} // 結束 addRamenNoodle

function addRamenTopping(id, label) { // 步驟 2：加入指定配料
  if (!kitchenState.hasNoodle) { // 還沒煮麵就放配料
    playSound('angry'); // 警告音
    document.getElementById('kitchen-feedback').innerText = '⚠️ 要先點「1. 煮麵撈起入碗」才能放配料喔！'; // 提醒
    return; // 返回
  } // 結束順序檢查
  if (kitchenState.addedToppings.includes(id)) return; // 避免重複點同一個

  if (currentOrder.wantedIds.includes(id)) { // 放對客人要的配料！
    playSound('pop'); // 音效
    kitchenState.addedToppings.push(id); // 加入已放清單
    document.getElementById(`btn-top-${id}`).disabled = true; // 禁用該鈕
    document.getElementById('ramen-bowl-view').innerText = `🍜 拉麵＋${kitchenState.addedToppings.length}樣配料`; // 更新碗畫面
    if (kitchenState.addedToppings.length === 2) { // 兩種指定配料都放齊了
      document.getElementById('ramen-serve-btn').disabled = false; // 啟用出餐鈕
      document.getElementById('kitchen-feedback').innerText = '✅ 配料完全正確！快按下「完成拉麵並出餐」！'; // 提示出餐
    } // 結束齊全判斷
  } else { // 放錯配料！
    playSound('angry'); // 錯誤音
    kitchenState.mistakes++; // 記錄失誤次數
    document.getElementById('kitchen-feedback').innerText = `❌ 客人沒點「${label}」喔！請看清楚氣泡再選！`; // 錯誤提示
  } // 結束配料對錯判斷
} // 結束 addRamenTopping

function completeRamenOrder() { // 完成拉麵出餐結算
  const isPerfect = kitchenState.mistakes === 0; // 零失誤即為完美
  finalizeOrderResult(isPerfect ? 1.4 : 0.85, isPerfect, isPerfect ? '🌟 配料精準無誤！客人讚不絕口給出高額小費！' : '👌 拉麵送出，但剛才拿錯配料讓客人等了一下。'); // 結算
} // 結束 completeRamenOrder

// ==================== 【3. 冰淇淋島】三口味甜筒疊疊樂函式 ====================
function scoopIceCream(id, name, color) { // 擠一球指定口味冰淇淋到甜筒上
  if (kitchenState.currentScoops.length >= 3) return; // 最多 3 球
  const idx = kitchenState.currentScoops.length; // 當前第幾球 (0, 1, 2)
  const expected = currentOrder.targetScoops[idx]; // 客人該層指定的口味

  playSound('pop'); // 音效
  kitchenState.currentScoops.push(id); // 記錄口味
  const stack = document.getElementById('cone-stack'); // 取得甜筒容器
  const ball = document.createElement('div'); // 建立冰淇淋球 DOM
  ball.className = 'scoop-ball'; // 套用樣式
  ball.style.background = color; // 套用口味顏色
  stack.appendChild(ball); // 疊加到甜筒上方

  if (expected.id !== id) { // 選錯口味順序
    kitchenState.mistakes++; // 失誤 +1
    document.getElementById('kitchen-feedback').innerText = `⚠️ 哎呀！這層客人要的是「${expected.name}」，可按重做甜筒或繼續！`; // 提示
  } else { // 選對口味
    document.getElementById('kitchen-feedback').innerText = `👍 第 ${idx + 1} 球「${name}」正確！`; // 提示
  } // 結束口味檢查

  if (kitchenState.currentScoops.length === 3) { // 疊滿 3 球後啟用出餐按鈕
    document.getElementById('ice-serve-btn').disabled = false; // 啟用出餐
  } // 結束 3 球判斷
} // 結束 scoopIceCream

function resetIceCreamCone() { // 重做甜筒清空球數
  playSound('pop'); // 音效
  kitchenState.currentScoops = []; // 清空陣列
  kitchenState.mistakes = 0; // 重置失誤
  document.getElementById('cone-stack').innerHTML = '<div class="cone-base"></div>'; // 恢復空甜筒
  document.getElementById('ice-serve-btn').disabled = true; // 禁用出餐
  document.getElementById('kitchen-feedback').innerText = '已換上新甜筒，請依序點擊三種口味！'; // 提示
} // 結束 resetIceCreamCone

function completeIceCreamOrder() { // 完成三色冰淇淋出餐結算
  const isPerfect = kitchenState.mistakes === 0; // 零失誤即完美
  finalizeOrderResult(isPerfect ? 1.45 : 0.75, isPerfect, isPerfect ? '🌟 口味與順序完全符合！客人超開心給了小費！' : '😅 口味有點做錯，客人勉強收下並給了折扣價。'); // 結算
} // 結束 completeIceCreamOrder

// ==================== 【4. 牛排島】翻面與起鍋結算函式 ====================
function flipSteakSide() { // 將鐵板上的牛排翻面（正面 <-> 背面）
  if (currentIslandId !== 4 || kitchenState.isDone) return; // 非牛排島或已起鍋則返回
  playSound('pop'); // 播放翻面音效
  kitchenState.activeSide = kitchenState.activeSide === 'front' ? 'back' : 'front'; // 切換受熱面
  const meatEl = document.getElementById('steak-meat'); // 取得牛排圖示
  if (meatEl) { // 翻轉視覺回饋
    meatEl.style.transform = 'scaleX(-1)'; // 翻轉動畫
    setTimeout(() => { if (meatEl) meatEl.style.transform = 'scaleX(1)'; }, 180); // 恢復
  } // 結束翻轉動畫
} // 結束 flipSteakSide

function finishSteakOrder() { // 起鍋出餐並依正反兩面熟度評分
  if (currentIslandId !== 4 || kitchenState.isDone) return; // 防重複點擊
  kitchenState.isDone = true; // 鎖定結果

  const f = kitchenState.frontCook; // 正面熟度
  const b = kitchenState.backCook; // 背面熟度
  const frontPerfect = f >= 60 && f <= 85; // 正面是否五分熟黃金區
  const backPerfect = b >= 60 && b <= 85; // 背面是否五分熟黃金區

  if (frontPerfect && backPerfect) { // 雙面皆完美黃金熟度！
    finalizeOrderResult(1.55, true, `🌟 雙面完美五分熟（正${Math.round(f)}%/背${Math.round(b)}%）！主廚級手藝小費爆表！`); // 155% 高額獎金
  } else if (f > 88 || b > 88) { // 有一面煎焦了
    finalizeOrderResult(0.5, false, `💨 有一面煎焦變黑了！客人不太開心，只付一半費用...`); // 50% 金額
  } else if (f < 45 || b < 45) { // 忘記翻面導致另一面還是生肉
    finalizeOrderResult(0.45, false, `🥶 另一面幾乎沒煎到還是生的！客人氣呼呼扣了大半費用！`); // 45% 金額
  } else { // 熟度尚可
    finalizeOrderResult(1.0, true, `👌 牛排熟度不錯，順利出餐收款！`); // 100% 金額
  } // 結束熟度評分分支
} // 結束 finishSteakOrder

// ==================== 【5. 咖哩島】攪拌咖哩鍋防焦函式 ====================
function stirCurryPot() { // 攪拌咖哩鍋：增加完成度並大幅降低鍋底焦黑度
  if (currentIslandId !== 5 || kitchenState.finished) return; // 防重複
  playSound('pop'); // 攪拌音效
  kitchenState.stewProgress = Math.min(100, kitchenState.stewProgress + 14); // 每次攪拌推進 14% 熟成
  kitchenState.burnLevel = Math.max(0, kitchenState.burnLevel - 24); // 每次攪拌降低 24% 焦黑度

  const liq = document.getElementById('curry-liquid'); // 取得咖哩液體
  if (liq) { // 旋轉攪拌動畫
    liq.style.transform = `rotate(${Math.random() * 40 - 20}deg) scale(1.08)`; // 晃動
    setTimeout(() => { if (liq) liq.style.transform = 'rotate(0deg) scale(1)'; }, 120); // 恢復
  } // 結束動畫
} // 結束 stirCurryPot

// ==================== 統一結算本單金額、連擊 Combo 與出餐按鈕 ====================
function finalizeOrderResult(multiplier, isGood, feedbackMsg) { // 定義計算最終現金、更新連擊並顯示「收現金」按鈕的函式
  const earned = Math.max(10, Math.round(currentOrder.basePrice * multiplier)); // 計算最終獲得金額
  currentOrder.finalEarned = earned; // 存入訂單
  currentOrder.isGood = isGood; // 記錄客人滿意度

  if (isGood) { // 客人滿意或完美
    comboCount++; // 連擊數 +1
    playSound('perfect'); // 播放完美音效
  } else { // 客人不滿意或生氣
    comboCount = 0; // 連擊中斷歸零
    playSound('angry'); // 播放生氣音效
  } // 結束連擊判斷

  const fb = document.getElementById('kitchen-feedback'); // 取得回饋文字框
  if (fb) fb.innerText = feedbackMsg; // 顯示評價說明
  document.getElementById('order-price').innerText = `實收 +$${earned}`; // 更新金額顯示
  document.getElementById('chef-actions').innerHTML = `
    <button class="action-btn serve-btn" onclick="collectCashAndNext()">💰 收下 $${earned} 現金（迎接下一位客人）</button>
  `; // 切換為收錢按鈕
} // 結束 finalizeOrderResult

function collectCashAndNext() { // 定義收下現金、更新五島集章與迎接下一位客人的函式
  if (!currentOrder) return; // 防呆
  const earned = currentOrder.finalEarned || currentOrder.basePrice; // 取得實收金額
  cash += earned; // 累加現金
  servedCountByIsland[currentIslandId] = (servedCountByIsland[currentIslandId] || 0) + 1; // 累加本島完成數

  playSound('cash'); // 收銀機叮噹聲
  spawnFloatingCashText(`+$${earned}${comboCount > 1 ? ` (${comboCount} COMBO!)` : ''}`); // 飄浮收錢與連擊特效
  updateStoryAndHUD(); // 更新左上角 HUD

  openChefWork(); // 立即開啟下一位客人的點餐訂單
} // 結束 collectCashAndNext

function spawnFloatingCashText(text) { // 定義在畫面上產生飛舞金錢特效文字的函式
  const el = document.createElement('div'); // 建立 DOM
  el.className = 'floating-cash'; // 套用飄浮樣式
  el.innerText = `💵 ${text}`; // 文字
  el.style.left = '50%'; // 水平置中
  el.style.top = '42%'; // 位於中上方
  document.body.appendChild(el); // 加入網頁
  setTimeout(() => el.remove(), 1150); // 結束後移除
} // 結束 spawnFloatingCashText

function closeChefWork() { // 定義關閉廚房工作台回到 3D 島嶼的函式
  isCookingModalOpen = false; // 關閉模式
  kitchenState = {}; // 清空廚房狀態
  remove3DQueueCustomer(); // 移除 3D 排隊客人
  document.getElementById('chef-modal').style.display = 'none'; // 隱藏視窗
} // 結束 closeChefWork

// ==================== 現金升級商店邏輯 ====================
function openUpgradeShop() { // 開啟商店
  closeChefWork(); // 關閉廚房
  refreshShopButtons(); // 更新按鈕
  document.getElementById('shop-modal').style.display = 'flex'; // 顯示
} // 結束 openUpgradeShop

function closeUpgradeShop() { // 關閉商店
  document.getElementById('shop-modal').style.display = 'none'; // 隱藏
} // 結束 closeUpgradeShop

function refreshShopButtons() { // 更新商店按鈕狀態
  const items = [ // 商品列表
    { key: 'shoes', btnId: 'buy-shoes', cost: 250 }, // 跑鞋
    { key: 'pan', btnId: 'buy-pan', cost: 450 }, // 黃金廚具
    { key: 'decor', btnId: 'buy-decor', cost: 650 } // 五島豪華燈串遮陽棚
  ]; // 結束列表
  items.forEach(it => { // 更新按鈕
    const btn = document.getElementById(it.btnId); // 取得按鈕
    if (upgrades[it.key]) { btn.innerText = '✅ 已擁有'; btn.disabled = true; } // 已擁有
    else { btn.innerText = `$${it.cost} 購買`; btn.disabled = cash < it.cost; } // 顯示價格
  }); // 結束迴圈
} // 結束 refreshShopButtons

function buyUpgrade(key, cost) { // 購買升級項目
  if (upgrades[key] || cash < cost) return; // 檢查現金
  cash -= cost; // 扣款
  upgrades[key] = true; // 標記擁有
  if (key === 'decor') unlockLuxuryDecor(); // 解鎖 3D 場景五島豪華彩燈遮陽棚
  playSound('cash'); // 音效
  spawnFloatingCashText(`-$${cost} 升級成功！`); // 飄浮提示
  updateStoryAndHUD(); // 更新 HUD
  refreshShopButtons(); // 更新商店
} // 結束 buyUpgrade

// ==================== 鍵盤與透視攝影機控制 ====================
function keyPressed() { // p5.js 鍵盤按下事件
  if ((key === 'e' || key === 'E') && currentIslandId !== 0 && !isCookingModalOpen) { // 按 E 接下兼差
    openChefWork(); // 開啟廚房
  } else if (key === ' ' && isCookingModalOpen) { // 在廚房中支援空白鍵操作
    if (currentIslandId === 1) startPourBoba(); // 珍奶島：按住空白鍵開始倒茶
    else if (currentIslandId === 4) flipSteakSide(); // 牛排島：按空白鍵翻面
    else if (currentIslandId === 5) stirCurryPot(); // 咖哩島：連按空白鍵攪拌
  } // 結束按鍵判斷
} // 結束 keyPressed

function keyReleased() { // p5.js 鍵盤放開事件（專供珍奶島「放開空白鍵即停止倒茶」）
  if (key === ' ' && isCookingModalOpen && currentIslandId === 1) { // 放開空白鍵
    stopPourBoba(); // 停止倒茶並結算水位
  } // 結束判斷
} // 結束 keyReleased

function updateCameraPosition() { // 更新透視攝影機位置（右上方 45 度俯視 + 柔和跟隨玩家）
  const focusX = playerObj ? playerObj.group.position.x * 0.45 : 0; // 鏡頭焦點 X
  const focusZ = playerObj ? playerObj.group.position.z * 0.45 : -2; // 鏡頭焦點 Z

  const currentDist = baseDistance / viewSize; // 依 viewSize 計算距離
  const camX = focusX + currentDist * Math.cos(camPitch) * Math.sin(camYaw); // 攝影機 X
  const camY = currentDist * Math.sin(camPitch); // 攝影機 Y
  const camZ = focusZ + currentDist * Math.cos(camPitch) * Math.cos(camYaw); // 攝影機 Z

  camera.position.set(camX, camY, camZ); // 設定攝影機座標
  camera.lookAt(focusX, 0.5, focusZ); // 對準群島中心
  camera.updateProjectionMatrix(); // 更新投影矩陣
} // 結束 updateCameraPosition

function mouseMoved() { // 游標上下移動控制攝影機視角由 50 度到 20 度
  if (isCookingModalOpen) return; // 廚房視窗開啟時不改變視角
  camera.fov = map(mouseY, 0, windowHeight, 50, 20, true); // 映射 50°~20°
  camera.updateProjectionMatrix(); // 套用視角
} // 結束 mouseMoved

function mouseWheel(event) { // 滑鼠滾輪改變 viewSize 縮放
  if (isCookingModalOpen) return; // 廚房開啟時不縮放
  viewSize -= event.delta * 0.001; // 增減縮放倍率
  viewSize = constrain(viewSize, 0.45, 2.6); // 限制範圍
  updateCameraPosition(); // 更新位置
  return false; // 阻止預設捲動
} // 結束 mouseWheel

function mousePressed() { // 按下滑鼠左鍵準備旋轉
  if (isCookingModalOpen) return; // 廚房開啟時不旋轉
  if (mouseButton === LEFT) { isDragging = true; prevMouseX = mouseX; prevMouseY = mouseY; } // 進入拖曳狀態
} // 結束 mousePressed

function mouseDragged() { // 拖曳滑鼠旋轉攝影機角度
  if (isCookingModalOpen) return; // 廚房開啟時不旋轉
  if (isDragging) { // 更新水平與垂直角度
    camYaw -= (mouseX - prevMouseX) * 0.008; // 水平旋轉
    camPitch += (mouseY - prevMouseY) * 0.008; // 垂直俯仰
    camPitch = constrain(camPitch, 0.2, Math.PI / 2 - 0.05); // 限制仰角
    prevMouseX = mouseX; prevMouseY = mouseY; // 更新滑鼠座標
    updateCameraPosition(); // 更新攝影機
  } // 結束拖曳判斷
} // 結束 mouseDragged

function mouseReleased() { // 放開滑鼠左鍵
  if (mouseButton === LEFT) isDragging = false; // 解除拖曳
} // 結束 mouseReleased

function windowResized() { // 視窗大小改變自適應
  camera.aspect = windowWidth / windowHeight; // 更新長寬比
  camera.updateProjectionMatrix(); // 更新矩陣
  renderer.setSize(windowWidth, windowHeight); // 調整畫布
} // 結束 windowResized