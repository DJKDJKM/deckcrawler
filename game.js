// Game state
const gameState = {
    player: {
        hp: 75,
        maxHp: 75,
        block: 0,
        energy: 3,
        maxEnergy: 3,
        deck: [],
        hand: [],
        drawPile: [],
        discardPile: [],
        gold: 100,
        elementsPlayed: []
    },
    enemy: null,
    floor: 1,
    combatActive: false
};

// Card database
const cardDatabase = {
    strike: { name: "Strike", type: "attack", cost: 1, element: "fire", damage: 6, description: "Deal 6 damage" },
    defend: { name: "Defend", type: "skill", cost: 1, element: "ice", block: 5, description: "Gain 5 block" },
    lightningBolt: { name: "Lightning Bolt", type: "attack", cost: 1, element: "lightning", damage: 4, draw: 1, description: "Deal 4 damage. Draw 1 card" },
    naturesEmbrace: { name: "Nature's Embrace", type: "skill", cost: 2, element: "nature", block: 8, heal: 2, description: "Gain 8 block. Heal 2 HP" },
    inferno: { name: "Inferno", type: "attack", cost: 2, element: "fire", damage: 12, description: "Deal 12 damage" },
    frostShield: { name: "Frost Shield", type: "skill", cost: 1, element: "ice", block: 8, description: "Gain 8 block" },
    chainLightning: { name: "Chain Lightning", type: "attack", cost: 1, element: "lightning", damage: 7, description: "Deal 7 damage" },
    thunderstrike: { name: "Thunderstrike", type: "attack", cost: 2, element: "lightning", damage: 10, draw: 2, description: "Deal 10 damage. Draw 2 cards" },
    shadowStep: { name: "Shadow Step", type: "skill", cost: 0, element: "shadow", draw: 2, description: "Draw 2 cards" },
    fireball: { name: "Fireball", type: "attack", cost: 2, element: "fire", damage: 14, description: "Deal 14 damage" },
    blizzard: { name: "Blizzard", type: "attack", cost: 3, element: "ice", damage: 8, block: 8, description: "Deal 8 damage. Gain 8 block" }
};

// Enemy types
const enemyTypes = {
    goblinScout: { name: "Goblin Scout", hp: 35, maxHp: 35 },
    bandit: { name: "Bandit", hp: 45, maxHp: 45 },
    darkMage: { name: "Dark Mage", hp: 40, maxHp: 40 },
    orc: { name: "Orc Warrior", hp: 55, maxHp: 55 }
};

let messageLog = [];

// Initialize game
function initGame() {
    setupStarterDeck();
    startCombat(enemyTypes.goblinScout);

    document.getElementById('end-turn-btn').addEventListener('click', endTurn);
}

function setupStarterDeck() {
    gameState.player.deck = [
        {...cardDatabase.strike},
        {...cardDatabase.strike},
        {...cardDatabase.strike},
        {...cardDatabase.strike},
        {...cardDatabase.defend},
        {...cardDatabase.defend},
        {...cardDatabase.defend},
        {...cardDatabase.defend},
        {...cardDatabase.lightningBolt},
        {...cardDatabase.naturesEmbrace}
    ];
}

function startCombat(enemyTemplate) {
    gameState.enemy = {
        ...enemyTemplate,
        block: 0,
        nextAction: 'attack',
        nextDamage: 0
    };

    gameState.combatActive = true;
    gameState.player.drawPile = [...gameState.player.deck];
    gameState.player.discardPile = [];
    gameState.player.hand = [];
    gameState.player.block = 0;
    gameState.player.elementsPlayed = [];

    shuffle(gameState.player.drawPile);
    drawCards(5);
    chooseEnemyAction();

    addMessage("Combat begins!");
    updateUI();
}

function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

function drawCards(num) {
    for (let i = 0; i < num; i++) {
        if (gameState.player.drawPile.length === 0) {
            gameState.player.drawPile = [...gameState.player.discardPile];
            gameState.player.discardPile = [];
            shuffle(gameState.player.drawPile);
        }
        if (gameState.player.drawPile.length > 0) {
            gameState.player.hand.push(gameState.player.drawPile.pop());
        }
    }
    updateUI();
}

function playCard(cardIndex) {
    const card = gameState.player.hand[cardIndex];

    if (card.cost > gameState.player.energy) {
        addMessage("Not enough energy!");
        return;
    }

    gameState.player.energy -= card.cost;

    // Track elements for combo
    if (card.element) {
        gameState.player.elementsPlayed.push(card.element);
    }

    // Check for combo
    let comboMultiplier = 1.0;
    if (gameState.player.elementsPlayed.length >= 2) {
        const lastTwo = gameState.player.elementsPlayed.slice(-2);
        if (lastTwo[0] !== lastTwo[1]) {
            comboMultiplier = 1.5;
            addMessage("⚡ COMBO! 50% bonus damage!", true);
        }
    }

    // Apply card effects
    if (card.damage) {
        const totalDamage = Math.floor(card.damage * comboMultiplier);
        dealDamageToEnemy(totalDamage);
    }

    if (card.block) {
        gameState.player.block += card.block;
        addMessage(`Gained ${card.block} block`);
    }

    if (card.draw) {
        drawCards(card.draw);
        addMessage(`Drew ${card.draw} card(s)`);
    }

    if (card.heal) {
        const oldHp = gameState.player.hp;
        gameState.player.hp = Math.min(gameState.player.hp + card.heal, gameState.player.maxHp);
        const healed = gameState.player.hp - oldHp;
        if (healed > 0) {
            addMessage(`Healed ${healed} HP`);
        }
    }

    // Move card to discard
    gameState.player.hand.splice(cardIndex, 1);
    gameState.player.discardPile.push(card);

    updateUI();

    // Check if enemy defeated
    if (gameState.enemy.hp <= 0) {
        setTimeout(() => winCombat(), 500);
    }
}

function dealDamageToEnemy(damage) {
    const actualDamage = Math.max(0, damage - gameState.enemy.block);
    gameState.enemy.block = Math.max(0, gameState.enemy.block - damage);
    gameState.enemy.hp -= actualDamage;
    addMessage(`Dealt ${actualDamage} damage to ${gameState.enemy.name}`);
}

function chooseEnemyAction() {
    const actions = ['attack', 'attack', 'defend', 'special'];
    gameState.enemy.nextAction = actions[Math.floor(Math.random() * actions.length)];

    if (gameState.enemy.nextAction === 'attack') {
        gameState.enemy.nextDamage = Math.floor(Math.random() * 7) + 4;
    } else if (gameState.enemy.nextAction === 'special') {
        gameState.enemy.nextDamage = Math.floor(Math.random() * 7) + 12;
    }
}

function enemyTurn() {
    const enemy = gameState.enemy;

    if (enemy.nextAction === 'attack') {
        const damage = Math.max(0, enemy.nextDamage - gameState.player.block);
        gameState.player.block = Math.max(0, gameState.player.block - enemy.nextDamage);
        gameState.player.hp -= damage;
        addMessage(`${enemy.name} attacks for ${damage} damage!`);
    } else if (enemy.nextAction === 'defend') {
        enemy.block += 8;
        addMessage(`${enemy.name} gains 8 block!`);
    } else if (enemy.nextAction === 'special') {
        const damage = Math.max(0, enemy.nextDamage - gameState.player.block);
        gameState.player.block = Math.max(0, gameState.player.block - enemy.nextDamage);
        gameState.player.hp -= damage;
        addMessage(`${enemy.name} uses special attack for ${damage} damage!`);
    }

    chooseEnemyAction();
    updateUI();

    // Check if player died
    if (gameState.player.hp <= 0) {
        setTimeout(() => gameOver(), 500);
    }
}

function endTurn() {
    // Discard hand
    gameState.player.discardPile.push(...gameState.player.hand);
    gameState.player.hand = [];

    // Enemy turn
    enemyTurn();

    if (gameState.player.hp <= 0 || gameState.enemy.hp <= 0) {
        return;
    }

    // Start new turn
    gameState.player.block = 0;
    gameState.enemy.block = 0;
    gameState.player.energy = gameState.player.maxEnergy;
    gameState.player.elementsPlayed = [];
    drawCards(5);

    updateUI();
}

function winCombat() {
    gameState.combatActive = false;
    const rewardGold = Math.floor(Math.random() * 21) + 20;
    gameState.player.gold += rewardGold;

    addMessage(`${gameState.enemy.name} defeated!`);
    addMessage(`Gained ${rewardGold} gold!`);

    showRewards();
}

function showRewards() {
    document.getElementById('game-screen').style.display = 'none';
    document.getElementById('rewards-screen').style.display = 'block';

    const rewardCards = generateCardRewards();
    const rewardContainer = document.getElementById('reward-cards');
    rewardContainer.innerHTML = '';

    rewardCards.forEach((card, index) => {
        const cardEl = createCardElement(card, index);
        cardEl.onclick = () => selectReward(card);
        rewardContainer.appendChild(cardEl);
    });
}

function generateCardRewards() {
    const rewardPool = [
        cardDatabase.inferno,
        cardDatabase.frostShield,
        cardDatabase.chainLightning,
        cardDatabase.thunderstrike,
        cardDatabase.shadowStep,
        cardDatabase.fireball,
        cardDatabase.blizzard
    ];

    const rewards = [];
    for (let i = 0; i < 3; i++) {
        const card = rewardPool[Math.floor(Math.random() * rewardPool.length)];
        rewards.push({...card});
    }
    return rewards;
}

function selectReward(card) {
    gameState.player.deck.push(card);
    addMessage(`Added ${card.name} to deck!`);
    continueGame();
}

function skipReward() {
    continueGame();
}

function continueGame() {
    gameState.floor++;
    document.getElementById('rewards-screen').style.display = 'none';
    document.getElementById('game-screen').style.display = 'block';

    // Start next combat with random enemy
    const enemies = Object.values(enemyTypes);
    const nextEnemy = enemies[Math.floor(Math.random() * enemies.length)];
    startCombat(nextEnemy);
}

function gameOver() {
    gameState.combatActive = false;
    document.getElementById('game-screen').style.display = 'none';
    document.getElementById('final-floor').textContent = gameState.floor;
    document.getElementById('game-over-screen').style.display = 'block';
}

function addMessage(msg, isCombo = false) {
    messageLog.push({ text: msg, isCombo });
    if (messageLog.length > 5) {
        messageLog.shift();
    }
    updateMessageLog();
}

function updateMessageLog() {
    const logEl = document.getElementById('message-log');
    logEl.innerHTML = messageLog.map(m =>
        `<div class="message-line ${m.isCombo ? 'combo-notification' : ''}">${m.text}</div>`
    ).join('');
    logEl.scrollTop = logEl.scrollHeight;
}

function updateUI() {
    // Player stats
    document.getElementById('player-hp').textContent = gameState.player.hp;
    document.getElementById('player-max-hp').textContent = gameState.player.maxHp;
    document.getElementById('player-block').textContent = gameState.player.block;
    document.getElementById('energy').textContent = gameState.player.energy;
    document.getElementById('max-energy').textContent = gameState.player.maxEnergy;
    document.getElementById('gold').textContent = gameState.player.gold;
    document.getElementById('floor').textContent = gameState.floor;

    const playerHealthPercent = (gameState.player.hp / gameState.player.maxHp) * 100;
    document.getElementById('player-health-fill').style.width = playerHealthPercent + '%';

    // Enemy stats
    if (gameState.enemy) {
        document.getElementById('enemy-name').textContent = gameState.enemy.name;
        document.getElementById('enemy-hp').textContent = gameState.enemy.hp;
        document.getElementById('enemy-max-hp').textContent = gameState.enemy.maxHp;
        document.getElementById('enemy-block').textContent = gameState.enemy.block;

        const enemyHealthPercent = (gameState.enemy.hp / gameState.enemy.maxHp) * 100;
        document.getElementById('enemy-health-fill').style.width = enemyHealthPercent + '%';

        // Enemy intent
        let intentText = '';
        if (gameState.enemy.nextAction === 'attack') {
            intentText = `⚔️ Attack (${gameState.enemy.nextDamage} damage)`;
        } else if (gameState.enemy.nextAction === 'defend') {
            intentText = '🛡️ Defend (gain 8 block)';
        } else if (gameState.enemy.nextAction === 'special') {
            intentText = `💥 Special Attack (${gameState.enemy.nextDamage} damage)`;
        }
        document.getElementById('enemy-intent').textContent = intentText;
    }

    // Hand
    const handEl = document.getElementById('hand');
    handEl.innerHTML = '';
    gameState.player.hand.forEach((card, index) => {
        const cardEl = createCardElement(card, index);
        const canPlay = card.cost <= gameState.player.energy;
        if (!canPlay) {
            cardEl.classList.add('disabled');
        } else {
            cardEl.onclick = () => playCard(index);
        }
        handEl.appendChild(cardEl);
    });
}

function createCardElement(card, index) {
    const cardEl = document.createElement('div');
    cardEl.className = 'card';

    const elementClass = card.element ? `element-${card.element}` : '';

    cardEl.innerHTML = `
        <div class="card-cost">${card.cost}</div>
        ${card.element ? `<div class="card-element ${elementClass}">${card.element}</div>` : ''}
        <div class="card-name">${card.name}</div>
        <div class="card-description">${card.description}</div>
    `;

    return cardEl;
}

// Start game when page loads
window.onload = initGame;
