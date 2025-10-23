// Fantasy Garden - Büyülü Bahçe Oyunu
// Phaser 3 ile oluşturulmuş

const config = {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: 1000,
    height: 700,
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        expandParent: true
    },
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 },
            debug: false
        }
    },
    scene: {
        preload: preload,
        create: create,
        update: update
    }
};

const game = new Phaser.Game(config);

// Oyun durumu
let gameState = {
    magicDrops: 0,
    plants: [],
    tasksCompleted: 0,
    selectedSeed: null,
    dayNumber: 1,
    isWatering: false,
    plantedCount: 0,
    harvestedCount: 0
};

// Bitki türleri
const plantTypes = {
    rose: {
        name: 'Parlak Gül',
        growTime: 5000,
        reward: 10,
        color: '#ff69b4',
        emoji: '🌹',
        sparkleColor: 0xff69b4
    },
    sunflower: {
        name: 'Işıl Işıl Ayçiçeği',
        growTime: 7000,
        reward: 15,
        color: '#ffd700',
        emoji: '🌻',
        sparkleColor: 0xffd700
    },
    bluebell: {
        name: 'Mavi Çan Çiçeği',
        growTime: 6000,
        reward: 12,
        color: '#6495ed',
        emoji: '🔵',
        sparkleColor: 0x6495ed
    },
    rainbow: {
        name: 'Gökkuşağı Meyvesi',
        growTime: 10000,
        reward: 25,
        color: '#ff00ff',
        emoji: '🌈',
        sparkleColor: 0xff00ff
    },
    moonflower: {
        name: 'Ay Çiçeği',
        growTime: 8000,
        reward: 20,
        color: '#e6e6fa',
        emoji: '🌙',
        sparkleColor: 0xe6e6fa
    }
};

// Görevler
const tasks = [
    { id: 1, text: '3 Bitki Ek', target: 3, type: 'plant', completed: false },
    { id: 2, text: '2 Bitki Hasat Et', target: 2, type: 'harvest', completed: false },
    { id: 3, text: '5 Bitki Suyla', target: 5, type: 'water', completed: false },
    { id: 4, text: '50 Magic Drop Topla', target: 50, type: 'drops', completed: false }
];

let waterCount = 0;

function preload() {
    // Ses dosyaları ve görseller burada yüklenebilir
}

function create() {
    // Arka plan
    this.add.rectangle(500, 350, 1000, 700, 0x87ceeb);
    
    // Çim
    this.add.rectangle(500, 600, 1000, 100, 0x90ee90);
    
    // Bulutlar
    createClouds(this);
    
    // Bahçe alanı
    createGardenArea(this);
    
    // UI - Üst panel
    createTopUI(this);
    
    // UI - Alt panel
    createBottomUI(this);
    
    // Görev paneli
    createTaskPanel(this);
    
    // Peri karakteri
    createFairyCharacter(this);
    
    // Tıklama olayları
    this.input.on('pointerdown', (pointer) => {
        handleGameClick(this, pointer);
    });
    
    // Oyun durumunu yükle
    loadGameState();
    
    // Günlük bonus
    showDailyBonus(this);
}

function update() {
    // Bitkileri güncelle
    updatePlants(this);
    
    // Peri animasyonu
    if (this.fairy) {
        this.fairy.x += Math.sin(this.time.elapsed * 0.001) * 0.5;
    }
}

// Bulutlar oluştur
function createClouds(scene) {
    const clouds = [
        { x: 150, y: 100 },
        { x: 400, y: 80 },
        { x: 700, y: 120 },
        { x: 900, y: 90 }
    ];
    
    clouds.forEach(cloud => {
        const cloudGroup = scene.add.group();
        
        // Bulut şekli
        const circle1 = scene.add.circle(cloud.x - 20, cloud.y, 25, 0xffffff);
        const circle2 = scene.add.circle(cloud.x, cloud.y - 10, 30, 0xffffff);
        const circle3 = scene.add.circle(cloud.x + 20, cloud.y, 25, 0xffffff);
        
        circle1.setAlpha(0.8);
        circle2.setAlpha(0.8);
        circle3.setAlpha(0.8);
        
        // Yavaş hareket
        scene.tweens.add({
            targets: [circle1, circle2, circle3],
            x: '+=50',
            duration: 8000,
            yoyo: true,
            repeat: -1
        });
    });
}

// Bahçe alanını oluştur
function createGardenArea(scene) {
    // Bahçe başlığı
    scene.add.text(500, 30, '✨ Büyülü Bahçe ✨', {
        fontSize: '32px',
        fill: '#8b4789',
        fontStyle: 'bold',
        align: 'center'
    }).setOrigin(0.5);
    
    // Bahçe ızgarası
    const gridSize = 100;
    const startX = 100;
    const startY = 150;
    const cols = 8;
    const rows = 4;
    
    for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
            const x = startX + col * gridSize;
            const y = startY + row * gridSize;
            
            // Bahçe hücresi
            const cell = scene.add.rectangle(x, y, 90, 90, 0xd4f1f4);
            cell.setStrokeStyle(2, 0xb0e0e6);
            cell.setInteractive();
            cell.setData('gridX', col);
            cell.setData('gridY', row);
            cell.setData('planted', false);
            cell.setData('plant', null);
            
            // Hover efekti
            cell.on('pointerover', () => {
                cell.setFillStyle(0xb0e0e6);
            });
            
            cell.on('pointerout', () => {
                if (!cell.getData('planted')) {
                    cell.setFillStyle(0xd4f1f4);
                }
            });
        }
    }
}

// Üst UI paneli
function createTopUI(scene) {
    // Magic Drops göstergesi
    const dropBg = scene.add.rectangle(100, 50, 200, 60, 0xffe4e1);
    dropBg.setStrokeStyle(2, 0xff69b4);
    
    scene.add.text(100, 35, '✨ Magic Drops', {
        fontSize: '14px',
        fill: '#8b4789',
        fontStyle: 'bold'
    }).setOrigin(0.5);
    
    const dropText = scene.add.text(100, 60, gameState.magicDrops.toString(), {
        fontSize: '24px',
        fill: '#ff69b4',
        fontStyle: 'bold'
    }).setOrigin(0.5);
    dropText.setData('type', 'dropDisplay');
    
    // Gün göstergesi
    const dayBg = scene.add.rectangle(900, 50, 150, 60, 0xe6f2ff);
    dayBg.setStrokeStyle(2, 0x6495ed);
    
    scene.add.text(900, 35, '📅 Gün', {
        fontSize: '14px',
        fill: '#4169e1',
        fontStyle: 'bold'
    }).setOrigin(0.5);
    
    scene.add.text(900, 60, gameState.dayNumber.toString(), {
        fontSize: '24px',
        fill: '#4169e1',
        fontStyle: 'bold'
    }).setOrigin(0.5);
}

// Alt UI paneli
function createBottomUI(scene) {
    // Tohum seçim paneli
    const seedPanelBg = scene.add.rectangle(500, 650, 900, 80, 0xf0e6fa);
    seedPanelBg.setStrokeStyle(2, 0xd8bfd8);
    
    scene.add.text(100, 620, '🌱 Tohumlar:', {
        fontSize: '14px',
        fill: '#8b4789',
        fontStyle: 'bold'
    });
    
    // Tohum düğmeleri
    const seedTypes = ['rose', 'sunflower', 'bluebell', 'rainbow', 'moonflower'];
    const seedStartX = 150;
    const seedSpacing = 140;
    
    seedTypes.forEach((seedType, index) => {
        const x = seedStartX + index * seedSpacing;
        const y = 650;
        
        const seedBtn = scene.add.rectangle(x, y, 110, 60, 0xffe4e1);
        seedBtn.setStrokeStyle(2, 0xff69b4);
        seedBtn.setInteractive();
        seedBtn.setData('seedType', seedType);
        
        const plantInfo = plantTypes[seedType];
        
        scene.add.text(x, y - 10, plantInfo.emoji, {
            fontSize: '24px'
        }).setOrigin(0.5);
        
        scene.add.text(x, y + 15, plantInfo.name, {
            fontSize: '10px',
            fill: '#8b4789',
            align: 'center',
            wordWrap: { width: 100 }
        }).setOrigin(0.5);
        
        scene.add.text(x, y + 35, '+' + plantInfo.reward, {
            fontSize: '12px',
            fill: '#ff69b4',
            fontStyle: 'bold'
        }).setOrigin(0.5);
        
        // Seçim efekti
        seedBtn.on('pointerover', () => {
            seedBtn.setFillStyle(0xffb6c1);
        });
        
        seedBtn.on('pointerout', () => {
            if (gameState.selectedSeed !== seedType) {
                seedBtn.setFillStyle(0xffe4e1);
            }
        });
        
        seedBtn.on('pointerdown', () => {
            selectSeed(scene, seedType);
        });
    });
}

// Görev paneli
function createTaskPanel(scene) {
    // Görev paneli arka planı
    const taskPanelBg = scene.add.rectangle(50, 250, 80, 300, 0xf5f5dc);
    taskPanelBg.setStrokeStyle(2, 0xdaa520);
    
    scene.add.text(50, 210, '📋 Görevler', {
        fontSize: '12px',
        fill: '#8b4789',
        fontStyle: 'bold',
        align: 'center'
    }).setOrigin(0.5);
    
    // Görevleri göster
    let taskY = 230;
    tasks.forEach((task, index) => {
        const taskText = scene.add.text(15, taskY, task.text, {
            fontSize: '10px',
            fill: task.completed ? '#90ee90' : '#333',
            wordWrap: { width: 65 }
        });
        
        if (task.completed) {
            taskText.setText('✓ ' + task.text);
        }
        
        taskY += 60;
    });
}

// Peri karakteri
function createFairyCharacter(scene) {
    // Peri gövdesi
    const fairy = scene.add.group();
    
    // Başı
    const head = scene.add.circle(950, 200, 15, 0xffe4b5);
    
    // Gövde
    const body = scene.add.rectangle(950, 225, 12, 20, 0xffe4b5);
    
    // Kanatlar
    const leftWing = scene.add.ellipse(935, 215, 15, 20, 0xe6f2ff);
    leftWing.setAlpha(0.7);
    
    const rightWing = scene.add.ellipse(965, 215, 15, 20, 0xe6f2ff);
    rightWing.setAlpha(0.7);
    
    // Bacaklar
    const leftLeg = scene.add.line(945, 240, 0, 0, 0, 10, 0xff69b4);
    const rightLeg = scene.add.line(955, 240, 0, 0, 0, 10, 0xff69b4);
    
    fairy.add([head, body, leftWing, rightWing, leftLeg, rightLeg]);
    
    // Peri animasyonu
    scene.tweens.add({
        targets: [leftWing, rightWing],
        scaleY: 0.5,
        duration: 200,
        yoyo: true,
        repeat: -1
    });
    
    // Konuşma balonu
    const speechBubble = scene.add.graphics();
    speechBubble.fillStyle(0xffffff);
    speechBubble.fillRoundedRect(870, 160, 140, 30, 5);
    speechBubble.setAlpha(0.9);
    
    const speechText = scene.add.text(940, 177, 'Merhaba! Bahçeni büyüt! 🌸', {
        fontSize: '11px',
        fill: '#8b4789',
        align: 'center',
        wordWrap: { width: 130 }
    }).setOrigin(0.5);
    
    // Konuşma balonu animasyonu
    scene.tweens.add({
        targets: [speechBubble, speechText],
        alpha: 0.3,
        duration: 3000,
        delay: 2000,
        yoyo: true,
        repeat: -1
    });
    
    scene.fairy = fairy;
}

// Tohum seç
function selectSeed(scene, seedType) {
    gameState.selectedSeed = seedType;
    
    // Tüm tohum düğmelerini sıfırla
    scene.children.list.forEach(child => {
        if (child.getData && child.getData('seedType')) {
            child.setFillStyle(0xffe4e1);
        }
    });
    
    // Seçilen tohumu vurgula
    scene.children.list.forEach(child => {
        if (child.getData && child.getData('seedType') === seedType) {
            child.setFillStyle(0xff1493);
            scene.add.text(child.x, child.y - 25, '✓ Seçildi', {
                fontSize: '10px',
                fill: '#ff1493',
                fontStyle: 'bold'
            }).setOrigin(0.5);
        }
    });
}

// Oyun tıklaması işle
function handleGameClick(scene, pointer) {
    if (!gameState.selectedSeed) {
        showMessage(scene, 'Lütfen bir tohum seç!');
        return;
    }
    
    // Bahçe hücrelerine tıklama
    scene.children.list.forEach(child => {
        if (child.getData && child.getData('gridX') !== undefined) {
            const bounds = child.getBounds();
            if (Phaser.Geom.Rectangle.Contains(bounds, pointer.x, pointer.y)) {
                if (!child.getData('planted')) {
                    plantSeed(scene, child, gameState.selectedSeed);
                } else {
                    const plant = child.getData('plant');
                    if (plant && plant.isReady) {
                        harvestPlant(scene, child, plant);
                    } else if (plant && !plant.isWatered) {
                        waterPlant(scene, child, plant);
                    }
                }
            }
        }
    });
}

// Tohum ek
function plantSeed(scene, cell, seedType) {
    const plantInfo = plantTypes[seedType];
    
    const plant = {
        type: seedType,
        cell: cell,
        plantedTime: Date.now(),
        isReady: false,
        isWatered: false,
        growthLevel: 0
    };
    
    cell.setData('planted', true);
    cell.setData('plant', plant);
    cell.setFillStyle(0xc1ffc1);
    
    // Bitki görseli
    const plantGroup = scene.add.group();
    
    // Gövde
    const stem = scene.add.rectangle(cell.x, cell.y + 20, 3, 30, 0x228b22);
    
    // Yaprak
    const leaf = scene.add.ellipse(cell.x - 8, cell.y + 10, 8, 12, 0x32cd32);
    
    // Tomurcuk
    const bud = scene.add.circle(cell.x, cell.y - 10, 8, plantInfo.sparkleColor);
    
    plantGroup.add([stem, leaf, bud]);
    plant.graphics = plantGroup;
    plant.bud = bud;
    
    gameState.plants.push(plant);
    gameState.plantedCount++;
    
    showMessage(scene, '🌱 Tohum Ekildi!');
    updateTaskProgress('plant');
    
    // Büyüme animasyonu
    scene.tweens.add({
        targets: bud,
        scaleX: 1.2,
        scaleY: 1.2,
        duration: 300,
        yoyo: true,
        repeat: -1
    });
}

// Bitki suyla
function waterPlant(scene, cell, plant) {
    if (plant.isWatered) return;
    
    plant.isWatered = true;
    waterCount++;
    
    // Su animasyonu
    const waterDrop = scene.add.circle(cell.x, cell.y - 30, 4, 0x87ceeb);
    
    scene.tweens.add({
        targets: waterDrop,
        y: cell.y + 20,
        duration: 500,
        onComplete: () => {
            waterDrop.destroy();
        }
    });
    
    showMessage(scene, '💧 Sulandı!');
    updateTaskProgress('water');
    
    // Bitki büyümeyi hızlandır
    if (!plant.isReady) {
        plant.plantedTime -= 2000;
    }
}

// Bitki hasat et
function harvestPlant(scene, cell, plant) {
    const plantInfo = plantTypes[plant.type];
    
    // Hasat animasyonu
    const particles = scene.add.particles(0xffd700);
    const emitter = particles.createEmitter({
        speed: { min: -100, max: 100 },
        angle: { min: 240, max: 300 },
        scale: { start: 1, end: 0 },
        lifespan: 600,
        gravityY: 200
    });
    
    emitter.emitParticleAt(cell.x, cell.y, 10);
    
    // Magic Drops ekle
    gameState.magicDrops += plantInfo.reward;
    gameState.harvestedCount++;
    
    // Bitki grafiklerini kaldır
    if (plant.graphics) {
        plant.graphics.destroy();
    }
    
    // Hücreyi sıfırla
    cell.setData('planted', false);
    cell.setData('plant', null);
    cell.setFillStyle(0xd4f1f4);
    
    // Oyun durumundan kaldır
    gameState.plants = gameState.plants.filter(p => p !== plant);
    
    showMessage(scene, `✨ +${plantInfo.reward} Magic Drops!`);
    updateTaskProgress('harvest');
    updateTaskProgress('drops');
    
    // UI güncelle
    updateUI(scene);
    
    // Oyun durumunu kaydet
    saveGameState();
}

// Bitkileri güncelle
function updatePlants(scene) {
    gameState.plants.forEach(plant => {
        if (!plant.isReady) {
            const plantInfo = plantTypes[plant.type];
            const elapsed = Date.now() - plant.plantedTime;
            
            if (elapsed >= plantInfo.growTime) {
                plant.isReady = true;
                
                // Hazır animasyonu
                if (plant.bud) {
                    scene.tweens.add({
                        targets: plant.bud,
                        scaleX: 1.5,
                        scaleY: 1.5,
                        duration: 500,
                        yoyo: true
                    });
                }
                
                showMessage(scene, `🌸 ${plantInfo.name} Hazır!`);
            } else {
                // Büyüme göstergesi
                const growthPercent = elapsed / plantInfo.growTime;
                plant.growthLevel = growthPercent;
                
                if (plant.bud) {
                    plant.bud.setScale(0.8 + growthPercent * 0.7);
                }
            }
        }
    });
}

// UI güncelle
function updateUI(scene) {
    scene.children.list.forEach(child => {
        if (child.getData && child.getData('type') === 'dropDisplay') {
            child.setText(gameState.magicDrops.toString());
        }
    });
}

// Görev ilerlemesini güncelle
function updateTaskProgress(type) {
    tasks.forEach(task => {
        if (task.type === type && !task.completed) {
            if (type === 'plant') {
                task.target--;
                if (task.target <= 0) {
                    task.completed = true;
                    gameState.tasksCompleted++;
                    gameState.magicDrops += 20;
                }
            } else if (type === 'harvest') {
                task.target--;
                if (task.target <= 0) {
                    task.completed = true;
                    gameState.tasksCompleted++;
                    gameState.magicDrops += 20;
                }
            } else if (type === 'water') {
                task.target--;
                if (task.target <= 0) {
                    task.completed = true;
                    gameState.tasksCompleted++;
                    gameState.magicDrops += 20;
                }
            } else if (type === 'drops') {
                if (gameState.magicDrops >= task.target && !task.completed) {
                    task.completed = true;
                    gameState.tasksCompleted++;
                    gameState.magicDrops += 20;
                }
            }
        }
    });
    
    saveGameState();
}

// Mesaj göster
function showMessage(scene, text) {
    const message = scene.add.text(500, 100, text, {
        fontSize: '20px',
        fill: '#ff69b4',
        fontStyle: 'bold',
        backgroundColor: '#ffffff',
        padding: { x: 15, y: 10 },
        borderRadius: 10
    }).setOrigin(0.5);
    
    scene.tweens.add({
        targets: message,
        alpha: 0,
        duration: 2000,
        delay: 500,
        onComplete: () => {
            message.destroy();
        }
    });
}

// Günlük bonus
function showDailyBonus(scene) {
    const lastDay = localStorage.getItem('lastDay');
    const today = new Date().toDateString();
    
    if (lastDay !== today) {
        gameState.magicDrops += 10;
        localStorage.setItem('lastDay', today);
        
        const bonusText = scene.add.text(500, 350, '🎁 Günlük Bonus: +10 Magic Drops!', {
            fontSize: '24px',
            fill: '#ff69b4',
            fontStyle: 'bold',
            backgroundColor: '#ffffff',
            padding: { x: 20, y: 15 },
            borderRadius: 10
        }).setOrigin(0.5);
        
        scene.tweens.add({
            targets: bonusText,
            alpha: 0,
            duration: 3000,
            delay: 2000,
            onComplete: () => {
                bonusText.destroy();
            }
        });
    }
}

// Oyun durumunu kaydet
function saveGameState() {
    const saveData = {
        magicDrops: gameState.magicDrops,
        dayNumber: gameState.dayNumber,
        tasksCompleted: gameState.tasksCompleted,
        plantedCount: gameState.plantedCount,
        harvestedCount: gameState.harvestedCount
    };
    
    localStorage.setItem('fantasyGardenSave', JSON.stringify(saveData));
}

// Oyun durumunu yükle
function loadGameState() {
    const savedData = localStorage.getItem('fantasyGardenSave');
    
    if (savedData) {
        const data = JSON.parse(savedData);
        gameState.magicDrops = data.magicDrops || 0;
        gameState.dayNumber = data.dayNumber || 1;
        gameState.tasksCompleted = data.tasksCompleted || 0;
        gameState.plantedCount = data.plantedCount || 0;
        gameState.harvestedCount = data.harvestedCount || 0;
    }
}

