let scene; // 宣告全域變數儲存 Three.js 場景物件
let stripeTexture; // 宣告全域變數儲存平台側邊黃黑斜條紋貼圖
let turkishTileTexture; // 宣告全域變數儲存島嶼地板的土耳其幾何花磚貼圖
let waterMesh; // 宣告全域變數儲存半透明淡藍色水面網格
let entities = []; // 宣告陣列儲存各島嶼自主走動或騎單車的路人
let hotAirBalloons = []; // 宣告陣列儲存天空中漂浮移動的土耳其卡帕多奇亞熱氣球
let skyBirds = []; // 宣告陣列儲存天空中飛翔的小鳥與雲朵
let underwaterFish = []; // 宣告陣列儲存水下悠游的彩色魚群
let seaPlants = []; // 宣告陣列儲存水下搖曳的水草與珊瑚裝飾
let queueGuest = null; // 宣告全域變數儲存當前排隊點餐的 3D 客人與頭頂耐心條
let luxuryDecorGroup = null; // 宣告群組儲存商店購買後解鎖的「五島豪華燈串遮陽棚」
let playerObj = null; // 宣告全域變數儲存玩家操控的廚師主角模型
let colliders = []; // 宣告陣列儲存各島嶼地標、樹木與長椅的靜態碰撞範圍

// 定義起點碼頭 (0) 與五座食物形狀島嶼 (1~5) 的座標、可通行半徑與主題配色
const ISLANDS = [ // 宣告島嶼設定常數陣列
  { id: 0, name: '起點碼頭', theme: 'starter', x: 0, z: 18, radius: 6.2, top: 0xbae6fd, accent: 0x0284c7 }, // 0: 起點碼頭
  { id: 1, name: '珍珠奶茶島嶼', theme: 'boba', x: -19, z: 6, radius: 6.8, top: 0xfef3c7, accent: 0x92400e }, // 1: 珍珠奶茶形狀島嶼
  { id: 2, name: '拉麵島嶼', theme: 'ramen', x: -14, z: -13, radius: 6.8, top: 0xffedd5, accent: 0xea580c }, // 2: 拉麵碗形狀島嶼
  { id: 3, name: '冰淇淋島嶼', theme: 'icecream', x: 14, z: -13, radius: 6.8, top: 0xfce7f3, accent: 0xec4899 }, // 3: 冰淇淋甜筒形狀島嶼
  { id: 4, name: '牛排島嶼', theme: 'steak', x: 19, z: 6, radius: 6.8, top: 0xdcfce7, accent: 0xdc2626 }, // 4: 牛排形狀島嶼
  { id: 5, name: '咖哩島嶼', theme: 'curry', x: 0, z: -24, radius: 7.0, top: 0xfef9c3, accent: 0xd97706 } // 5: 咖哩鍋形狀島嶼
]; // 結束島嶼設定陣列

// 定義島嶼之間的關渡大橋風格連接路線
const BRIDGE_LINKS = [ // 宣告橋樑連接陣列
  [0, 1], // 起點碼頭 -> 1. 珍珠奶茶島嶼
  [0, 4], // 起點碼頭 -> 4. 牛排島嶼
  [1, 2], // 1. 珍珠奶茶島嶼 -> 2. 拉麵島嶼
  [4, 3], // 4. 牛排島嶼 -> 3. 冰淇淋島嶼
  [2, 5], // 2. 拉麵島嶼 -> 5. 咖哩島嶼
  [3, 5] // 3. 冰淇淋島嶼 -> 5. 咖哩島嶼
]; // 結束橋樑路線陣列

function initScene() { // 定義初始化完整 3D 群島與海陸空景觀的函式
  scene = new THREE.Scene(); // 建立 Three.js 場景實例
  scene.background = new THREE.Color(0xdbeeff); // 設定淡藍色晴空背景
  scene.fog = new THREE.FogExp2(0xdbeeff, 0.0042); // 加入柔和淡藍指數霧氣增加空間景深

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.72); // 建立柔和白色環境光
  scene.add(ambientLight); // 加入場景

  const dirLight = new THREE.DirectionalLight(0xfff6e5, 0.9); // 建立模擬陽光的暖白平行光
  dirLight.position.set(30, 52, 28); // 設定光源位於右上方 45 度方向
  dirLight.castShadow = true; // 啟用平行光陰影投射
  dirLight.shadow.mapSize.width = 2048; // 設定高解析度陰影貼圖寬度
  dirLight.shadow.mapSize.height = 2048; // 設定高解析度陰影貼圖高度
  dirLight.shadow.camera.near = 0.5; // 設定陰影攝影機近裁剪面
  dirLight.shadow.camera.far = 170; // 設定陰影攝影機遠裁剪面
  const d = 46; // 設定陰影涵蓋範圍半徑
  dirLight.shadow.camera.left = -d; // 左邊界
  dirLight.shadow.camera.right = d; // 右邊界
  dirLight.shadow.camera.top = d; // 上邊界
  dirLight.shadow.camera.bottom = -d; // 下邊界
  dirLight.shadow.bias = -0.0005; // 微調陰影偏移量消除表面條紋瑕疵
  scene.add(dirLight); // 加入場景

  stripeTexture = createHazardTexture(); // 產生黃黑斜條紋紋理貼圖
  turkishTileTexture = createTurkishTileTexture(); // 產生土耳其幾何花磚地板貼圖

  createUnderwaterWorld(); // 【水下】建立海底沙床、珊瑚礁、搖曳水草與悠游魚群
  createWater(); // 建立半透明淡藍色水面
  createFoodShapedIslands(); // 【島嶼形狀】建立起點碼頭與五座「食物造型」主題島嶼＋土耳其花磚地板
  createGuanduArchBridges(); // 建立關渡大橋風格紅色鋼拱橋連接各島嶼
  populateIslandThemes(); // 【裝飾】建立主題地標、土耳其惡魔之眼、彩繪燈籠、綠/紫多邊形樹與長椅
  createSkyWorld(); // 【天上】建立卡帕多奇亞熱氣球群、飄浮白雲與飛翔小鳥
  createLuxuryDecorations(); // 預先建立「五島豪華燈串遮陽棚」
  createPlayerChef(); // 建立玩家廚師主角模型
  createGuestsAndPassersby(); // 建立各島嶼走動或騎單車的路人
} // 結束 initScene 函式

function createHazardTexture() { // 定義動態繪製黃黑斜條紋貼圖的函式
  const canvas = document.createElement('canvas'); // 建立 2D 畫布
  canvas.width = 128; canvas.height = 128; // 設定尺寸
  const ctx = canvas.getContext('2d'); // 取得 2D 繪圖環境

  ctx.fillStyle = '#facc15'; // 亮黃色底色
  ctx.fillRect(0, 0, 128, 128); // 填滿底色

  ctx.fillStyle = '#1e293b'; // 深炭黑色斜條紋
  for (let i = -128; i < 256; i += 32) { // 等距斜條紋
    ctx.beginPath(); // 開始路徑
    ctx.moveTo(i, 0); ctx.lineTo(i + 16, 0); ctx.lineTo(i - 112, 128); ctx.lineTo(i - 128, 128); // 四邊形頂點
    ctx.closePath(); ctx.fill(); // 填滿黑色
  } // 結束迴圈

  const texture = new THREE.CanvasTexture(canvas); // 轉為紋理
  texture.wrapS = THREE.RepeatWrapping; texture.wrapT = THREE.RepeatWrapping; // 重複平鋪
  texture.repeat.set(6, 1); // 水平重複 6 次
  return texture; // 回傳貼圖
} // 結束 createHazardTexture 函式

function createTurkishTileTexture() { // 定義動態繪製土耳其伊茲尼克幾何花磚地板貼圖的函式
  const canvas = document.createElement('canvas'); // 建立 2D 畫布
  canvas.width = 256; canvas.height = 256; // 設定尺寸
  const ctx = canvas.getContext('2d'); // 取得 2D 繪圖環境

  ctx.fillStyle = '#fffdf7'; // 土耳其白瓷底色
  ctx.fillRect(0, 0, 256, 256); // 填滿底色

  ctx.strokeStyle = '#0284c7'; // 土耳其鈷藍線條
  ctx.lineWidth = 4; // 線寬
  ctx.strokeRect(8, 8, 240, 240); // 外框

  ctx.fillStyle = '#0ea5e9'; // 土耳其藍菱形花瓣
  for (let r = 0; r < 2; r++) { // 2x2 拼花
    for (let c = 0; c < 2; c++) { // 水平格
      const cx = 64 + c * 128; const cy = 64 + r * 128; // 中心點
      ctx.beginPath(); // 菱形
      ctx.moveTo(cx, cy - 36); ctx.lineTo(cx + 36, cy); ctx.lineTo(cx, cy + 36); ctx.lineTo(cx - 36, cy); // 四點
      ctx.closePath(); ctx.fill(); // 填滿藍

      ctx.fillStyle = '#e11d48'; // 土耳其紅心圓點
      ctx.beginPath(); ctx.arc(cx, cy, 12, 0, Math.PI * 2); ctx.fill(); // 圓點

      ctx.fillStyle = '#f59e0b'; // 薑黃星點
      ctx.beginPath(); ctx.arc(cx + 28, cy + 28, 5, 0, Math.PI * 2); ctx.fill(); // 星點
      ctx.fillStyle = '#0ea5e9'; // 還原藍花色
    } // 結束內層迴圈
  } // 結束外層迴圈

  const tex = new THREE.CanvasTexture(canvas); // 轉為紋理
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping; // 重複平鋪
  tex.repeat.set(2, 2); // 2x2 花磚重複
  return tex; // 回傳花磚貼圖
} // 結束 createTurkishTileTexture 函式

function createUnderwaterWorld() { // 定義建立【水下世界】（海底沙床、珊瑚礁、搖曳水草與游動魚群）的函式
  const seabed = new THREE.Mesh( // 海底金沙床
    new THREE.PlaneGeometry(420, 420), // 大範圍海底
    new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.95 }) // 暖沙色
  ); // 結束海底
  seabed.rotation.x = -Math.PI / 2; // 水平躺平
  seabed.position.y = -4.2; // 海底高度
  seabed.receiveShadow = true; // 接收陰影
  scene.add(seabed); // 加入場景

  const coralColors = [0xf43f5e, 0xf97316, 0xa855f7, 0xec4899, 0x14b8a6]; // 珊瑚色彩
  const coralSpots = [ // 水下珊瑚位置
    [-8, 12], [8, 13], [-12, -4], [12, -4], [0, -10], [-22, -6], [22, -6], [6, 4], [-6, 4]
  ]; // 結束珊瑚位置

  coralSpots.forEach(([cx, cz], idx) => { // 建立珊瑚叢與水草
    const cColor = coralColors[idx % coralColors.length]; // 顏色
    for (let k = 0; k < 3; k++) { // 每叢三顆多面體珊瑚
      const coral = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55 + k * 0.15, 0), new THREE.MeshStandardMaterial({ color: cColor, roughness: 0.7, flatShading: true })); // 多面體珊瑚
      coral.position.set(cx + (k - 1) * 0.65, -3.7 + k * 0.15, cz + ((k % 2) - 0.5) * 0.5); // 位置
      scene.add(coral); // 加入場景
    } // 結束珊瑚迴圈

    const weed = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.8, 6), new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.6 })); // 搖曳水草
    weed.position.set(cx + 0.9, -3.3, cz - 0.4); // 位置
    scene.add(weed); // 加入場景
    seaPlants.push({ mesh: weed, phase: idx * 0.9 }); // 存入陣列
  }); // 結束迴圈

  const fishColors = [0xff5722, 0xffeb3b, 0x00bcd4, 0xff4081, 0x4caf50]; // 魚群顏色
  for (let i = 0; i < 16; i++) { // 生成 16 隻水下小魚
    const fishGroup = new THREE.Group(); // 魚群組
    const fCol = fishColors[i % fishColors.length]; // 魚色
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshStandardMaterial({ color: fCol, roughness: 0.35 })); // 魚身
    body.scale.set(1.4, 0.85, 0.7); // 魚形比例
    fishGroup.add(body); // 加入魚群

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.35, 6), new THREE.MeshStandardMaterial({ color: fCol, roughness: 0.4 })); // 魚尾
    tail.rotation.z = Math.PI / 2; tail.position.x = -0.45; // 魚尾位置
    fishGroup.add(tail); // 加入魚群

    const centerX = (Math.random() - 0.5) * 44; // 繞圈中心 X
    const centerZ = (Math.random() - 0.5) * 40; // 繞圈中心 Z
    const depthY = -1.6 - Math.random() * 1.6; // 游動深度
    fishGroup.position.set(centerX, depthY, centerZ); // 初始座標
    scene.add(fishGroup); // 加入場景

    underwaterFish.push({ // 存入魚群陣列
      group: fishGroup, centerX, centerZ, depthY,
      radius: 2.5 + Math.random() * 3.5, speed: 0.8 + Math.random() * 1.1, angle: Math.random() * Math.PI * 2
    }); // 結束推入
  } // 結束魚群迴圈
} // 結束 createUnderwaterWorld 函式

function createWater() { // 定義建立半透明淡藍色水面的函式
  const waterGeo = new THREE.PlaneGeometry(420, 420, 32, 32); // 大範圍水面
  const waterMat = new THREE.MeshStandardMaterial({ // 半透明淡藍材質
    color: 0x38bdf8, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.62
  }); // 結束材質
  waterMesh = new THREE.Mesh(waterGeo, waterMat); // 水面網格
  waterMesh.rotation.x = -Math.PI / 2; waterMesh.position.y = -0.7; waterMesh.receiveShadow = true; // 位置與陰影
  scene.add(waterMesh); // 加入場景
} // 結束 createWater 函式

function createFoodShapedIslands() { // 定義把起點與五座島嶼做成「對應食物形狀」的立體島嶼函式
  const sideMat = new THREE.MeshStandardMaterial({ map: stripeTexture, roughness: 0.55 }); // 黃黑斜條紋側面材質
  const tileFloorMat = new THREE.MeshStandardMaterial({ map: turkishTileTexture, roughness: 0.65 }); // 土耳其幾何花磚地板材質

  ISLANDS.forEach(isl => { // 走訪每一座島嶼
    const islandGroup = new THREE.Group(); // 建立該座食物造型島嶼群組
    islandGroup.position.set(isl.x, 0, isl.z); // 放置於世界座標 (y = 0，頂面 y = 0.6)

    const topMat = new THREE.MeshStandardMaterial({ color: isl.top, roughness: 0.82 }); // 島嶼主題色地坪材質
    const accentMat = new THREE.MeshStandardMaterial({ color: isl.accent, roughness: 0.65 }); // 食物重點色材質

    if (isl.theme === 'starter') { // 【0. 起點碼頭】八角港口圓台＋花磚甲板
      const dock = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.5, 1.2, 8), [sideMat, topMat, topMat]); // 八角港口圓台
      dock.castShadow = true; dock.receiveShadow = true; islandGroup.add(dock); // 加入群組

      const tile = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 0.04, 8), tileFloorMat); // 中央花磚地板
      tile.position.y = 0.61; tile.receiveShadow = true; islandGroup.add(tile); // 加入群組
    } else if (isl.theme === 'boba') { // 【1. 珍珠奶茶島嶼】巨型奶茶圓柱島＋周圍一圈黑糖珍珠小礁島
      const cupBase = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 5.2, 1.2, 24), [sideMat, topMat, topMat]); // 奶茶杯形狀主島
      cupBase.castShadow = true; cupBase.receiveShadow = true; islandGroup.add(cupBase); // 加入群組

      const tile = new THREE.Mesh(new THREE.CylinderGeometry(4.0, 4.0, 0.04, 20), tileFloorMat); // 圓形土耳其花磚地板
      tile.position.y = 0.61; tile.receiveShadow = true; islandGroup.add(tile); // 加入群組

      for (let i = 0; i < 8; i++) { // 8 顆珍珠礁環繞主島
        const ang = (i / 8) * Math.PI * 2; // 環繞角度
        const pearlIsland = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 1.0, 12), [sideMat, accentMat, accentMat]); // 珍珠小島
        pearlIsland.position.set(Math.cos(ang) * 6.4, -0.1, Math.sin(ang) * 6.4); // 位置
        pearlIsland.castShadow = true; pearlIsland.receiveShadow = true; islandGroup.add(pearlIsland); // 加入群組
      } // 結束珍珠迴圈
    } else if (isl.theme === 'ramen') { // 【2. 拉麵島嶼】日式拉麵碗形狀主島＋碗緣飾環＋花磚地板
      const bowlIsland = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 4.8, 1.2, 24), [sideMat, topMat, topMat]); // 碗狀擴口島嶼
      bowlIsland.castShadow = true; bowlIsland.receiveShadow = true; islandGroup.add(bowlIsland); // 加入群組

      const rim = new THREE.Mesh(new THREE.TorusGeometry(6.1, 0.35, 8, 24), accentMat); // 碗緣紅橘飾環
      rim.rotation.x = Math.PI / 2; rim.position.y = 0.62; rim.castShadow = true; islandGroup.add(rim); // 加入群組

      const tile = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 0.04, 18), tileFloorMat); // 花磚地板
      tile.position.y = 0.61; tile.receiveShadow = true; islandGroup.add(tile); // 加入群組
    } else if (isl.theme === 'icecream') { // 【3. 冰淇淋島嶼】圓形冰淇淋球主島＋餅乾甜筒半島
      const scoopIsland = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 5.5, 1.2, 24), [sideMat, topMat, topMat]); // 草莓粉冰淇淋球主島
      scoopIsland.castShadow = true; scoopIsland.receiveShadow = true; islandGroup.add(scoopIsland); // 加入群組

      const coneIsland = new THREE.Mesh(new THREE.ConeGeometry(4.2, 6.2, 3), [new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.75 }), topMat, topMat]); // 三角甜筒形狀半島
      coneIsland.rotation.x = -Math.PI / 2; coneIsland.rotation.z = Math.PI; // 尖端朝南延伸
      coneIsland.position.set(0, 0, 5.8); coneIsland.castShadow = true; coneIsland.receiveShadow = true; islandGroup.add(coneIsland); // 加入群組

      const tile = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 3.8, 0.04, 18), tileFloorMat); // 花磚地板
      tile.position.y = 0.61; tile.receiveShadow = true; islandGroup.add(tile); // 加入群組
    } else if (isl.theme === 'steak') { // 【4. 牛排島嶼】厚切丁骨牛排形狀主島＋白色骨柄造型
      const steakBody = new THREE.Mesh(new THREE.CylinderGeometry(6.0, 5.8, 1.2, 16), [sideMat, topMat, topMat]); // 厚切牛排肉塊主島
      steakBody.scale.set(1.15, 1, 0.92); // 牛排輪廓比例
      steakBody.castShadow = true; steakBody.receiveShadow = true; islandGroup.add(steakBody); // 加入群組

      const boneStick = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 3.2, 12), [sideMat, new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 })]); // 白色骨柄造型
      boneStick.rotation.z = Math.PI / 2; boneStick.position.set(6.2, 0, 0); // 骨柄向外延伸
      boneStick.castShadow = true; boneStick.receiveShadow = true; islandGroup.add(boneStick); // 加入群組

      const tile = new THREE.Mesh(new THREE.CylinderGeometry(3.9, 3.9, 0.04, 16), tileFloorMat); // 花磚地板
      tile.position.y = 0.61; tile.receiveShadow = true; islandGroup.add(tile); // 加入群組
    } else if (isl.theme === 'curry') { // 【5. 咖哩島嶼】薑黃咖哩鍋圓島＋側邊白飯造型小島
      const curryPotIsland = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.0, 1.2, 24), [sideMat, topMat, topMat]); // 咖哩鍋主島
      curryPotIsland.castShadow = true; curryPotIsland.receiveShadow = true; islandGroup.add(curryPotIsland); // 加入群組

      const riceSide = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.2, 1.2, 18), [sideMat, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 })]); // 白飯造型小島
      riceSide.position.set(5.6, 0, -2.2); riceSide.castShadow = true; riceSide.receiveShadow = true; islandGroup.add(riceSide); // 加入群組

      const tile = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.1, 0.04, 20), tileFloorMat); // 花磚地板
      tile.position.y = 0.61; tile.receiveShadow = true; islandGroup.add(tile); // 加入群組
    } // 結束食物形狀島嶼分支

    scene.add(islandGroup); // 將整座食物造型島嶼加入場景
  }); // 結束所有島嶼建立迴圈
} // 結束 createFoodShapedIslands 函式

function createGuanduArchBridges() { // 定義建立關渡大橋風格紅色鋼拱橋連接各島嶼的函式
  const redSteelMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.38, metalness: 0.25 }); // 關渡大橋正紅鋼構
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.75 }); // 深灰橋面
  const cableMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.5 }); // 白色吊索

  BRIDGE_LINKS.forEach(([idA, idB]) => { // 走訪每組相連島嶼
    const islA = ISLANDS[idA]; // 起點島
    const islB = ISLANDS[idB]; // 終點島

    const dx = islB.x - islA.x; // X 差
    const dz = islB.z - islA.z; // Z 差
    const totalDist = Math.hypot(dx, dz); // 總距離
    const angle = Math.atan2(dx, dz); // 水平旋轉角

    const trim = 5.4; // 橋頭內縮
    const spanLength = Math.max(4.0, totalDist - trim * 2); // 跨海橋長
    const midX = (islA.x + islB.x) / 2; // 中點 X
    const midZ = (islA.z + islB.z) / 2; // 中點 Z

    const bridgeGroup = new THREE.Group(); // 橋樑群組
    bridgeGroup.position.set(midX, 0.62, midZ); // 位置
    bridgeGroup.rotation.y = angle; // 旋轉對準

    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, spanLength), deckMat); // 橋面
    deck.castShadow = true; deck.receiveShadow = true; // 陰影
    bridgeGroup.add(deck); // 加入群組

    const archHeight = Math.min(4.2, spanLength * 0.36); // 紅色鋼拱高度
    const archSegments = 14; // 分段數
    const halfSpan = spanLength / 2; // 半跨長

    [-1.08, 1.08].forEach(sideX => { // 左右雙側紅色鋼拱與吊索
      for (let i = 0; i < archSegments; i++) { // 迴圈建拱肋
        const t0 = i / archSegments; const t1 = (i + 1) / archSegments; // 比例
        const z0 = -halfSpan + t0 * spanLength; const z1 = -halfSpan + t1 * spanLength; // Z 座標
        const y0 = 4 * archHeight * t0 * (1 - t0); const y1 = 4 * archHeight * t1 * (1 - t1); // 拱高

        const segLen = Math.hypot(z1 - z0, y1 - y0) + 0.05; // 段長
        const archSeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, segLen), redSteelMat); // 拱肋方塊
        archSeg.position.set(sideX, (y0 + y1) / 2, (z0 + z1) / 2); // 位置
        archSeg.rotation.x = -Math.atan2(y1 - y0, z1 - z0); // 傾角
        archSeg.castShadow = true; // 投射陰影
        bridgeGroup.add(archSeg); // 加入群組

        if (i > 0 && i < archSegments && y1 > 0.25) { // 垂直吊索
          const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, y1, 6), cableMat); // 吊索圓柱
          hanger.position.set(sideX, y1 / 2, z1); // 位置
          bridgeGroup.add(hanger); // 加入群組
        } // 結束吊索
      } // 結束拱段迴圈

      [-halfSpan + 0.3, halfSpan - 0.3].forEach(endZ => { // 橋塔門柱
        const tower = new THREE.Mesh(new THREE.BoxGeometry(0.24, archHeight * 0.85, 0.24), redSteelMat); // 橋塔
        tower.position.set(sideX, (archHeight * 0.85) / 2, endZ); // 位置
        tower.castShadow = true; // 投射陰影
        bridgeGroup.add(tower); // 加入群組
      }); // 結束橋塔
    }); // 結束左右鋼拱

    const topCrossBeam = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.16, 0.18), redSteelMat); // 拱頂橫樑
    topCrossBeam.position.set(0, archHeight, 0); // 頂點
    topCrossBeam.castShadow = true; // 投射陰影
    bridgeGroup.add(topCrossBeam); // 加入群組

    scene.add(bridgeGroup); // 加入場景
  }); // 結束橋樑迴圈
} // 結束 createGuanduArchBridges 函式

function createTurkishEvilEye(x, y, z, scale = 1.0) { // 定義建立土耳其藍白黑同心圓「惡魔之眼」飾品的函式
  const eyeGroup = new THREE.Group(); // 群組
  eyeGroup.position.set(x, y, z); eyeGroup.scale.setScalar(scale); // 位置與縮放

  const outerBlue = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.14, 16), new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.3 })); // 外圈藍
  outerBlue.rotation.x = Math.PI / 2; outerBlue.castShadow = true; eyeGroup.add(outerBlue); // 加入

  const midSky = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.16, 16), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 })); // 中圈淺藍
  midSky.rotation.x = Math.PI / 2; eyeGroup.add(midSky); // 加入

  const innerWhite = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.18, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })); // 內圈白
  innerWhite.rotation.x = Math.PI / 2; eyeGroup.add(innerWhite); // 加入

  const pupil = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.2, 16), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 })); // 黑瞳
  pupil.rotation.x = Math.PI / 2; eyeGroup.add(pupil); // 加入

  scene.add(eyeGroup); // 加入場景
} // 結束 createTurkishEvilEye 函式

function createTurkishLanternPost(x, z, colorHex) { // 定義建立土耳其鑲嵌彩繪玻璃燈柱飾品的函式
  const group = new THREE.Group(); // 群組
  group.position.set(x, 0.6, z); // 位置

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4, metalness: 0.6 }); // 黃銅底座
  const glassMat = new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.75, roughness: 0.25 }); // 彩繪玻璃

  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 2.2, 8), brassMat); // 燈架
  stand.position.y = 1.1; stand.castShadow = true; group.add(stand); // 加入

  const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), glassMat); // 燈罩
  lantern.position.y = 2.4; lantern.castShadow = true; group.add(lantern); // 加入

  scene.add(group); // 加入場景
  colliders.push({ x, z, r: 0.35 }); // 碰撞範圍
} // 結束 createTurkishLanternPost 函式

function createPolyTree(x, z, isPurple = false) { // 定義建立多邊形樹（圓柱樹幹 + 三顆大小不同綠/紫多面體球）的函式
  const treeGroup = new THREE.Group(); // 樹木群組
  treeGroup.position.set(x, 0.6, z); // 位置

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 1.7, 7), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 })); // 圓柱樹幹
  trunk.position.y = 0.85; trunk.castShadow = true; trunk.receiveShadow = true; treeGroup.add(trunk); // 加入

  const colors = isPurple ? [0xa855f7, 0x9333ea, 0xc084fc] : [0x22c55e, 0x16a34a, 0x4ade80]; // 紫樹或綠樹色系
  const spheres = [ // 三顆大小不同的多面體球
    { r: 1.05, x: 0, y: 2.15, z: 0, c: colors[0] }, // 大球
    { r: 0.76, x: 0.58, y: 1.85, z: 0.35, c: colors[1] }, // 中球
    { r: 0.62, x: -0.55, y: 2.25, z: -0.3, c: colors[2] } // 小球
  ]; // 結束陣列

  spheres.forEach(s => { // 建立三顆多面體球
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(s.r, 0), new THREE.MeshStandardMaterial({ color: s.c, roughness: 0.75, flatShading: true })); // 多面體球
    crown.position.set(s.x, s.y, s.z); crown.rotation.set(Math.random() * 2, Math.random() * 2, 0); // 位置與角度
    crown.castShadow = true; crown.receiveShadow = true; treeGroup.add(crown); // 陰影與加入
  }); // 結束迴圈

  scene.add(treeGroup); // 加入場景
  colliders.push({ x, z, r: 0.6 }); // 碰撞範圍
} // 結束 createPolyTree 函式

function createBench(x, z, rotY) { // 定義建立長椅的函式
  const benchGroup = new THREE.Group(); // 長椅群組
  benchGroup.position.set(x, 0.6, z); benchGroup.rotation.y = rotY; // 位置與朝向

  const woodMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.7 }); // 原木色
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 }); // 鐵灰

  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.1, 0.6), woodMat); // 椅面
  seat.position.set(0, 0.42, 0); seat.castShadow = true; seat.receiveShadow = true; benchGroup.add(seat); // 加入

  const back = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.48, 0.1), woodMat); // 靠背
  back.position.set(0, 0.7, -0.25); back.rotation.x = -0.15; back.castShadow = true; benchGroup.add(back); // 加入

  [-0.65, 0.65].forEach(lx => { // 椅腳
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.42, 8), metalMat); // 圓柱椅腳
    leg.position.set(lx, 0.21, 0); leg.castShadow = true; benchGroup.add(leg); // 加入
  }); // 結束迴圈

  scene.add(benchGroup); // 加入場景
  colliders.push({ x, z, r: 0.75 }); // 碰撞範圍
} // 結束 createBench 函式

function createStreetLamp(x, z) { // 定義建立路燈的函式
  const lampGroup = new THREE.Group(); // 路燈群組
  lampGroup.position.set(x, 0.6, z); // 位置

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.6 }); // 燈桿材質
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfde047, emissiveIntensity: 0.85 }); // 發光燈泡

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.0, 8), poleMat); // 圓柱燈桿
  pole.position.y = 1.5; pole.castShadow = true; lampGroup.add(pole); // 加入

  const bulb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 0), bulbMat); // 多面體球燈泡
  bulb.position.y = 3.2; bulb.castShadow = true; lampGroup.add(bulb); // 加入

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.24, 8), poleMat); // 圓錐燈帽
  cap.position.y = 3.48; cap.castShadow = true; lampGroup.add(cap); // 加入

  scene.add(lampGroup); // 加入場景
  colliders.push({ x, z, r: 0.4 }); // 碰撞範圍
} // 結束 createStreetLamp 函式

function createIslandLandmark(isl) { // 定義為起點與五座美食島嶼建立專屬主題地標與餐車的函式
  const group = new THREE.Group(); // 地標群組
  group.position.set(isl.x, 0.6, isl.z - 2.2); // 放置在各島北側

  const stallMat = new THREE.MeshStandardMaterial({ color: isl.accent, roughness: 0.65 }); // 島嶼主題色攤位
  const counterMat = new THREE.MeshStandardMaterial({ color: 0xfffdf9, roughness: 0.6 }); // 奶油白檯面
  const stall = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.2, 1.4), stallMat); // 攤位方塊
  stall.position.set(0, 0.6, 0); stall.castShadow = true; stall.receiveShadow = true; group.add(stall); // 加入

  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 1.6), counterMat); // 檯面方塊
  counter.position.set(0, 1.25, 0); counter.castShadow = true; group.add(counter); // 加入

  if (isl.theme === 'starter') { // 起點碼頭：港口燈塔圓柱＋發光球體
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 2.6, 8), counterMat); // 燈塔圓柱
    tower.position.set(0, 2.5, 0); tower.castShadow = true; group.add(tower); // 加入
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.75 })); // 燈頂球體
    beacon.position.set(0, 4.1, 0); beacon.castShadow = true; group.add(beacon); // 加入
  } else if (isl.theme === 'boba') { // 1. 珍珠奶茶島嶼：巨型珍奶杯圓柱＋吸管＋珍珠球體
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.58, 1.8, 12), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4 })); // 奶茶杯
    cup.position.set(0, 2.2, 0); cup.castShadow = true; group.add(cup); // 加入
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.3, 8), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })); // 吸管
    straw.position.set(0.2, 3.2, 0); straw.rotation.z = -0.18; straw.castShadow = true; group.add(straw); // 加入
    for (let i = 0; i < 5; i++) { // 珍珠球體
      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.2 })); // 珍珠
      pearl.position.set((i - 2) * 0.22, 1.5, 0.55); pearl.castShadow = true; group.add(pearl); // 加入
    } // 結束迴圈
  } else if (isl.theme === 'ramen') { // 2. 拉麵島嶼：巨型拉麵碗圓柱＋麵團球體＋溏心蛋球體
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.65, 1.1, 14), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })); // 拉麵碗
    bowl.position.set(0, 1.85, 0); bowl.castShadow = true; group.add(bowl); // 加入
    const noodle = new THREE.Mesh(new THREE.IcosahedronGeometry(0.72, 1), new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.6 })); // 麵團
    noodle.position.set(0, 2.35, 0); noodle.scale.set(1.1, 0.55, 1.1); noodle.castShadow = true; group.add(noodle); // 加入
    const egg = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.3 })); // 溏心蛋
    egg.position.set(0.35, 2.55, 0.25); egg.castShadow = true; group.add(egg); // 加入
  } else if (isl.theme === 'icecream') { // 3. 冰淇淋島嶼：甜筒圓錐＋草莓/薄荷雙色球體
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.5, 10), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 })); // 甜筒
    cone.rotation.x = Math.PI; cone.position.set(0, 2.05, 0); cone.castShadow = true; group.add(cone); // 加入
    const scoop1 = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.45 })); // 草莓球
    scoop1.position.set(0, 3.05, 0); scoop1.castShadow = true; group.add(scoop1); // 加入
    const scoop2 = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 10), new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.45 })); // 薄荷球
    scoop2.position.set(0, 3.72, 0); scoop2.castShadow = true; group.add(scoop2); // 加入
  } else if (isl.theme === 'steak') { // 4. 牛排島嶼：鑄鐵鐵板方塊＋牛排方塊
    const skillet = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.22, 1.1), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.7 })); // 鐵板
    skillet.position.set(0, 1.45, 0); skillet.castShadow = true; group.add(skillet); // 加入
    const steak = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.34, 0.72), new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.5 })); // 牛排
    steak.position.set(0, 1.72, 0); steak.castShadow = true; group.add(steak); // 加入
  } else if (isl.theme === 'curry') { // 5. 咖哩島嶼：不鏽鋼咖哩鍋圓柱＋咖哩醬球體
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.85, 1.15, 14), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.6 })); // 咖哩鍋
    pot.position.set(0, 1.9, 0); pot.castShadow = true; group.add(pot); // 加入
    const currySauce = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 10), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 })); // 咖哩醬
    currySauce.position.set(0, 2.35, 0); currySauce.scale.set(1.05, 0.42, 1.05); currySauce.castShadow = true; group.add(currySauce); // 加入
  } // 結束主題地標分支

  scene.add(group); // 加入場景
  colliders.push({ x: isl.x, z: isl.z - 2.2, r: 1.5 }); // 碰撞範圍
} // 結束 createIslandLandmark 函式

function createSkyWorld() { // 定義建立【天上景觀】（土耳其卡帕多奇亞熱氣球群、白雲與飛鳥）的函式
  const balloonPalettes = [ // 熱氣球配色
    { top: 0xef4444, mid: 0xfacc15, bot: 0x2563eb },
    { top: 0xec4899, mid: 0xffffff, bot: 0x8b5cf6 },
    { top: 0xf97316, mid: 0xfef08a, bot: 0x0ea5e9 },
    { top: 0x10b981, mid: 0xfde047, bot: 0xe11d48 }
  ]; // 結束色系

  for (let i = 0; i < 6; i++) { // 6 顆熱氣球
    const pal = balloonPalettes[i % balloonPalettes.length]; // 顏色
    const bGroup = new THREE.Group(); // 群組

    const envelope = new THREE.Mesh(new THREE.SphereGeometry(1.65, 14, 12), new THREE.MeshStandardMaterial({ color: pal.top, roughness: 0.45 })); // 氣囊
    envelope.scale.set(1, 1.2, 1); envelope.position.y = 2.2; envelope.castShadow = true; bGroup.add(envelope); // 加入

    const band = new THREE.Mesh(new THREE.SphereGeometry(1.7, 14, 10), new THREE.MeshStandardMaterial({ color: pal.mid, roughness: 0.4 })); // 腰帶
    band.scale.set(1, 0.35, 1); band.position.y = 2.2; bGroup.add(band); // 加入

    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.65, 0.85), new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 })); // 吊籃
    basket.position.y = 0.2; basket.castShadow = true; bGroup.add(basket); // 加入

    const bx = (Math.random() - 0.5) * 58; const by = 11 + Math.random() * 7; const bz = (Math.random() - 0.5) * 52; // 座標
    bGroup.position.set(bx, by, bz); scene.add(bGroup); // 加入場景

    hotAirBalloons.push({ group: bGroup, baseX: bx, baseY: by, baseZ: bz, phase: i * 1.1, driftSpeed: 0.35 + Math.random() * 0.25 }); // 存入陣列
  } // 結束迴圈

  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true }); // 白雲材質
  for (let c = 0; c < 8; c++) { // 8 朵雲
    const cloudGroup = new THREE.Group(); // 雲群組
    for (let p = 0; p < 3; p++) { // 三球雲朵
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1 - p * 0.2, 0), cloudMat); // 雲球
      puff.position.set((p - 1) * 0.9, p * 0.12, 0); cloudGroup.add(puff); // 加入
    } // 結束雲球迴圈
    cloudGroup.position.set((c - 3.5) * 9, 14 + (c % 3) * 2.2, -18 + (c % 4) * 10); // 位置
    scene.add(cloudGroup); // 加入場景
    skyBirds.push({ group: cloudGroup, speed: 0.6 + (c % 3) * 0.2, isCloud: true }); // 存入陣列
  } // 結束雲朵迴圈

  const birdMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }); // 飛鳥材質
  for (let b = 0; b < 6; b++) { // 6 隻飛鳥
    const birdGroup = new THREE.Group(); // 鳥群組
    const leftWing = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.05, 0.2), birdMat); leftWing.position.set(-0.26, 0, 0); // 左翅
    const rightWing = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.05, 0.2), birdMat); rightWing.position.set(0.26, 0, 0); // 右翅
    birdGroup.add(leftWing, rightWing); // 加入
    birdGroup.position.set((b - 2.5) * 7, 12.5 + (b % 2) * 2, (b - 2.5) * 5); // 位置
    scene.add(birdGroup); // 加入場景
    skyBirds.push({ group: birdGroup, leftWing, rightWing, speed: 2.2 + b * 0.2, phase: b * 0.8, isCloud: false }); // 存入陣列
  } // 結束飛鳥迴圈
} // 結束 createSkyWorld 函式

function createLuxuryDecorations() { // 定義建立「五島豪華燈串與慶典遮陽棚」的函式
  luxuryDecorGroup = new THREE.Group(); // 群組
  luxuryDecorGroup.visible = false; // 預設隱藏

  const canopyColors = [0xef4444, 0xf59e0b, 0x10b981, 0x3b82f6, 0xa855f7]; // 彩燈色
  ISLANDS.forEach((isl, idx) => { // 為五座美食島加遮陽棚與彩燈
    if (isl.id === 0) return; // 跳過起點

    const canopy = new THREE.Mesh(new THREE.ConeGeometry(2.4, 0.85, 8), new THREE.MeshStandardMaterial({ color: isl.accent, roughness: 0.5 })); // 遮陽棚
    canopy.position.set(isl.x, 4.3, isl.z - 2.2); canopy.castShadow = true; luxuryDecorGroup.add(canopy); // 加入

    for (let i = -2; i <= 2; i++) { // 彩燈串
      const bulbColor = canopyColors[(idx + i + 5) % canopyColors.length]; // 顏色
      const partyBulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshStandardMaterial({ color: bulbColor, emissive: bulbColor, emissiveIntensity: 0.9 })); // 燈球
      partyBulb.position.set(isl.x + i * 1.9, 2.8, isl.z + 3.4); luxuryDecorGroup.add(partyBulb); // 加入
    } // 結束彩燈迴圈
  }); // 結束迴圈

  scene.add(luxuryDecorGroup); // 加入場景
} // 結束 createLuxuryDecorations 函式

function unlockLuxuryDecor() { // 定義解鎖顯示豪華燈串遮陽棚的函式
  if (luxuryDecorGroup) luxuryDecorGroup.visible = true; // 顯示
} // 結束 unlockLuxuryDecor 函式

function populateIslandThemes() { // 定義為起點與五座島嶼擺放地標、土耳其裝飾、多邊形樹與長椅的函式
  const lanternColors = [0xef4444, 0x3b82f6, 0xf59e0b, 0xa855f7, 0x10b981]; // 彩繪燈籠色

  ISLANDS.forEach((isl, idx) => { // 走訪每座島嶼
    createIslandLandmark(isl); // 建立主題地標
    createTurkishEvilEye(isl.x, 2.2, isl.z - 1.45, 0.85); // 土耳其惡魔之眼飾品
    createTurkishLanternPost(isl.x - 3.2, isl.z - 2.6, lanternColors[idx % lanternColors.length]); // 土耳其彩繪燈柱
    createStreetLamp(isl.x + 3.2, isl.z + 2.6); // 路燈
    createBench(isl.x - 3.4, isl.z + 1.5, Math.PI / 2); // 長椅
    createPolyTree(isl.x + 3.4, isl.z - 1.8, idx % 2 === 1); // 多邊形樹
  }); // 結束迴圈
} // 結束 populateIslandThemes 函式

function createPersonMesh(shirtColor, hasBike, isPlayer = false) { // 定義建立低多邊形角色與單車的函式
  const group = new THREE.Group(); // 群組

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.6 }); // 膚色
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.65 }); // 上衣
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 }); // 長褲
  const offsetY = hasBike ? 0.32 : 0; // 騎車微抬高

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.62, 0.25), shirtMat); // 上身
  body.position.y = 0.92 + offsetY; body.castShadow = true; group.add(body); // 加入

  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 0), skinMat); // 頭部
  head.position.y = 1.48 + offsetY; head.castShadow = true; group.add(head); // 加入

  if (isPlayer) { // 玩家廚師帽與光圈
    const chefHat = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.22, 0.24, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })); // 廚師帽
    chefHat.position.y = 1.78 + offsetY; chefHat.castShadow = true; group.add(chefHat); // 加入

    const ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.62, 24), new THREE.MeshBasicMaterial({ color: 0x2563eb, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })); // 光圈
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; group.add(ring); // 加入
  } // 結束玩家造型

  const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.58, 6), pantsMat); // 左腿
  leftLeg.position.set(-0.12, 0.34 + offsetY, 0); leftLeg.castShadow = true; group.add(leftLeg); // 加入

  const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.58, 6), pantsMat); // 右腿
  rightLeg.position.set(0.12, 0.34 + offsetY, 0); rightLeg.castShadow = true; group.add(rightLeg); // 加入

  let frontWheel = null; let backWheel = null; // 輪胎
  if (hasBike) { // 單車
    const bikeMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 }); // 車架
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 }); // 輪胎
    const wheelGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.08, 12); wheelGeo.rotateZ(Math.PI / 2); // 輪胎幾何
    frontWheel = new THREE.Mesh(wheelGeo, wheelMat); frontWheel.position.set(0, 0.3, 0.52); frontWheel.castShadow = true; group.add(frontWheel); // 前輪
    backWheel = new THREE.Mesh(wheelGeo, wheelMat); backWheel.position.set(0, 0.3, -0.52); backWheel.castShadow = true; group.add(backWheel); // 後輪
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 1.05), bikeMat); frame.position.set(0, 0.55, 0); frame.castShadow = true; group.add(frame); // 車架
  } // 結束單車

  return { group, leftLeg, rightLeg, frontWheel, backWheel }; // 回傳
} // 結束 createPersonMesh 函式

function createPlayerChef() { // 定義建立玩家廚師主角的函式
  playerObj = createPersonMesh(0xffffff, false, true); // 白廚師服
  playerObj.group.position.set(ISLANDS[0].x, 0.6, ISLANDS[0].z); // 起點碼頭
  scene.add(playerObj.group); // 加入場景
} // 結束 createPlayerChef 函式

function createGuestsAndPassersby() { // 定義建立各島嶼走動或騎車的路人的函式
  const routes = [ // 六條往返路線
    { start: new THREE.Vector3(-21, 0.6, 5), end: new THREE.Vector3(-17, 0.6, 7.5), speed: 1.5, color: 0xf43f5e, hasBike: false },
    { start: new THREE.Vector3(-16, 0.6, -13), end: new THREE.Vector3(-12, 0.6, -11.5), speed: 1.6, color: 0x3b82f6, hasBike: false },
    { start: new THREE.Vector3(12, 0.6, -11.5), end: new THREE.Vector3(16, 0.6, -13), speed: 1.5, color: 0xec4899, hasBike: false },
    { start: new THREE.Vector3(17, 0.6, 7.5), end: new THREE.Vector3(21, 0.6, 5), speed: 1.7, color: 0x10b981, hasBike: false },
    { start: new THREE.Vector3(-3.5, 0.6, -24), end: new THREE.Vector3(3.5, 0.6, -24), speed: 1.5, color: 0x8b5cf6, hasBike: false },
    { start: new THREE.Vector3(-14, 0.6, 11), end: new THREE.Vector3(14, 0.6, 11), speed: 3.4, color: 0xf59e0b, hasBike: true }
  ]; // 結束路線

  routes.forEach((r, idx) => { // 建立路人
    const meshData = createPersonMesh(r.color, r.hasBike, false); // 模型
    meshData.group.position.copy(r.start); scene.add(meshData.group); // 位置與加入
    entities.push({ ...meshData, start: r.start, end: r.end, speed: r.speed, hasBike: r.hasBike, progress: idx * 0.18, direction: 1, animTime: idx * 1.3 }); // 存入
  }); // 結束迴圈
} // 結束 createGuestsAndPassersby 函式

function spawn3DQueueCustomer(islandId) { // 定義在指定美食島攤位前生成「排隊點餐客人＋頭頂 3D 耐心條」的函式
  remove3DQueueCustomer(); // 清除舊客人
  const isl = ISLANDS[islandId]; // 目標島
  if (!isl || islandId === 0) return; // 起點不生成

  const colors = [0xef4444, 0x3b82f6, 0x10b981, 0xa855f7, 0xf97316]; // 衣色
  const customerMesh = createPersonMesh(colors[Math.floor(Math.random() * colors.length)], false, false); // 客人模型

  const targetX = isl.x; // 排隊點 X
  const targetZ = isl.z - 0.5; // 排隊點 Z
  customerMesh.group.position.set(isl.x + 2.2, 0.6, isl.z + 2.2); // 初始位置
  scene.add(customerMesh.group); // 加入場景

  const barBg = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.14, 0.08), new THREE.MeshBasicMaterial({ color: 0x1e293b })); // 血條外框
  barBg.position.set(0, 2.05, 0); customerMesh.group.add(barBg); // 頭頂位置

  const barFill = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.09, 0.1), new THREE.MeshBasicMaterial({ color: 0x22c55e })); // 耐心條
  barFill.position.set(0, 2.05, 0.01); customerMesh.group.add(barFill); // 頭頂位置

  queueGuest = { ...customerMesh, barBg, barFill, targetX, targetZ, stallZ: isl.z - 2.2, animTime: 0 }; // 儲存狀態
} // 結束 spawn3DQueueCustomer 函式

function update3DQueueCustomer(deltaTime, patienceRatio, cameraPos) { // 定義更新排隊客人走位與頭頂 3D 耐心條的函式
  if (!queueGuest) return; // 無客人則返回

  const dx = queueGuest.targetX - queueGuest.group.position.x; // X 差
  const dz = queueGuest.targetZ - queueGuest.group.position.z; // Z 差
  const dist = Math.hypot(dx, dz); // 距離

  if (dist > 0.15) { // 走向攤位
    const step = Math.min(dist, 3.2 * deltaTime); // 步長
    queueGuest.group.position.x += (dx / dist) * step; // X
    queueGuest.group.position.z += (dz / dist) * step; // Z
    queueGuest.group.lookAt(queueGuest.targetX, 0.6, queueGuest.targetZ); // 面向排隊點
    queueGuest.animTime += deltaTime * 12; // 走路計時
    queueGuest.leftLeg.rotation.x = Math.sin(queueGuest.animTime) * 0.55; // 左腿
    queueGuest.rightLeg.rotation.x = -Math.sin(queueGuest.animTime) * 0.55; // 右腿
  } else { // 面向櫃檯
    queueGuest.leftLeg.rotation.x = 0; queueGuest.rightLeg.rotation.x = 0; // 站立
    queueGuest.group.lookAt(queueGuest.targetX, 0.6, queueGuest.stallZ); // 面向櫃檯
  } // 結束判斷

  const clamped = Math.max(0.05, patienceRatio); // 最小比例
  queueGuest.barFill.scale.x = clamped; // 縮放血條
  if (patienceRatio > 0.5) queueGuest.barFill.material.color.setHex(0x22c55e); // 綠
  else if (patienceRatio > 0.25) queueGuest.barFill.material.color.setHex(0xfacc15); // 黃
  else queueGuest.barFill.material.color.setHex(0xef4444); // 紅

  queueGuest.barBg.lookAt(cameraPos); // 面向攝影機
  queueGuest.barFill.lookAt(cameraPos); // 面向攝影機
} // 結束 update3DQueueCustomer 函式

function remove3DQueueCustomer() { // 定義移除排隊客人的函式
  if (queueGuest) { scene.remove(queueGuest.group); queueGuest = null; } // 移除與清空
} // 結束 remove3DQueueCustomer 函式

function updateScene(deltaTime, elapsedTime, patienceRatio, cameraPos) { // 定義每幀更新路人、客人、水面、天空與水下世界的函式
  if (waterMesh) waterMesh.position.y = -0.7 + Math.sin(elapsedTime * 1.8) * 0.04; // 水面微光波浪

  underwaterFish.forEach(fish => { // 水下魚群繞圈悠游
    fish.angle += fish.speed * deltaTime * 0.55; // 角度
    const nextX = fish.centerX + Math.cos(fish.angle) * fish.radius; // 新 X
    const nextZ = fish.centerZ + Math.sin(fish.angle) * fish.radius; // 新 Z
    const prevX = fish.group.position.x; const prevZ = fish.group.position.z; // 舊座標
    fish.group.position.set(nextX, fish.depthY + Math.sin(elapsedTime * 2 + fish.angle) * 0.12, nextZ); // 位置
    fish.group.lookAt(nextX + (nextX - prevX) * 10, fish.group.position.y, nextZ + (nextZ - prevZ) * 10); // 魚頭朝向
  }); // 結束魚群迴圈

  seaPlants.forEach(plant => { // 水草搖曳
    plant.mesh.rotation.z = Math.sin(elapsedTime * 2.2 + plant.phase) * 0.18; // 左右擺動
  }); // 結束水草迴圈

  hotAirBalloons.forEach(b => { // 天上熱氣球浮動
    b.group.position.y = b.baseY + Math.sin(elapsedTime * 1.1 + b.phase) * 0.65; // 上下浮動
    b.group.position.x = b.baseX + Math.sin(elapsedTime * 0.25 + b.phase) * 4.5; // 橫向漂移
    b.group.rotation.y = Math.sin(elapsedTime * 0.3 + b.phase) * 0.25; // 微轉向
  }); // 結束熱氣球迴圈

  skyBirds.forEach(item => { // 雲朵與飛鳥
    if (item.isCloud) { // 雲朵
      item.group.position.x += item.speed * deltaTime; // 飄移
      if (item.group.position.x > 42) item.group.position.x = -42; // 循環
    } else { // 飛鳥
      item.group.position.x += item.speed * deltaTime; // 飛行
      if (item.group.position.x > 36) item.group.position.x = -36; // 循環
      const flap = Math.sin(elapsedTime * 10 + item.phase) * 0.45; // 拍翅
      item.leftWing.rotation.z = flap; item.rightWing.rotation.z = -flap; // 左右翅
    } // 結束分支
  }); // 結束天空迴圈

  entities.forEach(ent => { // 路人與單車騎士移動
    const dist = ent.start.distanceTo(ent.end); // 總長
    const step = (ent.speed * deltaTime) / dist; // 步進比例
    ent.progress += step * ent.direction; // 更新進度

    if (ent.progress >= 1) { ent.progress = 1; ent.direction = -1; } // 折返
    else if (ent.progress <= 0) { ent.progress = 0; ent.direction = 1; } // 再出發

    const pos = new THREE.Vector3().lerpVectors(ent.start, ent.end, ent.progress); // 內插座標
    ent.group.position.copy(pos); // 設定位置

    const target = ent.direction === 1 ? ent.end : ent.start; // 目標點
    ent.group.lookAt(target.x, ent.group.position.y, target.z); // 面向前進方向

    ent.animTime += deltaTime * ent.speed * 4; // 動畫計時
    if (ent.hasBike) { // 騎車動畫
      ent.frontWheel.rotation.x += deltaTime * ent.speed * 3; // 前輪
      ent.backWheel.rotation.x += deltaTime * ent.speed * 3; // 後輪
      ent.leftLeg.rotation.x = Math.sin(ent.animTime) * 0.35; // 左腳
      ent.rightLeg.rotation.x = -Math.sin(ent.animTime) * 0.35; // 右腳
    } else { // 走路動畫
      ent.leftLeg.rotation.x = Math.sin(ent.animTime) * 0.55; // 左腿
      ent.rightLeg.rotation.x = -Math.sin(ent.animTime) * 0.55; // 右腿
      ent.group.position.y = 0.6 + Math.abs(Math.cos(ent.animTime)) * 0.05; // 律動
    } // 結束動作分支
  }); // 結束路人迴圈

  update3DQueueCustomer(deltaTime, patienceRatio, cameraPos); // 更新排隊客人
} // 結束 updateScene 函式