// API配置 - 使用相对路径
const API_BASE_URL = '';
let currentToken = null;
let currentUser = null;

// 游戏常量 - 增加塔相关常量
const GRID_SIZE = 25;
const TILE_SIZE = 24;
const PLAYER_COLORS = ['#ff7e5f', '#4a90e2', '#2ecc71'];
const NEUTRAL_COLOR = '#34495e';
const MOUNTAIN_COLOR = '#7f8c8d';
const TOWER_COLOR = '#9b59b6'; // 塔的颜色
const FOG_COLOR = '#2c3e50';
const ARMY_GROWTH_INTERVAL = 2000;
const TOWER_INITIAL_ARMY = 15; // 塔的初始兵力

// 游戏状态 - 修改胜利条件
let gameState = {
    grid: [],
    players: [
        { id: 0, name: '你', color: PLAYER_COLORS[0], territory: 5, army: 25, general: {x: 0, y: 0}, alive: true, isHuman: true },
        { id: 1, name: '蓝色玩家', color: PLAYER_COLORS[1], territory: 5, army: 25, general: {x: 0, y: 0}, alive: true, isHuman: false },
        { id: 2, name: '绿色玩家', color: PLAYER_COLORS[2], territory: 5, army: 25, general: {x: 0, y: 0}, alive: true, isHuman: false }
    ],
    selectedTile: null,
    gameOver: false,
    playerVision: Array(GRID_SIZE).fill().map(() => Array(GRID_SIZE).fill(false)),
    gameTimer: null,
    autoPlay: false,
    lastAIMove: 0,
    aiMoveInterval: 300, // AI移动间隔300ms
    humanPlayerId: 0,
    aiAggressiveness: 0.8, // AI攻击性系数，0-1之间，越高越积极攻击人类
    lastPlayerMove: 0, // 添加：记录玩家上一次移动的时间
    playerMoveInterval: 300, // 添加：玩家移动间隔，与AI相同
    gameStartTime: null, // 添加：游戏开始时间
    isRecordingGame: false // 添加：是否正在记录游戏
};

// 消息显示函数
function showMessage(message, type) {
    const errorElement = document.getElementById('errorMessage');
    const successElement = document.getElementById('successMessage');
    
    hideMessages();
    
    if (type === 'error') {
        errorElement.textContent = message;
        errorElement.style.display = 'block';
    } else {
        successElement.textContent = message;
        successElement.style.display = 'block';
    }
}

function hideMessages() {
    document.getElementById('errorMessage').style.display = 'none';
    document.getElementById('successMessage').style.display = 'none';
}

// 服务器状态检查
async function checkServerStatus() {
    try {
        console.log('检查服务器状态...');
        const response = await fetch(`${API_BASE_URL}/api/health`);
        
        if (!response.ok) {
            throw new Error(`HTTP错误! 状态: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('服务器状态正常:', data);
        
        const statusElement = document.getElementById('serverStatus');
        const statusDot = statusElement.querySelector('.status-dot');
        statusDot.classList.add('connected');
        statusElement.innerHTML = '<span class="status-dot connected"></span> 服务器连接正常';
        
        return true;
    } catch (error) {
        console.error('服务器连接失败:', error);
        const statusElement = document.getElementById('serverStatus');
        statusElement.innerHTML = '<span class="status-dot"></span> 服务器连接失败';
        showMessage('无法连接到服务器，请确保Java后端正在运行', 'error');
        return false;
    }
}

// 认证函数
async function login() {
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    
    if (!username || !password) {
        showMessage('请输入用户名和密码', 'error');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (data.success) {
            currentToken = data.token;
            currentUser = data.user;
            localStorage.setItem('token', currentToken);
            localStorage.setItem('user', JSON.stringify(currentUser));
            showLoginSuccess();
        } else {
            showMessage(data.message, 'error');
        }
    } catch (error) {
        showMessage('网络错误，请检查服务器连接', 'error');
        console.error('登录错误:', error);
    }
}

async function register() {
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    
    if (!username || !password) {
        showMessage('请输入用户名和密码', 'error');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showMessage('注册成功！请登录', 'success');
            document.getElementById('password').value = '';
        } else {
            showMessage(data.message, 'error');
        }
    } catch (error) {
        showMessage('网络错误，请检查服务器连接', 'error');
        console.error('注册错误:', error);
    }
}

function showLoginSuccess() {
    document.getElementById('loginContainer').style.display = 'none';
    document.getElementById('gameContainer').style.display = 'block';
    document.getElementById('currentUser').textContent = currentUser.username;
    initGame();
}

function logout() {
    currentToken = null;
    currentUser = null;
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    
    if (gameState.gameTimer) {
        clearInterval(gameState.gameTimer);
    }
    
    document.getElementById('gameContainer').style.display = 'none';
    document.getElementById('loginContainer').style.display = 'flex';
    document.getElementById('username').value = '';
    document.getElementById('password').value = '';
    hideMessages();
}

async function checkLoginStatus() {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    
    if (token && user) {
        try {
            const response = await fetch(`${API_BASE_URL}/api/auth/verify`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ token })
            });
            
            const data = await response.json();
            
            if (data.success) {
                currentToken = token;
                currentUser = JSON.parse(user);
                showLoginSuccess();
            } else {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
            }
        } catch (error) {
            console.error('验证令牌失败:', error);
            localStorage.removeItem('token');
            localStorage.removeItem('user');
        }
    }
}

// 游戏核心函数
function initGame() {
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    
    // 清除之前的游戏计时器
    if (gameState.gameTimer) {
        clearInterval(gameState.gameTimer);
    }
    
    // 重置游戏状态
    gameState.grid = [];
    gameState.selectedTile = null;
    gameState.gameOver = false;
    gameState.autoPlay = false;
    gameState.lastAIMove = 0;
    gameState.lastPlayerMove = 0; // 重置玩家移动时间戳
    gameState.playerVision = Array(GRID_SIZE).fill().map(() => Array(GRID_SIZE).fill(false));
    gameState.gameStartTime = Date.now(); // 记录游戏开始时间
    gameState.isRecordingGame = true;
    
    // 重置玩家状态
    gameState.players.forEach(player => {
        player.territory = 5;
        player.army = 25;
        player.alive = true;
    });
    
    // 初始化网格
    for (let y = 0; y < GRID_SIZE; y++) {
        gameState.grid[y] = [];
        for (let x = 0; x < GRID_SIZE; x++) {
            gameState.grid[y][x] = {
                type: 'empty',
                owner: -1,
                army: 0
            };
        }
    }
    
    // 随机生成玩家起始位置
    generateRandomStartingPositions();
    
    // 生成山脉 - 增加到35个
    generateMountains(35);
    
    // 生成塔 - 新增功能
    generateTowers(8);
    
    // 更新视野和UI
    updatePlayerVision();
    drawGame(ctx);
    updateUI();
    
    // 设置事件监听器
    setupEventListeners();
    
    // 启动游戏循环
    gameState.gameTimer = setInterval(gameLoop, 100);
    setInterval(growArmies, ARMY_GROWTH_INTERVAL);
    
    // 记录游戏开始到排行榜系统
    if (currentUser && currentUser.username) {
        recordGameStart(currentUser.username);
    }
}

// 记录游戏开始
async function recordGameStart(playerName) {
    try {
        const response = await fetch(`${API_BASE_URL}/api/leaderboard/game-start`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ playerName })
        });
        
        const data = await response.json();
        if (data.success) {
            console.log('游戏开始时间已记录');
        }
    } catch (error) {
        console.error('记录游戏开始时间失败:', error);
    }
}

// 记录游戏结果
async function recordGameResult(result, playerName, finalTerritory, finalArmy) {
    if (!gameState.isRecordingGame) return;
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/leaderboard/game-${result.toLowerCase()}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ 
                playerName, 
                finalTerritory, 
                finalArmy 
            })
        });
        
        const data = await response.json();
        if (data.success) {
            console.log(`游戏${result}记录已保存`);
            gameState.isRecordingGame = false;
            return data;
        }
    } catch (error) {
        console.error(`记录游戏${result}失败:`, error);
    }
    return null;
}

// 随机生成玩家起始位置函数
function generateRandomStartingPositions() {
    const usedPositions = new Set();
    
    gameState.players.forEach(player => {
        let attempts = 0;
        let positionFound = false;
        
        while (!positionFound && attempts < 100) {
            attempts++;
            
            // 随机生成位置
            const x = Math.floor(Math.random() * (GRID_SIZE - 6)) + 3;
            const y = Math.floor(Math.random() * (GRID_SIZE - 6)) + 3;
            
            // 检查位置是否可用
            const positionKey = `${x},${y}`;
            let tooClose = false;
            
            // 检查是否离其他玩家太近（至少5格距离）
            for (const usedPos of usedPositions) {
                const [usedX, usedY] = usedPos.split(',').map(Number);
                const distance = Math.sqrt(Math.pow(x - usedX, 2) + Math.pow(y - usedY, 2));
                if (distance < 8) {
                    tooClose = true;
                    break;
                }
            }
            
            if (!tooClose && !usedPositions.has(positionKey)) {
                // 设置玩家将军位置
                player.general.x = x;
                player.general.y = y;
                
                // 放置将军
                gameState.grid[y][x] = {
                    type: 'general',
                    owner: player.id,
                    army: 10
                };
                
                // 生成初始领土
                generatePlayerTerritory(player.id, x, y, 4);
                
                usedPositions.add(positionKey);
                positionFound = true;
                console.log(`玩家 ${player.id} 初始位置: (${x}, ${y})`);
            }
        }
        
        if (!positionFound) {
            console.warn(`无法为玩家 ${player.id} 找到合适位置，使用备用位置`);
            // 使用备用位置
            const backupPositions = [
                {x: 3, y: 3},
                {x: GRID_SIZE - 4, y: 3},
                {x: Math.floor(GRID_SIZE/2), y: GRID_SIZE - 4}
            ];
            
            const pos = backupPositions[player.id];
            player.general.x = pos.x;
            player.general.y = pos.y;
            
            gameState.grid[pos.y][pos.x] = {
                type: 'general',
                owner: player.id,
                army: 10
            };
            
            generatePlayerTerritory(player.id, pos.x, pos.y, 4);
        }
    });
}

function setupEventListeners() {
    const canvas = document.getElementById('gameCanvas');
    const newGameBtn = document.getElementById('newGameBtn');
    const howToPlayBtn = document.getElementById('howToPlayBtn');
    
    // 移除旧的事件监听器
    canvas.removeEventListener('click', handleCanvasClick);
    newGameBtn.removeEventListener('click', initGame);
    howToPlayBtn.removeEventListener('click', showInstructions);
    document.removeEventListener('keydown', handleKeyDown);
    
    // 添加新的事件监听器
    canvas.addEventListener('click', handleCanvasClick);
    newGameBtn.addEventListener('click', initGame);
    howToPlayBtn.addEventListener('click', showInstructions);
    document.addEventListener('keydown', handleKeyDown);
    
    // 添加排行榜按钮事件监听器
    const leaderboardBtn = document.getElementById('leaderboardBtn');
    if (leaderboardBtn) {
        leaderboardBtn.removeEventListener('click', showLeaderboard);
        leaderboardBtn.addEventListener('click', showLeaderboard);
    }
}

// 生成塔函数
function generateTowers(count) {
    let towersPlaced = 0;
    const maxAttempts = count * 10;
    let attempts = 0;
    
    while (towersPlaced < count && attempts < maxAttempts) {
        attempts++;
        const x = Math.floor(Math.random() * GRID_SIZE);
        const y = Math.floor(Math.random() * GRID_SIZE);
        
        // 确保塔不会生成在玩家起始位置附近和山脉上
        const isNearPlayer = gameState.players.some(player => {
            const dx = Math.abs(x - player.general.x);
            const dy = Math.abs(y - player.general.y);
            return dx <= 3 && dy <= 3;
        });
        
        if (!isNearPlayer && gameState.grid[y][x].type === 'empty') {
            gameState.grid[y][x] = {
                type: 'tower',
                owner: -1,
                army: TOWER_INITIAL_ARMY,  // 塔有更高的初始兵力
                initialArmy: TOWER_INITIAL_ARMY // 记录初始兵力用于占领条件
            };
            towersPlaced++;
        }
    }
}

function generatePlayerTerritory(playerId, startX, startY, territorySize) {
    const directions = [
        {dx: 0, dy: -1}, {dx: 1, dy: 0}, 
        {dx: 0, dy: 1}, {dx: -1, dy: 0}
    ];
    
    let territoriesPlaced = 0;
    let queue = [{x: startX, y: startY}];
    let visited = new Set();
    visited.add(`${startX},${startY}`);
    
    while (queue.length > 0 && territoriesPlaced < territorySize) {
        const current = queue.shift();
        
        if (Math.random() > 0.3 && (current.x !== startX || current.y !== startY)) {
            gameState.grid[current.y][current.x] = {
                type: 'territory',
                owner: playerId,
                army: Math.floor(Math.random() * 3) + 1
            };
            territoriesPlaced++;
        }
        
        // 随机打乱方向以避免模式化
        const shuffledDirections = [...directions].sort(() => Math.random() - 0.5);
        
        for (const dir of shuffledDirections) {
            const newX = current.x + dir.dx;
            const newY = current.y + dir.dy;
            
            if (newX >= 0 && newX < GRID_SIZE && newY >= 0 && newY < GRID_SIZE && 
                !visited.has(`${newX},${newY}`) && 
                gameState.grid[newY][newX].type === 'empty') {
                
                visited.add(`${newX},${newY}`);
                queue.push({x: newX, y: newY});
            }
        }
    }
}

function generateMountains(count) {
    let mountainsPlaced = 0;
    const maxAttempts = count * 10;
    let attempts = 0;
    
    while (mountainsPlaced < count && attempts < maxAttempts) {
        attempts++;
        const x = Math.floor(Math.random() * GRID_SIZE);
        const y = Math.floor(Math.random() * GRID_SIZE);
        
        // 确保山脉不会生成在玩家起始位置附近
        const isNearPlayer = gameState.players.some(player => {
            const dx = Math.abs(x - player.general.x);
            const dy = Math.abs(y - player.general.y);
            return dx <= 3 && dy <= 3;
        });
        
        if (!isNearPlayer && gameState.grid[y][x].type === 'empty') {
            gameState.grid[y][x] = {
                type: 'mountain',
                owner: -1,
                army: 0
            };
            mountainsPlaced++;
        }
    }
}

function updatePlayerVision() {
    // 重置视野
    for (let y = 0; y < GRID_SIZE; y++) {
        for (let x = 0; x < GRID_SIZE; x++) {
            gameState.playerVision[y][x] = false;
        }
    }
    
    // 玩家领土和相邻格子可见
    for (let y = 0; y < GRID_SIZE; y++) {
        for (let x = 0; x < GRID_SIZE; x++) {
            const tile = gameState.grid[y][x];
            
            if (tile.owner === 0) {
                gameState.playerVision[y][x] = true;
                
                // 显示相邻格子
                const directions = [
                    {dx: -1, dy: -1}, {dx: 0, dy: -1}, {dx: 1, dy: -1},
                    {dx: -1, dy: 0},                   {dx: 1, dy: 0},
                    {dx: -1, dy: 1},  {dx: 0, dy: 1},  {dx: 1, dy: 1}
                ];
                
                for (const dir of directions) {
                    const newX = x + dir.dx;
                    const newY = y + dir.dy;
                    
                    if (newX >= 0 && newX < GRID_SIZE && newY >= 0 && newY < GRID_SIZE) {
                        gameState.playerVision[newY][newX] = true;
                    }
                }
            }
        }
    }
    
    // 山脉和塔始终可见
    for (let y = 0; y < GRID_SIZE; y++) {
        for (let x = 0; x < GRID_SIZE; x++) {
            if (gameState.grid[y][x].type === 'mountain' || gameState.grid[y][x].type === 'tower') {
                gameState.playerVision[y][x] = true;
            }
        }
    }
}

function drawGame(ctx) {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    
    // 绘制背景
    ctx.fillStyle = '#0f3460';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    
    for (let y = 0; y < GRID_SIZE; y++) {
        for (let x = 0; x < GRID_SIZE; x++) {
            const tile = gameState.grid[y][x];
            const tileX = x * TILE_SIZE;
            const tileY = y * TILE_SIZE;
            
            // 战争迷雾
            if (!gameState.playerVision[y][x]) {
                ctx.fillStyle = FOG_COLOR;
                ctx.fillRect(tileX, tileY, TILE_SIZE, TILE_SIZE);
                
                // 迷雾纹理
                ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
                ctx.fillRect(tileX, tileY, TILE_SIZE, TILE_SIZE);
                
                ctx.strokeStyle = '#1a1a2e';
                ctx.lineWidth = 1;
                ctx.strokeRect(tileX, tileY, TILE_SIZE, TILE_SIZE);
                continue;
            }
            
            // 确定格子颜色
            if (tile.type === 'mountain') {
                ctx.fillStyle = MOUNTAIN_COLOR;
            } else if (tile.type === 'tower') {
                ctx.fillStyle = TOWER_COLOR;
            } else if (tile.owner === -1) {
                ctx.fillStyle = NEUTRAL_COLOR;
            } else {
                ctx.fillStyle = PLAYER_COLORS[tile.owner];
            }
            
            ctx.fillRect(tileX, tileY, TILE_SIZE, TILE_SIZE);
            
            // 格子边框
            ctx.strokeStyle = tile.owner === 0 ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.3)';
            ctx.lineWidth = 1;
            ctx.strokeRect(tileX, tileY, TILE_SIZE, TILE_SIZE);
            
            // 绘制将军（皇冠）
            if (tile.type === 'general') {
                ctx.fillStyle = '#ffffff';
                ctx.font = '16px Arial';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('👑', tileX + TILE_SIZE/2, tileY + TILE_SIZE/2);
            }
            
            // 绘制塔（城堡）
            if (tile.type === 'tower') {
                ctx.fillStyle = '#ffffff';
                ctx.font = '16px Arial';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('🏰', tileX + TILE_SIZE/2, tileY + TILE_SIZE/2);
            }
            
            // 绘制军队数量（如果可见）
            if (tile.army > 0 && gameState.playerVision[y][x]) {
                if (tile.owner === 0 || isAdjacentToPlayer(x, y)) {
                    ctx.fillStyle = tile.owner === 0 ? '#ffffff' : '#000000';
                    ctx.font = 'bold 12px Arial';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(tile.army.toString(), tileX + TILE_SIZE/2, tileY + TILE_SIZE/2);
                }
            }
            
            // 绘制选中效果
            if (gameState.selectedTile && gameState.selectedTile.x === x && gameState.selectedTile.y === y) {
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 3;
                ctx.strokeRect(tileX + 1, tileY + 1, TILE_SIZE - 2, TILE_SIZE - 2);
                
                // 选中光晕效果
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
                ctx.lineWidth = 1;
                ctx.strokeRect(tileX - 1, tileY - 1, TILE_SIZE + 2, TILE_SIZE + 2);
            }
        }
    }
}

function isAdjacentToPlayer(x, y) {
    const directions = [
        {dx: 0, dy: -1}, {dx: 1, dy: 0}, 
        {dx: 0, dy: 1}, {dx: -1, dy: 0}
    ];
    
    for (const dir of directions) {
        const newX = x + dir.dx;
        const newY = y + dir.dy;
        
        if (newX >= 0 && newX < GRID_SIZE && newY >= 0 && newY < GRID_SIZE) {
            if (gameState.grid[newY][newX].owner === 0) {
                return true;
            }
        }
    }
    
    return false;
}

function handleCanvasClick(event) {
    if (gameState.gameOver) return;
    
    const canvas = document.getElementById('gameCanvas');
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    const x = Math.floor((event.clientX - rect.left) * scaleX / TILE_SIZE);
    const y = Math.floor((event.clientY - rect.top) * scaleY / TILE_SIZE);
    
    if (x < 0 || x >= GRID_SIZE || y < 0 || y >= GRID_SIZE) return;
    
    const tile = gameState.grid[y][x];
    
    if (gameState.selectedTile) {
        // 尝试移动军队
        const selected = gameState.grid[gameState.selectedTile.y][gameState.selectedTile.x];
        const dx = Math.abs(x - gameState.selectedTile.x);
        const dy = Math.abs(y - gameState.selectedTile.y);
        const isAdjacent = (dx === 1 && dy === 0) || (dx === 0 && dy === 1);
        
        if (isAdjacent && selected.army > 1 && tile.type !== 'mountain') {
            moveArmy(gameState.selectedTile.x, gameState.selectedTile.y, x, y);
            
            // 移动后重新检查目标格子状态
            const newTargetTile = gameState.grid[y][x];
            
            // 只有在移动到自己的领地且兵力>1时才保持选中
            if (newTargetTile.owner === 0 && newTargetTile.army > 1) {
                gameState.selectedTile = {x, y};
            } else {
                // 否则取消选中（包括攻击敌人或移动到空地）
                gameState.selectedTile = null;
            }
        } else {
            // 选择新的格子 - 只有自己的格子才能被选中
            if (tile.owner === 0 && tile.army > 1) {
                gameState.selectedTile = {x, y};
            } else {
                gameState.selectedTile = null;
            }
        }
    } else if (tile.owner === 0 && tile.army > 1) {
        // 选择格子 - 只有自己的格子才能被选中
        gameState.selectedTile = {x, y};
    }
    
    updateUI();
}

function handleKeyDown(event) {
    // 阻止方向键的默认滚动行为
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Escape'].includes(event.key)) {
        event.preventDefault();
    }
    
    if (gameState.gameOver || !gameState.selectedTile) return;
    
    const currentTime = Date.now();
    
    // 限制玩家移动速度：只有当距离上一次移动超过300ms时才允许移动
    if (currentTime - gameState.lastPlayerMove < gameState.playerMoveInterval) {
        return; // 移动太快，忽略此次按键
    }
    
    const {x, y} = gameState.selectedTile;
    let newX = x;
    let newY = y;
    
    switch(event.key) {
        case 'ArrowUp': newY = y - 1; break;
        case 'ArrowDown': newY = y + 1; break;
        case 'ArrowLeft': newX = x - 1; break;
        case 'ArrowRight': newX = x + 1; break;
        case 'Escape': 
            gameState.selectedTile = null; 
            updateUI();
            return;
        default: return;
    }
    
    if (newX < 0 || newX >= GRID_SIZE || newY < 0 || newY >= GRID_SIZE) return;
    
    const selected = gameState.grid[y][x];
    const targetTile = gameState.grid[newY][newX];
    
    if (selected.army > 1 && targetTile.type !== 'mountain') {
        moveArmy(x, y, newX, newY);
        
        // 更新玩家最后移动时间
        gameState.lastPlayerMove = currentTime;
        
        // 移动后重新检查目标格子状态
        const newTargetTile = gameState.grid[newY][newX];
        
        // 只有在移动到自己的领地且兵力>1时才保持选中
        if (newTargetTile.owner === 0 && newTargetTile.army > 1) {
            gameState.selectedTile = {x: newX, y: newY};
        } else {
            // 否则取消选中（包括攻击敌人或移动到空地）
            gameState.selectedTile = null;
        }
    } else if (targetTile.owner === 0 && targetTile.army > 1) {
        // 只是切换选中的格子（移动到自己的另一个领地）
        gameState.selectedTile = {x: newX, y: newY};
    }
    
    updateUI();
}

function moveArmy(fromX, fromY, toX, toY) {
    const fromTile = gameState.grid[fromY][fromX];
    const toTile = gameState.grid[toY][toX];
    const movingArmy = fromTile.army - 1;
    let shouldKeepSelected = false;
    
    if (toTile.owner === -1) {
        // 移动到空地或塔
        if (toTile.type === 'tower') {
            if (movingArmy >= TOWER_INITIAL_ARMY) {
                toTile.owner = fromTile.owner;
                toTile.army = movingArmy;
                fromTile.army = 1;
            } else {
                toTile.army -= movingArmy;
                fromTile.army = 1;
                updateGameStatus(`兵力不足！需要至少${TOWER_INITIAL_ARMY}兵力才能占领塔`);
                return false;
            }
        } else {
            toTile.owner = fromTile.owner;
            toTile.army = movingArmy;
            toTile.type = 'territory';
            fromTile.army = 1;
        }
        
    } else if (toTile.owner === fromTile.owner) {
        // 移动到自己的领地
        toTile.army += movingArmy;
        fromTile.army = 1;
        // 移动到自己的领地时，如果新格子兵力>1，可以保持选中
        if (toTile.army > 1) {
            shouldKeepSelected = true;
        }
        
    } else {
        // 攻击敌人
        if (movingArmy > toTile.army) {
            // 记录被击败的玩家ID
            const defeatedPlayerId = toTile.owner;
            
            // 攻击成功
            toTile.owner = fromTile.owner;
            toTile.army = movingArmy - toTile.army;
            fromTile.army = 1;
            
            // 检查是否占领了将军
            if (toTile.type === 'general') {
                const defeatedPlayer = gameState.players[defeatedPlayerId];
                defeatedPlayer.alive = false;
                
                if (defeatedPlayerId === 0) {
                    handleHumanDefeat(fromTile.owner);
                    return false;
                }
                
                conquerPlayerTerritories(defeatedPlayerId, fromTile.owner);
                checkGameWinCondition();
            }
        } else {
            // 攻击失败
            toTile.army -= movingArmy;
            fromTile.army = 1;
        }
    }
    
    updatePlayerStats();
    return shouldKeepSelected;
}

// 更新游戏状态消息的辅助函数
function updateGameStatus(message) {
    const gameStatus = document.getElementById('gameStatus');
    // 重置gameStatus的内容
    gameStatus.innerHTML = `
        <div class="status-text">${message}</div>
        <div class="selected-info" id="selectedInfo"></div>
    `;
}

// 处理人类玩家失败
function handleHumanDefeat(conquerorId) {
    gameState.gameOver = true;
    
    // 停止游戏计时器
    if (gameState.gameTimer) {
        clearInterval(gameState.gameTimer);
    }
    
    // 标记人类玩家死亡
    const humanPlayer = gameState.players[0];
    humanPlayer.alive = false;
    
    // 获取征服者信息
    const conqueror = gameState.players[conquerorId];
    
    // 显示失败消息
    updateGameStatus(`💀 你的将军被 ${conqueror.name} 占领！游戏失败！`);
    
    // 记录游戏失败到排行榜
    if (currentUser && currentUser.username) {
        const finalTerritory = gameState.players[0].territory;
        const finalArmy = gameState.players[0].army;
        recordGameResult("LOSE", currentUser.username, finalTerritory, finalArmy);
    }
    
    // 延迟显示失败窗口
    setTimeout(() => {
        showDefeatModal(conqueror);
    }, 800);
}

// 显示失败模态窗口
function showDefeatModal(conqueror) {
    // 创建模态窗口
    const modal = document.createElement('div');
    modal.id = 'defeatModal';
    modal.style.position = 'fixed';
    modal.style.top = '0';
    modal.style.left = '0';
    modal.style.width = '100%';
    modal.style.height = '100%';
    modal.style.backgroundColor = 'rgba(0, 0, 0, 0.85)';
    modal.style.display = 'flex';
    modal.style.justifyContent = 'center';
    modal.style.alignItems = 'center';
    modal.style.zIndex = '2000';
    
    // 创建内容区域
    const content = document.createElement('div');
    content.style.background = 'linear-gradient(135deg, #2c3e50 0%, #1a1a2e 100%)';
    content.style.padding = '40px';
    content.style.borderRadius = '20px';
    content.style.textAlign = 'center';
    content.style.boxShadow = '0 20px 40px rgba(0, 0, 0, 0.8)';
    content.style.border = '2px solid rgba(231, 76, 60, 0.5)';
    content.style.maxWidth = '500px';
    content.style.width = '90%';
    
    // 创建标题
    const title = document.createElement('h2');
    title.textContent = '💀 游戏失败！ 💀';
    title.style.color = '#e74c3c';
    title.style.fontSize = '2.5rem';
    title.style.marginBottom = '20px';
    title.style.background = 'linear-gradient(90deg, #e74c3c, #c0392b)';
    title.style.webkitBackgroundClip = 'text';
    title.style.backgroundClip = 'text';
    title.style.color = 'transparent';
    title.style.textShadow = '0 2px 4px rgba(0, 0, 0, 0.5)';
    
    // 创建失败信息
    const defeatInfo = document.createElement('div');
    defeatInfo.style.marginBottom = '30px';
    defeatInfo.style.color = '#e6e6e6';
    
    const conquerorText = document.createElement('p');
    conquerorText.textContent = `你的将军被 ${conqueror.name} 占领了！`;
    conquerorText.style.fontSize = '1.3rem';
    conquerorText.style.margin = '15px 0';
    conquerorText.style.fontWeight = '600';
    
    const statsText = document.createElement('p');
    const winTime = gameState.gameStartTime ? 
        Math.floor((Date.now() - gameState.gameStartTime) / 1000) : 0;
    statsText.innerHTML = `游戏时间: <span style="color:#f39c12">${winTime}</span> 秒<br>
                          最终领土: <span style="color:#f39c12">${gameState.players[0].territory}</span><br>
                          最终军队: <span style="color:#f39c12">${gameState.players[0].army}</span>`;
    statsText.style.fontSize = '1.1rem';
    statsText.style.margin = '10px 0';
    statsText.style.color = '#bdc3c7';
    
    defeatInfo.appendChild(conquerorText);
    defeatInfo.appendChild(statsText);
    
    // 创建提示信息
    const tips = document.createElement('div');
    tips.style.marginBottom = '30px';
    tips.style.padding = '15px';
    tips.style.background = 'rgba(231, 76, 60, 0.1)';
    tips.style.borderRadius = '10px';
    tips.style.borderLeft = '4px solid #e74c3c';
    
    const tipTitle = document.createElement('h3');
    tipTitle.textContent = '失败原因分析';
    tipTitle.style.color = '#f39c12';
    tipTitle.style.fontSize = '1.2rem';
    tipTitle.style.marginBottom = '10px';
    
    const tipList = document.createElement('ul');
    tipList.style.textAlign = 'left';
    tipList.style.paddingLeft = '20px';
    tipList.style.color = '#ecf0f1';
    
    const tipsArray = [
        '将军位置暴露，没有足够的保护',
        '兵力分散，没有集中防御',
        '没有及时扩张领土获得更多军队',
        '忽视了AI的协同攻击'
    ];
    
    tipsArray.forEach(tip => {
        const li = document.createElement('li');
        li.textContent = tip;
        li.style.margin = '8px 0';
        li.style.fontSize = '0.95rem';
        tipList.appendChild(li);
    });
    
    tips.appendChild(tipTitle);
    tips.appendChild(tipList);
    
    // 创建按钮容器
    const buttonContainer = document.createElement('div');
    buttonContainer.style.display = 'flex';
    buttonContainer.style.gap = '15px';
    buttonContainer.style.justifyContent = 'center';
    buttonContainer.style.flexDirection = 'column';
    buttonContainer.style.alignItems = 'center';
    
    // 创建重新开始按钮
    const restartButton = document.createElement('button');
    restartButton.textContent = '重新开始';
    restartButton.style.background = 'linear-gradient(135deg, #e74c3c, #c0392b)';
    restartButton.style.color = 'white';
    restartButton.style.border = 'none';
    restartButton.style.padding = '15px 30px';
    restartButton.style.borderRadius = '10px';
    restartButton.style.fontSize = '1.2rem';
    restartButton.style.cursor = 'pointer';
    restartButton.style.fontWeight = '600';
    restartButton.style.transition = 'all 0.3s ease';
    restartButton.style.width = '200px';
    
    restartButton.onmouseover = function() {
        this.style.transform = 'translateY(-2px)';
        this.style.boxShadow = '0 8px 20px rgba(231, 76, 60, 0.6)';
    };
    
    restartButton.onmouseout = function() {
        this.style.transform = 'translateY(0)';
        this.style.boxShadow = 'none';
    };
    
    restartButton.onclick = function() {
        document.body.removeChild(modal);
        // 重置gameStatus的HTML结构
        const gameStatus = document.getElementById('gameStatus');
        gameStatus.innerHTML = `
            <div class="status-text">选择你的领地开始游戏</div>
            <div class="selected-info" id="selectedInfo"></div>
        `;
        initGame();
    };
    
    // 创建查看排行榜按钮
    const leaderboardButton = document.createElement('button');
    leaderboardButton.textContent = '查看排行榜';
    leaderboardButton.style.background = 'rgba(52, 152, 219, 0.8)';
    leaderboardButton.style.color = '#ecf0f1';
    leaderboardButton.style.border = '2px solid #3498db';
    leaderboardButton.style.padding = '12px 24px';
    leaderboardButton.style.borderRadius = '10px';
    leaderboardButton.style.fontSize = '1.1rem';
    leaderboardButton.style.cursor = 'pointer';
    leaderboardButton.style.fontWeight = '600';
    leaderboardButton.style.transition = 'all 0.3s ease';
    leaderboardButton.style.width = '200px';
    
    leaderboardButton.onmouseover = function() {
        this.style.borderColor = '#e74c3c';
        this.style.transform = 'translateY(-2px)';
    };
    
    leaderboardButton.onmouseout = function() {
        this.style.transform = 'translateY(0)';
    };
    
    leaderboardButton.onclick = function() {
        document.body.removeChild(modal);
        showLeaderboard();
    };
    
    // 创建返回主菜单按钮
    const menuButton = document.createElement('button');
    menuButton.textContent = '返回主菜单';
    menuButton.style.background = 'rgba(52, 73, 94, 0.8)';
    menuButton.style.color = '#ecf0f1';
    menuButton.style.border = '2px solid #34495e';
    menuButton.style.padding = '12px 24px';
    menuButton.style.borderRadius = '10px';
    menuButton.style.fontSize = '1.1rem';
    menuButton.style.cursor = 'pointer';
    menuButton.style.fontWeight = '600';
    menuButton.style.transition = 'all 0.3s ease';
    menuButton.style.width = '200px';
    
    menuButton.onmouseover = function() {
        this.style.borderColor = '#e74c3c';
        this.style.transform = 'translateY(-2px)';
    };
    
    menuButton.onmouseout = function() {
        this.style.transform = 'translateY(0)';
    };
    
    menuButton.onclick = function() {
        document.body.removeChild(modal);
        logout();
    };
    
    // 组装所有元素
    buttonContainer.appendChild(restartButton);
    buttonContainer.appendChild(leaderboardButton);
    buttonContainer.appendChild(menuButton);
    
    content.appendChild(title);
    content.appendChild(defeatInfo);
    content.appendChild(tips);
    content.appendChild(buttonContainer);
    
    modal.appendChild(content);
    
    // 添加到页面
    document.body.appendChild(modal);
}

// 占领被击败玩家的所有土地
function conquerPlayerTerritories(defeatedPlayerId, conquerorId) {
    let conqueredCount = 0;
    
    for (let y = 0; y < GRID_SIZE; y++) {
        for (let x = 0; x < GRID_SIZE; x++) {
            const tile = gameState.grid[y][x];
            
            // 如果这块土地属于被击败的玩家，且不是塔
            if (tile.owner === defeatedPlayerId && tile.type !== 'tower') {
                // 改变所有者
                tile.owner = conquerorId;
                
                // 士兵数量减半（向下取整，至少为1）
                tile.army = Math.max(1, Math.floor(tile.army / 2));
                
                // 如果是将军，变成塔
                if (tile.type === 'general') {
                    tile.type = 'tower';
                    tile.army = TOWER_INITIAL_ARMY; // 设置为塔的初始兵力
                }
                
                conqueredCount++;
            }
        }
    }
    
    // 更新玩家统计
    updatePlayerStats();
    
    // 显示占领消息
    const defeatedPlayer = gameState.players[defeatedPlayerId];
    const conqueror = gameState.players[conquerorId];
    updateGameStatus(`已击败 ${defeatedPlayer.name}！占领了 ${conqueredCount} 块领土！`);
    
    console.log(`征服了玩家 ${defeatedPlayerId} 的 ${conqueredCount} 块领土`);
}

// 检查游戏胜利条件
async function checkGameWinCondition() {
    const aliveEnemies = gameState.players.filter((player, index) => index !== 0 && player.alive);
    
    if (aliveEnemies.length === 0) {
        gameState.gameOver = true;
        
        // 计算游戏时间
        const winTime = gameState.gameStartTime ? 
            Math.floor((Date.now() - gameState.gameStartTime) / 1000) : 0;
        
        const winner = gameState.players[0];
        updateGameStatus(`🎉 游戏结束！${winner.name} 获胜！用时 ${winTime} 秒`);
        
        if (gameState.gameTimer) {
            clearInterval(gameState.gameTimer);
        }
        
        // 记录游戏胜利到排行榜
        if (currentUser && currentUser.username) {
            const finalTerritory = gameState.players[0].territory;
            const finalArmy = gameState.players[0].army;
            const result = await recordGameResult("WIN", currentUser.username, finalTerritory, finalArmy);
            
            // 延迟显示胜利窗口，让玩家看到最终状态
            setTimeout(() => {
                showVictoryModal(winTime, result);
            }, 1000);
        } else {
            setTimeout(() => {
                showVictoryModal(winTime, null);
            }, 1000);
        }
    } else {
        // 只是击败了一个玩家，游戏继续
        const defeatedPlayers = gameState.players.filter((player, index) => index !== 0 && !player.alive);
        updateGameStatus(`已击败 ${defeatedPlayers.length}个敌人！继续攻击剩余敌人！`);
    }
}

// 显示胜利模态窗口
function showVictoryModal(winTime, leaderboardData) {
    // 创建模态窗口
    const modal = document.createElement('div');
    modal.id = 'victoryModal';
    modal.style.position = 'fixed';
    modal.style.top = '0';
    modal.style.left = '0';
    modal.style.width = '100%';
    modal.style.height = '100%';
    modal.style.backgroundColor = 'rgba(0, 0, 0, 0.8)';
    modal.style.display = 'flex';
    modal.style.justifyContent = 'center';
    modal.style.alignItems = 'center';
    modal.style.zIndex = '2000';
    
    // 创建内容区域
    const content = document.createElement('div');
    content.style.background = 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)';
    content.style.padding = '40px';
    content.style.borderRadius = '20px';
    content.style.textAlign = 'center';
    content.style.boxShadow = '0 20px 40px rgba(0, 0, 0, 0.6)';
    content.style.border = '2px solid rgba(255, 126, 95, 0.3)';
    content.style.maxWidth = '600px';
    content.style.width = '90%';
    
    // 创建标题
    const title = document.createElement('h2');
    title.textContent = '🎉 恭喜获胜！ 🎉';
    title.style.color = '#ff7e5f';
    title.style.fontSize = '2.5rem';
    title.style.marginBottom = '20px';
    title.style.background = 'linear-gradient(90deg, #ff7e5f, #feb47b)';
    title.style.webkitBackgroundClip = 'text';
    title.style.backgroundClip = 'text';
    title.style.color = 'transparent';
    
    // 创建统计信息
    const stats = document.createElement('div');
    stats.style.marginBottom = '20px';
    stats.style.color = '#e6e6e6';
    stats.style.padding = '15px';
    stats.style.background = 'rgba(255, 126, 95, 0.1)';
    stats.style.borderRadius = '10px';
    
    const winTimeStat = document.createElement('p');
    winTimeStat.innerHTML = `⏱️ 胜利时间: <span style="color:#f1c40f; font-weight:bold; font-size:1.2em">${winTime}</span> 秒`;
    winTimeStat.style.fontSize = '1.2rem';
    winTimeStat.style.margin = '10px 0';
    
    const territoryStat = document.createElement('p');
    territoryStat.innerHTML = `🏰 最终领土: <span style="color:#2ecc71; font-weight:bold">${gameState.players[0].territory}</span>`;
    territoryStat.style.fontSize = '1.2rem';
    territoryStat.style.margin = '10px 0';
    
    const armyStat = document.createElement('p');
    armyStat.innerHTML = `⚔️ 最终军队: <span style="color:#3498db; font-weight:bold">${gameState.players[0].army}</span>`;
    armyStat.style.fontSize = '1.2rem';
    armyStat.style.margin = '10px 0';
    
    stats.appendChild(winTimeStat);
    stats.appendChild(territoryStat);
    stats.appendChild(armyStat);
    
    // 显示排行榜更新信息（如果有）
    let leaderboardInfo = null;
    if (leaderboardData && leaderboardData.data) {
        leaderboardInfo = document.createElement('div');
        leaderboardInfo.style.marginBottom = '20px';
        leaderboardInfo.style.padding = '15px';
        leaderboardInfo.style.background = 'rgba(46, 204, 113, 0.1)';
        leaderboardInfo.style.borderRadius = '10px';
        leaderboardInfo.style.borderLeft = '4px solid #2ecc71';
        
        const leaderboardTitle = document.createElement('h3');
        leaderboardTitle.textContent = '🏆 排行榜更新';
        leaderboardTitle.style.color = '#2ecc71';
        leaderboardTitle.style.fontSize = '1.2rem';
        leaderboardTitle.style.marginBottom = '10px';
        
        const leaderboardStats = document.createElement('div');
        leaderboardStats.style.textAlign = 'left';
        leaderboardStats.style.color = '#ecf0f1';
        
        const data = leaderboardData.data;
        
        if (data.speedRecordUpdated) {
            const bestTimeItem = document.createElement('p');
            bestTimeItem.innerHTML = `✨ <strong>新速攻记录！</strong> 最快胜利: ${data.newBestTime} 秒`;
            bestTimeItem.style.margin = '5px 0';
            leaderboardStats.appendChild(bestTimeItem);
        }
        
        if (data.totalWins) {
            const totalWinsItem = document.createElement('p');
            totalWinsItem.innerHTML = `📊 总胜场: ${data.totalWins} 场`;
            totalWinsItem.style.margin = '5px 0';
            leaderboardStats.appendChild(totalWinsItem);
        }
        
        if (data.bestTime) {
            const bestTimeItem = document.createElement('p');
            bestTimeItem.innerHTML = `⚡ 个人最佳: ${data.bestTime} 秒`;
            bestTimeItem.style.margin = '5px 0';
            leaderboardStats.appendChild(bestTimeItem);
        }
        
        leaderboardInfo.appendChild(leaderboardTitle);
        leaderboardInfo.appendChild(leaderboardStats);
    }
    
    // 创建按钮容器
    const buttonContainer = document.createElement('div');
    buttonContainer.style.display = 'flex';
    buttonContainer.style.gap = '15px';
    buttonContainer.style.justifyContent = 'center';
    buttonContainer.style.flexDirection = 'column';
    buttonContainer.style.alignItems = 'center';
    
    // 创建下一局按钮
    const nextGameButton = document.createElement('button');
    nextGameButton.textContent = '开始下一局';
    nextGameButton.style.background = 'linear-gradient(135deg, #ff7e5f, #feb47b)';
    nextGameButton.style.color = 'white';
    nextGameButton.style.border = 'none';
    nextGameButton.style.padding = '15px 30px';
    nextGameButton.style.borderRadius = '10px';
    nextGameButton.style.fontSize = '1.2rem';
    nextGameButton.style.cursor = 'pointer';
    nextGameButton.style.fontWeight = '600';
    nextGameButton.style.transition = 'all 0.3s ease';
    nextGameButton.style.width = '200px';
    
    nextGameButton.onmouseover = function() {
        this.style.transform = 'translateY(-2px)';
        this.style.boxShadow = '0 8px 20px rgba(255, 126, 95, 0.4)';
    };
    
    nextGameButton.onmouseout = function() {
        this.style.transform = 'translateY(0)';
        this.style.boxShadow = 'none';
    };
    
    nextGameButton.onclick = function() {
        document.body.removeChild(modal);
        // 重置gameStatus的HTML结构
        const gameStatus = document.getElementById('gameStatus');
        gameStatus.innerHTML = `
            <div class="status-text">选择你的领地开始游戏</div>
            <div class="selected-info" id="selectedInfo"></div>
        `;
        initGame();
    };
    
    // 创建查看排行榜按钮
    const viewLeaderboardButton = document.createElement('button');
    viewLeaderboardButton.textContent = '查看排行榜';
    viewLeaderboardButton.style.background = 'linear-gradient(135deg, #3498db, #2980b9)';
    viewLeaderboardButton.style.color = 'white';
    viewLeaderboardButton.style.border = 'none';
    viewLeaderboardButton.style.padding = '12px 24px';
    viewLeaderboardButton.style.borderRadius = '10px';
    viewLeaderboardButton.style.fontSize = '1.1rem';
    viewLeaderboardButton.style.cursor = 'pointer';
    viewLeaderboardButton.style.fontWeight = '600';
    viewLeaderboardButton.style.transition = 'all 0.3s ease';
    viewLeaderboardButton.style.width = '200px';
    
    viewLeaderboardButton.onmouseover = function() {
        this.style.transform = 'translateY(-2px)';
        this.style.boxShadow = '0 8px 20px rgba(52, 152, 219, 0.4)';
    };
    
    viewLeaderboardButton.onmouseout = function() {
        this.style.transform = 'translateY(0)';
        this.style.boxShadow = 'none';
    };
    
    viewLeaderboardButton.onclick = function() {
        document.body.removeChild(modal);
        showLeaderboard();
    };
    
    // 创建返回主菜单按钮
    const menuButton = document.createElement('button');
    menuButton.textContent = '返回主菜单';
    menuButton.style.background = 'rgba(45, 64, 89, 0.8)';
    menuButton.style.color = '#e6e6e6';
    menuButton.style.border = '2px solid #2d4059';
    menuButton.style.padding = '12px 24px';
    menuButton.style.borderRadius = '10px';
    menuButton.style.fontSize = '1.1rem';
    menuButton.style.cursor = 'pointer';
    menuButton.style.fontWeight = '600';
    menuButton.style.transition = 'all 0.3s ease';
    menuButton.style.width = '200px';
    
    menuButton.onmouseover = function() {
        this.style.borderColor = '#ff7e5f';
        this.style.transform = 'translateY(-2px)';
    };
    
    menuButton.onmouseout = function() {
        this.style.transform = 'translateY(0)';
    };
    
    menuButton.onclick = function() {
        document.body.removeChild(modal);
        logout();
    };
    
    // 组装所有元素
    buttonContainer.appendChild(nextGameButton);
    buttonContainer.appendChild(viewLeaderboardButton);
    buttonContainer.appendChild(menuButton);
    
    content.appendChild(title);
    content.appendChild(stats);
    if (leaderboardInfo) {
        content.appendChild(leaderboardInfo);
    }
    content.appendChild(buttonContainer);
    
    modal.appendChild(content);
    
    // 添加到页面
    document.body.appendChild(modal);
}

// 显示排行榜
async function showLeaderboard() {
    try {
        // 获取排行榜数据
        const response = await fetch(`${API_BASE_URL}/api/leaderboard/all`);
        const data = await response.json();
        
        if (!data.success) {
            alert('获取排行榜数据失败');
            return;
        }
        
        // 创建模态窗口
        const modal = document.createElement('div');
        modal.id = 'leaderboardModal';
        modal.style.position = 'fixed';
        modal.style.top = '0';
        modal.style.left = '0';
        modal.style.width = '100%';
        modal.style.height = '100%';
        modal.style.backgroundColor = 'rgba(0, 0, 0, 0.9)';
        modal.style.display = 'flex';
        modal.style.justifyContent = 'center';
        modal.style.alignItems = 'center';
        modal.style.zIndex = '2000';
        modal.style.overflowY = 'auto';
        modal.style.padding = '20px';
        
        // 创建内容区域
        const content = document.createElement('div');
        content.style.background = 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)';
        content.style.padding = '30px';
        content.style.borderRadius = '20px';
        content.style.boxShadow = '0 20px 40px rgba(0, 0, 0, 0.8)';
        content.style.border = '2px solid rgba(255, 126, 95, 0.3)';
        content.style.maxWidth = '800px';
        content.style.width = '90%';
        content.style.maxHeight = '90vh';
        content.style.overflowY = 'auto';
        
        // 创建标题
        const title = document.createElement('h2');
        title.textContent = '🏆 游戏排行榜';
        title.style.color = '#ff7e5f';
        title.style.fontSize = '2.2rem';
        title.style.marginBottom = '25px';
        title.style.textAlign = 'center';
        title.style.background = 'linear-gradient(90deg, #ff7e5f, #feb47b)';
        title.style.webkitBackgroundClip = 'text';
        title.style.backgroundClip = 'text';
        title.style.color = 'transparent';
        
        // 创建两个榜单容器
        const leaderboardContainer = document.createElement('div');
        leaderboardContainer.style.display = 'flex';
        leaderboardContainer.style.flexDirection = 'column';
        leaderboardContainer.style.gap = '30px';
        
        // 速攻榜
        const speedBoard = createLeaderboardTable(
            '速攻榜 🚀', 
            '最快胜利时间（秒）', 
            data.speedLeaderboard || [],
            (item, index) => {
                return [
                    index + 1,
                    item.playerName,
                    formatTime(item.winTimeSeconds),
                    new Date(item.updatedAt).toLocaleDateString()
                ];
            },
            ['排名', '玩家', '最快时间', '更新时间']
        );
        
        // 总胜场榜
        const winsBoard = createLeaderboardTable(
            '总胜场榜 📊', 
            '战胜AI的总次数', 
            data.totalWinsLeaderboard || [],
            (item, index) => {
                return [
                    index + 1,
                    item.playerName,
                    item.totalWins,
                    item.lastWinTime ? new Date(item.lastWinTime).toLocaleDateString() : '暂无'
                ];
            },
            ['排名', '玩家', '胜场数', '最后胜利']
        );
        
        // 添加当前玩家信息（如果有）
        let playerStatsSection = null;
        if (currentUser && currentUser.username) {
            try {
                const playerResponse = await fetch(`${API_BASE_URL}/api/leaderboard/player-stats/${currentUser.username}`);
                const playerData = await playerResponse.json();
                
                if (playerData.success) {
                    playerStatsSection = createPlayerStatsSection(currentUser.username, playerData.data);
                }
            } catch (error) {
                console.error('获取玩家数据失败:', error);
            }
        }
        
        // 创建关闭按钮
        const closeButton = document.createElement('button');
        closeButton.textContent = '关闭';
        closeButton.style.background = 'linear-gradient(135deg, #e74c3c, #c0392b)';
        closeButton.style.color = 'white';
        closeButton.style.border = 'none';
        closeButton.style.padding = '12px 30px';
        closeButton.style.borderRadius = '10px';
        closeButton.style.fontSize = '1.1rem';
        closeButton.style.cursor = 'pointer';
        closeButton.style.fontWeight = '600';
        closeButton.style.transition = 'all 0.3s ease';
        closeButton.style.marginTop = '25px';
        closeButton.style.alignSelf = 'center';
        
        closeButton.onmouseover = function() {
            this.style.transform = 'translateY(-2px)';
            this.style.boxShadow = '0 8px 20px rgba(231, 76, 60, 0.6)';
        };
        
        closeButton.onmouseout = function() {
            this.style.transform = 'translateY(0)';
            this.style.boxShadow = 'none';
        };
        
        closeButton.onclick = function() {
            document.body.removeChild(modal);
        };
        
        // 组装所有元素
        content.appendChild(title);
        leaderboardContainer.appendChild(speedBoard);
        leaderboardContainer.appendChild(winsBoard);
        
        if (playerStatsSection) {
            leaderboardContainer.appendChild(playerStatsSection);
        }
        
        content.appendChild(leaderboardContainer);
        content.appendChild(closeButton);
        
        modal.appendChild(content);
        
        // 添加到页面
        document.body.appendChild(modal);
        
    } catch (error) {
        console.error('显示排行榜失败:', error);
        alert('加载排行榜失败，请检查网络连接');
    }
}

// 创建排行榜表格
function createLeaderboardTable(title, subtitle, data, rowFormatter, headers) {
    const board = document.createElement('div');
    board.style.background = 'rgba(30, 30, 46, 0.8)';
    board.style.borderRadius = '15px';
    board.style.padding = '20px';
    board.style.border = '1px solid rgba(255, 255, 255, 0.1)';
    
    // 标题
    const boardTitle = document.createElement('h3');
    boardTitle.textContent = title;
    boardTitle.style.color = '#feb47b';
    boardTitle.style.fontSize = '1.5rem';
    boardTitle.style.marginBottom = '5px';
    boardTitle.style.textAlign = 'center';
    
    // 副标题
    const boardSubtitle = document.createElement('p');
    boardSubtitle.textContent = subtitle;
    boardSubtitle.style.color = '#aaa';
    boardSubtitle.style.fontSize = '0.9rem';
    boardSubtitle.style.marginBottom = '15px';
    boardSubtitle.style.textAlign = 'center';
    
    // 创建表格
    const table = document.createElement('table');
    table.style.width = '100%';
    table.style.borderCollapse = 'collapse';
    table.style.marginTop = '10px';
    
    // 表头
    const thead = document.createElement('thead');
    const headerRow = document.createElement('tr');
    headerRow.style.background = 'rgba(255, 126, 95, 0.2)';
    
    headers.forEach((header, index) => {
        const th = document.createElement('th');
        th.textContent = header;
        th.style.padding = '12px 8px';
        th.style.textAlign = 'left';
        th.style.color = '#ffb347';
        th.style.borderBottom = '2px solid rgba(255, 126, 95, 0.5)';
        if (index === 0) th.style.borderRadius = '8px 0 0 0';
        if (index === headers.length - 1) th.style.borderRadius = '0 8px 0 0';
        headerRow.appendChild(th);
    });
    
    thead.appendChild(headerRow);
    table.appendChild(thead);
    
    // 表格主体
    const tbody = document.createElement('tbody');
    
    if (data.length === 0) {
        const emptyRow = document.createElement('tr');
        const emptyCell = document.createElement('td');
        emptyCell.colSpan = headers.length;
        emptyCell.textContent = '暂无数据';
        emptyCell.style.padding = '20px';
        emptyCell.style.textAlign = 'center';
        emptyCell.style.color = '#aaa';
        emptyRow.appendChild(emptyCell);
        tbody.appendChild(emptyRow);
    } else {
        data.forEach((item, index) => {
            const row = document.createElement('tr');
            row.style.borderBottom = '1px solid rgba(255, 255, 255, 0.05)';
            row.style.transition = 'background 0.3s';
            
            // 高亮当前玩家
            if (currentUser && currentUser.username === item.playerName) {
                row.style.background = 'rgba(52, 152, 219, 0.15)';
                row.style.borderLeft = '3px solid #3498db';
            }
            
            row.onmouseover = function() {
                this.style.background = 'rgba(255, 255, 255, 0.1)';
            };
            
            row.onmouseout = function() {
                if (currentUser && currentUser.username === item.playerName) {
                    this.style.background = 'rgba(52, 152, 219, 0.15)';
                } else {
                    this.style.background = '';
                }
            };
            
            const rowData = rowFormatter(item, index);
            
            rowData.forEach((cellData, cellIndex) => {
                const cell = document.createElement('td');
                cell.textContent = cellData;
                cell.style.padding = '12px 8px';
                cell.style.color = cellIndex === 0 ? '#ffb347' : '#e6e6e6';
                
                // 第一名特殊样式
                if (index === 0 && cellIndex === 0) {
                    cell.innerHTML = '🥇 ' + cellData;
                } else if (index === 1 && cellIndex === 0) {
                    cell.innerHTML = '🥈 ' + cellData;
                } else if (index === 2 && cellIndex === 0) {
                    cell.innerHTML = '🥉 ' + cellData;
                }
                
                // 如果是时间，添加特殊样式
                if (cellIndex === 2 && title.includes('速攻')) {
                    cell.style.color = '#2ecc71';
                    cell.style.fontWeight = 'bold';
                }
                
                // 如果是胜场数，添加特殊样式
                if (cellIndex === 2 && title.includes('胜场')) {
                    cell.style.color = '#3498db';
                    cell.style.fontWeight = 'bold';
                }
                
                row.appendChild(cell);
            });
            
            tbody.appendChild(row);
        });
    }
    
    table.appendChild(tbody);
    
    board.appendChild(boardTitle);
    board.appendChild(boardSubtitle);
    board.appendChild(table);
    
    return board;
}

// 创建玩家个人数据区域
function createPlayerStatsSection(playerName, playerData) {
    const section = document.createElement('div');
    section.style.background = 'rgba(30, 30, 46, 0.8)';
    section.style.borderRadius = '15px';
    section.style.padding = '20px';
    section.style.border = '1px solid rgba(52, 152, 219, 0.3)';
    section.style.marginTop = '10px';
    
    // 标题
    const title = document.createElement('h3');
    title.innerHTML = `👤 ${playerName} 的个人数据`;
    title.style.color = '#3498db';
    title.style.fontSize = '1.4rem';
    title.style.marginBottom = '15px';
    title.style.textAlign = 'center';
    
    // 数据网格
    const statsGrid = document.createElement('div');
    statsGrid.style.display = 'grid';
    statsGrid.style.gridTemplateColumns = 'repeat(auto-fit, minmax(200px, 1fr))';
    statsGrid.style.gap = '15px';
    statsGrid.style.marginTop = '10px';
    
    // 最佳时间
    const bestTimeCard = createStatCard(
        '⚡ 最快胜利',
        playerData.bestTime ? `${formatTime(playerData.bestTime)} 秒` : '暂无记录',
        playerData.bestTimeUpdated ? `更新: ${new Date(playerData.bestTimeUpdated).toLocaleDateString()}` : '',
        '#2ecc71'
    );
    
    // 总胜场
    const totalWinsCard = createStatCard(
        '🏆 总胜场',
        playerData.totalWins ? `${playerData.totalWins} 场` : '0 场',
        playerData.lastWinTime ? `最后胜利: ${new Date(playerData.lastWinTime).toLocaleDateString()}` : '暂无胜利',
        '#3498db'
    );
    
    // 总游戏数
    const totalGamesCard = createStatCard(
        '📈 总游戏',
        playerData.totalGames ? `${playerData.totalGames} 场` : '0 场',
        '',
        '#9b59b6'
    );
    
    // 胜率
    const winRateCard = createStatCard(
        '📊 胜率',
        playerData.totalGames && playerData.totalWins ? 
            `${Math.round((playerData.totalWins / playerData.totalGames) * 100)}%` : '0%',
        '',
        '#f39c12'
    );
    
    statsGrid.appendChild(bestTimeCard);
    statsGrid.appendChild(totalWinsCard);
    statsGrid.appendChild(totalGamesCard);
    statsGrid.appendChild(winRateCard);
    
    section.appendChild(title);
    section.appendChild(statsGrid);
    
    return section;
}

// 创建统计卡片
function createStatCard(title, value, subtitle, color) {
    const card = document.createElement('div');
    card.style.background = 'rgba(20, 20, 35, 0.7)';
    card.style.borderRadius = '10px';
    card.style.padding = '15px';
    card.style.textAlign = 'center';
    card.style.borderLeft = `4px solid ${color}`;
    card.style.transition = 'transform 0.3s';
    
    card.onmouseover = function() {
        this.style.transform = 'translateY(-3px)';
    };
    
    card.onmouseout = function() {
        this.style.transform = 'translateY(0)';
    };
    
    const titleEl = document.createElement('div');
    titleEl.textContent = title;
    titleEl.style.color = '#aaa';
    titleEl.style.fontSize = '0.9rem';
    titleEl.style.marginBottom = '8px';
    
    const valueEl = document.createElement('div');
    valueEl.textContent = value;
    valueEl.style.color = color;
    valueEl.style.fontSize = '1.5rem';
    valueEl.style.fontWeight = 'bold';
    valueEl.style.marginBottom = '5px';
    
    card.appendChild(titleEl);
    card.appendChild(valueEl);
    
    if (subtitle) {
        const subtitleEl = document.createElement('div');
        subtitleEl.textContent = subtitle;
        subtitleEl.style.color = '#777';
        subtitleEl.style.fontSize = '0.8rem';
        card.appendChild(subtitleEl);
    }
    
    return card;
}

// 格式化时间显示
function formatTime(seconds) {
    if (seconds < 60) {
        return `${seconds}秒`;
    } else if (seconds < 3600) {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        return `${minutes}分${remainingSeconds}秒`;
    } else {
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        return `${hours}时${minutes}分`;
    }
}

function growArmies() {
    if (gameState.gameOver) return;
    
    for (let y = 0; y < GRID_SIZE; y++) {
        for (let x = 0; x < GRID_SIZE; x++) {
            const tile = gameState.grid[y][x];
            if (tile.owner !== -1 && tile.type !== 'mountain') {
                // 塔每回合增长2兵力，其他增长1兵力
                const growth = tile.type === 'tower' ? 2 : 1;
                tile.army += growth;
            }
        }
    }
    
    updatePlayerStats();
}

function gameLoop() {
    if (gameState.gameOver) return;
    
    const currentTime = Date.now();
    
    // AI移动 - 无论是否自动演示模式，AI都会移动
    if (!gameState.gameOver && currentTime - gameState.lastAIMove > gameState.aiMoveInterval) {
        executeAITurn();
        gameState.lastAIMove = currentTime;
    }
    
    updatePlayerVision();
    const ctx = document.getElementById('gameCanvas').getContext('2d');
    drawGame(ctx);
    updateUI();
}

// 增强的AI移动函数
function executeAITurn() {
    for (let i = 1; i < gameState.players.length; i++) {
        const aiPlayer = gameState.players[i];
        if (!aiPlayer.alive) continue; // 跳过已死亡的AI玩家
        
        // AI攻击性：根据游戏状态调整AI行为
        const currentAggressiveness = gameState.aiAggressiveness;
        
        // 收集所有可移动的领土
        const movableTerritories = [];
        for (let y = 0; y < GRID_SIZE; y++) {
            for (let x = 0; x < GRID_SIZE; x++) {
                const tile = gameState.grid[y][x];
                if (tile.owner === aiPlayer.id && tile.army > 1) {
                    movableTerritories.push({x, y, army: tile.army});
                }
            }
        }
        
        if (movableTerritories.length === 0) continue;
        
        // 按军队数量排序，优先使用兵力多的领土
        movableTerritories.sort((a, b) => b.army - a.army);
        
        // 根据攻击性决定AI行为
        if (Math.random() < currentAggressiveness) {
            // 攻击性模式：优先攻击人类玩家
            const attackResult = tryAggressiveAttack(aiPlayer, movableTerritories);
            if (!attackResult) {
                // 如果无法直接攻击，则尝试其他策略
                executeDefensiveOrExpansionMove(aiPlayer, movableTerritories);
            }
        } else {
            // 正常模式：混合策略
            executeMixedStrategy(aiPlayer, movableTerritories);
        }
    }
}

// 尝试攻击性攻击人类玩家
function tryAggressiveAttack(aiPlayer, movableTerritories) {
    // 寻找人类玩家的领土和将军
    const humanTiles = [];
    const humanGeneral = gameState.players[0].general;
    
    for (let y = 0; y < GRID_SIZE; y++) {
        for (let x = 0; x < GRID_SIZE; x++) {
            const tile = gameState.grid[y][x];
            if (tile.owner === gameState.humanPlayerId && tile.army > 0) {
                humanTiles.push({x, y, army: tile.army, distanceToGeneral: Math.abs(x - humanGeneral.x) + Math.abs(y - humanGeneral.y)});
            }
        }
    }
    
    if (humanTiles.length === 0) return false;
    
    // 按距离人类将军的远近排序，优先攻击靠近将军的领土
    humanTiles.sort((a, b) => a.distanceToGeneral - b.distanceToGeneral);
    
    // 尝试攻击人类领土
    for (const humanTile of humanTiles) {
        // 寻找可以攻击这个人类领土的AI领土
        for (const territory of movableTerritories) {
            const dx = Math.abs(territory.x - humanTile.x);
            const dy = Math.abs(territory.y - humanTile.y);
            const isAdjacent = (dx === 1 && dy === 0) || (dx === 0 && dy === 1);
            
            if (isAdjacent && territory.army - 1 > humanTile.army) {
                // 有足够兵力攻击
                moveArmy(territory.x, territory.y, humanTile.x, humanTile.y);
                console.log(`AI玩家 ${aiPlayer.id} 攻击人类领土 (${humanTile.x}, ${humanTile.y})`);
                return true;
            }
        }
    }
    
    return false;
}

// 执行防守或扩张移动
function executeDefensiveOrExpansionMove(aiPlayer, movableTerritories) {
    // 首先尝试扩张到空地
    for (const territory of movableTerritories) {
        const bestMove = findBestMove(territory.x, territory.y, aiPlayer.id);
        
        if (bestMove && bestMove.score > 15) {
            moveArmy(territory.x, territory.y, bestMove.x, bestMove.y);
            return;
        }
    }
    
    // 如果没有好的扩张机会，则尝试合并兵力
    if (movableTerritories.length > 1) {
        // 寻找可以合并的相邻领土
        for (const territory of movableTerritories) {
            const directions = [
                {dx: 0, dy: -1}, {dx: 1, dy: 0}, 
                {dx: 0, dy: 1}, {dx: -1, dy: 0}
            ];
            
            for (const dir of directions) {
                const toX = territory.x + dir.dx;
                const toY = territory.y + dir.dy;
                
                if (toX < 0 || toX >= GRID_SIZE || toY < 0 || toY >= GRID_SIZE) continue;
                
                const targetTile = gameState.grid[toY][toX];
                if (targetTile.owner === aiPlayer.id && targetTile.type !== 'mountain') {
                    // 合并兵力
                    moveArmy(territory.x, territory.y, toX, toY);
                    return;
                }
            }
        }
    }
}

// 执行混合策略
function executeMixedStrategy(aiPlayer, movableTerritories) {
    // 寻找最佳移动
    for (const territory of movableTerritories) {
        const bestMove = findBestMove(territory.x, territory.y, aiPlayer.id);
        
        if (bestMove) {
            moveArmy(territory.x, territory.y, bestMove.x, bestMove.y);
            break;
        }
    }
}

// 增强的findBestMove函数
function findBestMove(x, y, playerId) {
    const directions = [
        {dx: 0, dy: -1}, {dx: 1, dy: 0}, 
        {dx: 0, dy: 1}, {dx: -1, dy: 0}
    ];
    
    const fromTile = gameState.grid[y][x];
    const movingArmy = fromTile.army - 1;
    let bestMove = null;
    let bestScore = -Infinity;
    
    for (const dir of directions) {
        const toX = x + dir.dx;
        const toY = y + dir.dy;
        
        // 检查边界和山脉
        if (toX < 0 || toX >= GRID_SIZE || toY < 0 || toY >= GRID_SIZE) continue;
        if (gameState.grid[toY][toX].type === 'mountain') continue;
        
        const toTile = gameState.grid[toY][toX];
        let score = 0;
        
        // 攻击人类玩家将军 - 最高优先级
        if (toTile.type === 'general' && toTile.owner === gameState.humanPlayerId) {
            if (movingArmy > toTile.army) {
                score = 1500 + (movingArmy - toTile.army) * 10; // 能获胜的攻击，额外奖励
            } else {
                score = 300; // 即使不能获胜也要尝试
            }
        }
        // 攻击人类玩家领土 - 高优先级
        else if (toTile.owner === gameState.humanPlayerId) {
            if (movingArmy > toTile.army) {
                // 能获胜的攻击
                score = 80 + (movingArmy - toTile.army) * 8;
            } else if (movingArmy === toTile.army) {
                // 平局攻击
                score = 40;
            } else {
                // 劣势攻击 - 但仍然尝试
                score = Math.max(20, movingArmy - toTile.army + 20);
            }
        }
        // 攻击敌方将军 - 高优先级
        else if (toTile.type === 'general' && toTile.owner !== playerId && toTile.owner !== -1) {
            if (movingArmy > toTile.army) {
                score = 1000; // 能获胜的攻击
            } else {
                score = 100; // 即使不能获胜也要尝试
            }
        }
        // 占领塔 - 高优先级，但需要满足兵力条件
        else if (toTile.type === 'tower' && toTile.owner !== playerId) {
            if (movingArmy >= TOWER_INITIAL_ARMY && movingArmy > toTile.army) {
                score = 80 + (movingArmy - toTile.army) * 3;
            } else {
                score = 10; // 低优先级，因为可能无法占领
            }
        }
        // 攻击其他AI敌人 - 中等优先级
        else if (toTile.owner !== -1 && toTile.owner !== playerId && toTile.owner !== gameState.humanPlayerId) {
            if (movingArmy > toTile.army) {
                // 能获胜的攻击
                score = 50 + (movingArmy - toTile.army) * 5;
            } else if (movingArmy === toTile.army) {
                // 平局攻击
                score = 20;
            } else {
                // 劣势攻击 - 低优先级
                score = Math.max(5, movingArmy - toTile.army + 10);
            }
        }
        // 扩张到空地 - 中等优先级
        else if (toTile.owner === -1) {
            score = 25;
        }
        // 合并到自己的领土 - 低优先级，但有时有用
        else if (toTile.owner === playerId) {
            score = 5;
        }
        
        // 添加攻击性系数影响
        if (toTile.owner === gameState.humanPlayerId) {
            score *= (1 + gameState.aiAggressiveness);
        }
        
        // 添加随机因素使AI行为更不可预测
        score += Math.random() * 15;
        
        if (score > bestScore) {
            bestScore = score;
            bestMove = {x: toX, y: toY, score};
        }
    }
    
    // 根据攻击性调整阈值
    const threshold = playerId === gameState.humanPlayerId ? 10 : 15;
    return bestScore > threshold ? bestMove : null;
}

function updatePlayerStats() {
    // 重置统计数据
    gameState.players.forEach(player => {
        player.territory = 0;
        player.army = 0;
    });
    
    // 计算统计数据
    for (let y = 0; y < GRID_SIZE; y++) {
        for (let x = 0; x < GRID_SIZE; x++) {
            const tile = gameState.grid[y][x];
            if (tile.owner !== -1 && tile.type !== 'mountain') {
                gameState.players[tile.owner].territory++;
                gameState.players[tile.owner].army += tile.army;
            }
        }
    }
}

function updateUI() {
    // 安全地更新玩家统计
    const playerTerritoryElement = document.getElementById('playerTerritory');
    const playerArmyElement = document.getElementById('playerArmy');
    
    if (playerTerritoryElement && playerArmyElement) {
        playerTerritoryElement.textContent = gameState.players[0].territory;
        playerArmyElement.textContent = gameState.players[0].army;
    }
    
    // 更新敌人统计（如果可见）
    for (let i = 1; i < gameState.players.length; i++) {
        const player = gameState.players[i];
        const canSee = canSeePlayerInfo(i);
        
        const territoryElement = document.getElementById(i === 1 ? 'blueTerritory' : 'greenTerritory');
        const armyElement = document.getElementById(i === 1 ? 'blueArmy' : 'greenArmy');
        
        if (territoryElement && armyElement) {
            if (canSee) {
                if (player.alive) {
                    territoryElement.textContent = player.territory;
                    armyElement.textContent = player.army;
                } else {
                    territoryElement.textContent = '已击败';
                    armyElement.textContent = '已击败';
                }
            } else {
                territoryElement.textContent = '?';
                armyElement.textContent = '?';
            }
        }
    }
    
    // 更新选中信息
    const selectedInfo = document.getElementById('selectedInfo');
    if (selectedInfo) {
        if (gameState.selectedTile) {
            const tile = gameState.grid[gameState.selectedTile.y][gameState.selectedTile.x];
            let tileType = '';
            if (tile.type === 'general') tileType = '将军';
            else if (tile.type === 'tower') tileType = '塔';
            else if (tile.type === 'territory') tileType = '领土';
            
            selectedInfo.textContent = `选中: 位置(${gameState.selectedTile.x},${gameState.selectedTile.y}) ${tileType} 兵力: ${tile.army}`;
        } else {
            selectedInfo.textContent = '';
        }
    }
    
    // 更新游戏状态（只在游戏未结束时）
    if (!gameState.gameOver) {
        const gameStatus = document.getElementById('gameStatus');
        if (gameStatus) {
            let statusText = gameStatus.querySelector('.status-text');
            if (!statusText) {
                // 如果不存在，重新创建
                statusText = document.createElement('div');
                statusText.className = 'status-text';
                gameStatus.prepend(statusText);
            }
            
            if (gameState.selectedTile) {
                statusText.textContent = '已选中军队 - 点击相邻格子移动';
            } else {
                // 显示剩余敌人数量
                const aliveEnemies = gameState.players.filter((player, index) => index !== 0 && player.alive).length;
                
                // 显示游戏时间
                let timeInfo = '';
                if (gameState.gameStartTime) {
                    const elapsedSeconds = Math.floor((Date.now() - gameState.gameStartTime) / 1000);
                    const minutes = Math.floor(elapsedSeconds / 60);
                    const seconds = elapsedSeconds % 60;
                    timeInfo = ` ⏱️ ${minutes}:${seconds.toString().padStart(2, '0')}`;
                }
                
                statusText.textContent = `选择你的领地开始移动 - 剩余敌人: ${aliveEnemies}${timeInfo}`;
                
                // 显示AI攻击性提示
                if (gameState.aiAggressiveness > 0.7) {
                    statusText.textContent += ' (AI攻击性高)';
                }
            }
        }
    }
}

function canSeePlayerInfo(playerId) {
    for (let y = 0; y < GRID_SIZE; y++) {
        for (let x = 0; x < GRID_SIZE; x++) {
            if (gameState.grid[y][x].owner === playerId && isAdjacentToPlayer(x, y)) {
                return true;
            }
        }
    }
    return false;
}

function showInstructions() {
    const instructions = `Generals.io 游戏规则：

🎯 目标：
  占领所有敌方将军（👑）来获得胜利！

⚔️ 移动规则：
  • 点击你的领地选择军队（兵力必须 > 1）
  • 点击相邻的格子进行移动
  • 使用方向键移动选中的军队
  • 移动速度限制：玩家和AI移动速度相同（每300ms一次）

🏰 移动类型：
  • 移动到自己的领地：源格子保留1兵力，目标格子获得总兵力-1
  • 移动到空地：占领该格子，源格子保留1兵力
  • 移动到敌人领地：进行战斗，兵力多者获胜

🏯 塔的特殊规则：
  • 塔（🏰）有更高的初始兵力（15）
  • 需要至少15兵力才能占领塔
  • 占领塔后，每回合增长2兵力（普通领地增长1）
  • 塔提供战略优势，优先占领！

📈 军队增长：
  • 普通领地每2秒军队数量+1
  • 塔每2秒军队数量+2

🕵️ 战争迷雾：
  • 只有你的领土和相邻格子可见
  • 只有相邻的敌人领地才显示军队数量

⛰️ 地形：
  • 山脉无法通过
  • 增加了更多山脉作为障碍

🏆 排行榜功能：
  • 速攻榜：记录每个玩家的最快胜利时间
  • 总胜场榜：记录玩家战胜AI的总次数
  • 游戏胜利或失败后自动记录
  • 点击"排行榜"按钮查看全球排名

🤖 AI行为：
  • AI会主动攻击人类玩家
  • AI会根据局势调整攻击性
  • 蓝色和绿色AI会协同攻击人类
  • AI移动速度：每300ms移动一次

💀 失败条件：
  • 你的将军被AI占领时，游戏立即失败
  • 失败后会显示分析报告和重新开始选项

💡 提示：
  • 优先保护你的将军
  • 占领塔以获得兵力优势
  • 需要击败所有敌人才能获胜
  • 集中兵力攻击敌人弱点
  • AI攻击性很高，注意防守
  • 移动速度已被平衡，与AI公平竞争`;
    
    alert(instructions);
}

// 页面加载初始化
window.onload = function() {
    console.log('页面加载完成，开始检查服务器状态...');
    checkServerStatus();
    checkLoginStatus();
    
    // 添加回车键支持
    document.getElementById('password').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            login();
        }
    });
    
    // 每30秒检查一次服务器状态
    setInterval(checkServerStatus, 30000);
};