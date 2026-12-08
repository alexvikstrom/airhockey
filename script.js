const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");


// -- Variables -- // 

// Global variables
let gameState = "mainMenu";

const keys = {};

const gameKeys = [
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "Space",
];


// Game Variables
const playerRadius = 30;
const playerAcceleration = 1000;
const playerDamping = 0.1;
const playerMaxSpeed = 500;

const puckRadius = 25;
const puckMaxSpeed = 800;
const puckAcceleration = 500;
const puckDamping = 0.75;

const goalWidth = 15;
const goalHeight = canvas.height * 0.5;

const winningScore = 7;

let lastUpdateTime = 0;

let lastScored = 0;


// -- Objects -- //

// Menu Objects

// Game Objects
const players = [
    { x: 0, y: 0, velocityX: 0, velocityY: 0, points: 0, team: "orange", },
    { x: 0, y: 0, velocityX: 0, velocityY: 0, points: 0, team: "blue", },
]

const puck = { x: 0, y: 0, velocityX: 0, velocityY: 0, }


// -- Logic -- //

// Collisions
function isPuckInGoal() {
    const goalY = canvas.height / 2 - goalHeight / 2;

    const leftGoal =
        puck.x + puckRadius >= 5 &&
        puck.x - puckRadius <= 5 + goalWidth &&
        puck.y + puckRadius >= goalY &&
        puck.y - puckRadius <= goalY + goalHeight;

    const rightGoal =
        puck.x + puckRadius >= canvas.width - 5 - goalWidth &&
        puck.x - puckRadius <= canvas.width - 5 &&
        puck.y + puckRadius >= goalY &&
        puck.y - puckRadius <= goalY + goalHeight;

    if (leftGoal) return "orange";
    if (rightGoal) return "blue";

    return null;
}

function resolvePuckCollision(puck, player) {
    const dx = puck.x - player.x;
    const dy = puck.y - player.y;

    const distance = Math.hypot(dx, dy);
    const minDistance = puckRadius + playerRadius;

    if (distance < minDistance) {
        const nx = dx / distance;
        const ny = dy / distance;

        // Move puck outside player
        puck.x = player.x + nx * minDistance;
        puck.y = player.y + ny * minDistance;

        hitPuck(puck, player);
    }
}

// Physics
function hitPuck(puck, player) {
    const dx = puck.x - player.x;
    const dy = puck.y - player.y;

    const distance = Math.hypot(dx, dy);

    const nx = dx / distance;
    const ny = dy / distance;

    // Ball velocity
    const ballVX = puck.velocityX;
    const ballVY = puck.velocityY;

    // Relative velocity between puck and paddle
    const relativeVX = ballVX - player.velocityX;
    const relativeVY = ballVY - player.velocityY;

    // Velocity along the collision normal
    const normalVelocity = relativeVX * nx + relativeVY * ny;

    // Reflect the relative velocity
    const reflectedVX = relativeVX - 2 * normalVelocity * nx;

    const reflectedVY = relativeVY - 2 * normalVelocity * ny;

    // Convert back to world velocity
    puck.velocityX = reflectedVX + player.velocityX;
    puck.velocityY = reflectedVY + player.velocityY;
}


// -- Updates -- //

// Game updates

function goalReset() {
    players[0].x = 50;
    players[0].y = canvas.height / 2;
    players[0].velocityX = 0;
    players[0].velocityY = 0;

    players[1].x = canvas.width - 50;
    players[1].y = canvas.height / 2;
    players[1].velocityX = 0;
    players[1].velocityY = 0;

    puck.x = canvas.width / 2;
    puck.y = canvas.height / 2;

    if (lastScored === "orange") {
        puck.velocityX = 100;
    }
    else if (lastScored === "blue") {
        puck.velocityX = -100;
    }

    puck.velocityY = 0;
}

function updatePlayer(player, controls, deltaTime, side) {
    let directionX = 0;
    let directionY = 0;

    if (keys[controls.left]) {
        directionX -= 1;
    }

    if (keys[controls.right]) {
        directionX += 1;
    }

    if (keys[controls.up]) {
        directionY -= 1;
    }

    if (keys[controls.down]) {
        directionY += 1;
    }

    // Normalize
    const length = Math.hypot(directionX, directionY);

    if (length > 0) {
        directionX /= length;
        directionY /= length;
    }

    // Accelerate
    player.velocityX += directionX * playerAcceleration * deltaTime;
    player.velocityY += directionY * playerAcceleration * deltaTime;

    // Limit velocity
    const speed = Math.hypot(player.velocityX, player.velocityY);

    if (speed > playerMaxSpeed) {
        player.velocityX = player.velocityX / speed * playerMaxSpeed;
        player.velocityY = player.velocityY / speed * playerMaxSpeed;
    }

    // Damping
    const dampingFactor = Math.pow(playerDamping, deltaTime);

    player.velocityX *= dampingFactor;
    player.velocityY *= dampingFactor;

    // Remove small velocities
    if (Math.abs(player.velocityX) < 0.01) {
        player.velocityX = 0;
    }

    if (Math.abs(player.velocityY) < 0.01) {
        player.velocityY = 0;
    }

    // Move player
    player.x += player.velocityX * deltaTime;
    player.y += player.velocityY * deltaTime;

    // Clamp position
    if (side === "left") {
        player.x = Math.max(15 + playerRadius, Math.min(player.x, canvas.width / 2 - playerRadius));
    }
    else if (side === "right") {
        player.x = Math.max(canvas.width / 2 + playerRadius, Math.min(player.x, canvas.width - 15 - playerRadius));
    }

    player.y = Math.max(15 + playerRadius, Math.min(player.y, canvas.height - 15 - playerRadius));
}

function addPlayerPoint(player) {
    player.points++;

    lastScored = player.team;

    if (player.points >= winningScore) {
        gameState = "gameOver";
        return;
    }

    goalReset();
}

function updatePuck(deltaTime) {
    // Limit velocity
    const speed = Math.hypot(puck.velocityX, puck.velocityY);

    if (speed > puckMaxSpeed) {
        puck.velocityX = puck.velocityX / speed * puckMaxSpeed;
        puck.velocityY = puck.velocityY / speed * puckMaxSpeed;
    }

    // Damping
    const dampingFactor = Math.pow(puckDamping, deltaTime);

    puck.velocityX *= dampingFactor;
    puck.velocityY *= dampingFactor;

    // Remove small velocities
    if (Math.abs(puck.velocityX) < 0.01) {
        puck.velocityX = 0;
    }

    if (Math.abs(puck.velocityY) < 0.01) {
        puck.velocityY = 0;
    }

    // Move puck
    puck.x += puck.velocityX * deltaTime;
    puck.y += puck.velocityY * deltaTime;

    const goal = isPuckInGoal();

    if (goal === "orange") {
        addPlayerPoint(players[1])
    };

    if (goal === "blue") {
        addPlayerPoint(players[0])
    }

    // Right
    if (puck.x + puckRadius > canvas.width - 15) {
        puck.x = canvas.width - 15 - puckRadius;
        puck.velocityX *= -1;
    }
    // Left
    if (puck.x - puckRadius < 15) {
        puck.x = 15 + puckRadius;
        puck.velocityX *= -1;
    }

    // Top
    if (puck.y - puckRadius < 15) {
        puck.y = 15 + puckRadius;
        puck.velocityY *= -1;
    }

    // Bottom
    if (puck.y + puckRadius > canvas.height - 15) {
        puck.y = canvas.height - 15 - puckRadius;
        puck.velocityY *= -1;
    }

    for (const player of players) {
        resolvePuckCollision(puck, player);
    }
}

function updateGame(deltaTime) {
    // Player 1
    updatePlayer(players[0], { up: "KeyW", down: "KeyS", left: "KeyA", right: "KeyD" }, deltaTime, "left");

    // Player 2
    updatePlayer(players[1], { up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight" }, deltaTime, "right");

    updatePuck(deltaTime);
};


// -- Draw -- //

// Game draws

// Playing field
function drawGoals() {
    ctx.save();

    ctx.translate(5, canvas.height / 2 - goalHeight / 2);

    ctx.fillStyle = "#1c1c1c";

    ctx.fillRect(0, 0, goalWidth, goalHeight);

    ctx.restore();

    ctx.save();

    ctx.fillStyle = "#1c1c1c";

    ctx.translate(canvas.width - 5 - goalWidth, canvas.height / 2 - goalHeight / 2);

    ctx.fillRect(0, 0, goalWidth, goalHeight);

    ctx.restore();
}

function drawWalls() {
    ctx.save();

    ctx.fillStyle = "#6b3500";

    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.translate(5, 5);

    ctx.fillStyle = "#814100";

    ctx.fillRect(0, 0, canvas.width - 10, canvas.height - 10);

    ctx.restore();
}

function drawGroundMarkings() {
    const markingLineWidth = 5;

    ctx.save();

    ctx.translate(canvas.width / 5 - markingLineWidth / 2, 30 / 2);

    ctx.fillStyle = "#2298ca";

    ctx.fillRect(0, 0, markingLineWidth, canvas.height - 30);

    ctx.restore();

    ctx.save();

    ctx.translate(canvas.width / 5 * 2.5 - markingLineWidth / 2, 30 / 2);

    ctx.fillStyle = "#2298ca";

    ctx.fillRect(0, 0, markingLineWidth, canvas.height - 30);

    ctx.restore();

    ctx.save();

    ctx.translate(canvas.width / 5 * 2.5, canvas.height / 2);

    ctx.fillStyle = "#2298ca";

    ctx.beginPath();
    ctx.arc(0, 0, 75, 0, 2 * Math.PI);
    ctx.fill();

    ctx.fillStyle = "#ddeaeb";

    ctx.beginPath();
    ctx.arc(0, 0, 70, 0, 2 * Math.PI);
    ctx.fill();

    ctx.fillStyle = "#2298ca";

    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, 2 * Math.PI);
    ctx.fill();

    ctx.restore();

    ctx.save();

    ctx.translate(canvas.width / 5 * 4 - markingLineWidth / 2, 30 / 2);

    ctx.fillStyle = "#2298ca";

    ctx.fillRect(0, 0, markingLineWidth, canvas.height - 30);

    ctx.restore();
}

function drawPlayingField() {
    drawWalls();
    drawGoals();

    // Floor
    ctx.save();

    ctx.fillStyle = "#ddeaeb";

    ctx.translate(15, 15)

    ctx.fillRect(0, 0, canvas.width - 30, canvas.height - 30);

    ctx.restore();

    drawGroundMarkings();
};

// Players
function drawPlayers() {
    for (let i = 0; i < players.length; i++) {
        const player = players[i];

        let mainColor = "#ffffff";
        let secondaryColor = "#ffffff";

        if (i === 0) {
            mainColor = "#df6e1e";
            secondaryColor = "#a6551a";
        }
        else if (i === 1) {
            mainColor = "#1e7bdf";
            secondaryColor = "#165395";
        }

        ctx.save();

        ctx.translate(player.x, player.y);

        ctx.fillStyle = mainColor;

        ctx.beginPath();
        ctx.arc(0, 0, playerRadius, 0, 2 * Math.PI);
        ctx.fill();

        ctx.fillStyle = secondaryColor;

        ctx.beginPath();
        ctx.arc(0, 0, playerRadius - 4, 0, 2 * Math.PI);
        ctx.fill();

        ctx.fillStyle = mainColor;

        ctx.beginPath();
        ctx.arc(0, 0, playerRadius - 14, 0, 2 * Math.PI);
        ctx.fill();

        ctx.restore();
    }
};

// Puck
function drawPuck() {
    ctx.save();

    ctx.translate(puck.x, puck.y);

    ctx.fillStyle = "#cc1d1d";

    ctx.beginPath();
    ctx.arc(0, 0, puckRadius, 0, 2 * Math.PI);
    ctx.fill();

    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#750c0c";
    ctx.stroke();

    ctx.restore();
};


function drawHUD() {
    const scoreboardWidth = 200;
    const scoreboardHeight = 40;

    ctx.save();

    ctx.translate(canvas.width / 2 - scoreboardWidth / 2, 15)

    ctx.globalAlpha = 0.5;

    ctx.fillStyle = "#323232"

    ctx.fillRect(0, 0, 200, 40);

    ctx.restore();

    ctx.save();

    ctx.translate(canvas.width / 2, scoreboardHeight / 2 + 22.5);

    ctx.textAlign = "center";
    ctx.font = "25px Arial";
    ctx.fillStyle = "#ffffff";
    ctx.fillText("Score", 0, 0, 200);

    ctx.restore();

    ctx.save();

    ctx.translate(canvas.width / 2 - scoreboardWidth / 2, 15);

    ctx.fillStyle = "#df6e1e";

    ctx.fillRect(0, 0, 40, scoreboardHeight);

    ctx.translate(20, 30);

    ctx.textAlign = "center";
    ctx.font = "30px Arial";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(players[0].points, 0, 0, 40)

    ctx.restore();

    ctx.save();

    ctx.translate(canvas.width / 2 - scoreboardWidth / 2 + scoreboardWidth - 40, 15)

    ctx.fillStyle = "#1e7bdf"

    ctx.fillRect(0, 0, 40, scoreboardHeight);

    ctx.translate(20, 30);

    ctx.textAlign = "center";
    ctx.font = "30px Arial";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(players[1].points, 0, 0, 40)

    ctx.restore();
}

function drawGame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawPlayingField();

    drawPuck();

    drawPlayers();

    drawHUD();
};

function drawMenu() {
    ctx.save();

    // Dark overlay
    ctx.fillStyle = "rgba(0, 0, 0, 0.75)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.textAlign = "center";

    // Title
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 55px Arial";
    ctx.fillText(
        "AIR HOCKEY",
        canvas.width / 2,
        canvas.height / 2 - 90
    );

    // Subtitle
    ctx.fillStyle = "#c5c5c5";
    ctx.font = "20px Arial";
    ctx.fillText(
        "First to 7 goals wins!",
        canvas.width / 2,
        canvas.height / 2 - 35
    );

    // Play button
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(
        canvas.width / 2 - 110,
        canvas.height / 2 + 15,
        220,
        55,
        10
    );
    ctx.fill();

    ctx.fillStyle = "#111820";
    ctx.font = "bold 20px Arial";
    ctx.fillText(
        "PLAY",
        canvas.width / 2,
        canvas.height / 2 + 49
    );

    ctx.restore();
}


function drawGameOverUI() {
    ctx.save();

    ctx.fillStyle = "rgba(0, 0, 0, 0.75)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const winner = players[0].points >= winningScore
        ? players[0]
        : players[1];

    const winnerColor = winner.team === "orange"
        ? "#df6e1e"
        : "#1e7bdf";

    ctx.textAlign = "center";

    ctx.fillStyle = winnerColor;
    ctx.font = "bold 55px Arial";
    ctx.fillText(`${winner.team.toUpperCase()} WINS!`, canvas.width / 2, canvas.height / 2 - 60);

    ctx.fillStyle = "#ffffff";
    ctx.font = "30px Arial";

    ctx.fillText(`${players[0].points} - ${players[1].points}`, canvas.width / 2, canvas.height / 2 + 10);

    // Play Again button
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(
        canvas.width / 2 - 110,
        canvas.height / 2 + 65,
        220,
        55,
        10
    );
    ctx.fill();

    ctx.fillStyle = "#111820";
    ctx.font = "bold 20px Arial";
    ctx.fillText("PLAY AGAIN", canvas.width / 2, canvas.height / 2 + 93);


    // Main Menu button
    ctx.fillStyle = "#323b46";
    ctx.beginPath();
    ctx.roundRect(
        canvas.width / 2 - 110,
        canvas.height / 2 + 135,
        220,
        55,
        10
    );
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.fillText("MAIN MENU", canvas.width / 2, canvas.height / 2 + 163);

    ctx.restore();
}


function gameLoop(timestamp) {
    const deltaTime = Math.min((timestamp - lastUpdateTime) / 1000, 0.1);
    lastUpdateTime = timestamp;

    if (gameState === "mainMenu") {
        drawGame();
        drawMenu();
    }
    else if (gameState === "playing") {
        updateGame(deltaTime);
        drawGame();
    }
    else if (gameState === "gameOver") {
        drawGame();
        drawGameOverUI();
    }


    requestAnimationFrame(gameLoop);
};

function init() {
    players[0].x = 50;
    players[0].y = canvas.height / 2;
    players[0].velocityX = 0;
    players[0].velocityY = 0;

    players[1].x = canvas.width - 50;
    players[1].y = canvas.height / 2;
    players[1].velocityX = 0;
    players[1].velocityY = 0;

    puck.x = canvas.width / 2;
    puck.y = canvas.height / 2;
    puck.velocityX = 0;
    puck.velocityY = 0;

    players[0].points = 0;
    players[1].points = 0;

    lastScored = 0;
};

async function start() {
    try {
        init();
        requestAnimationFrame(gameLoop);


        window.addEventListener("keydown", function (event) {
            if (gameKeys.includes(event.code)) {
                event.preventDefault();
            };

            if (event.code === "KeyW" || event.code === "ArrowUp") {
                keys[event.code] = true;
            };

            if (event.code === "KeyS" || event.code === "ArrowDown") {
                keys[event.code] = true;
            }

            if (event.code === "KeyA" || event.code === "ArrowLeft") {
                keys[event.code] = true;
            };

            if (event.code === "KeyD" || event.code === "ArrowRight") {
                keys[event.code] = true;
            };
        });

        window.addEventListener("keyup", function (event) {
            if (gameKeys.includes(event.code)) {
                event.preventDefault();
            };

            if (event.code === "KeyW" || event.code === "ArrowUp") {
                keys[event.code] = false;
            };

            if (event.code === "KeyS" || event.code === "ArrowDown") {
                keys[event.code] = false;
            }

            if (event.code === "KeyA" || event.code === "ArrowLeft") {
                keys[event.code] = false;
            };

            if (event.code === "KeyD" || event.code === "ArrowRight") {
                keys[event.code] = false;
            };
        });

        canvas.addEventListener("click", function (event) {
            const rect = canvas.getBoundingClientRect();

            // Convert mouse coordinates to canvas coordinates
            const mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
            const mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);

            if (gameState === "mainMenu") {
                if (
                    mouseX >= canvas.width / 2 - 110 &&
                    mouseX <= canvas.width / 2 + 110 &&
                    mouseY >= canvas.height / 2 + 40 &&
                    mouseY <= canvas.height / 2 + 105
                ) {
                    init();
                    gameState = "playing";
                }
            }

            else if (gameState === "gameOver") {

                // Play Again
                if (
                    mouseX >= canvas.width / 2 - 110 &&
                    mouseX <= canvas.width / 2 + 110 &&
                    mouseY >= canvas.height / 2 + 65 &&
                    mouseY <= canvas.height / 2 + 120
                ) {
                    init();
                    gameState = "playing";
                }

                // Main Menu
                else if (
                    mouseX >= canvas.width / 2 - 110 &&
                    mouseX <= canvas.width / 2 + 110 &&
                    mouseY >= canvas.height / 2 + 135 &&
                    mouseY <= canvas.height / 2 + 190
                ) {
                    gameState = "mainMenu";
                }
            }
        });
    }
    catch (error) {
        console.error("Couldn't load game resources.", error);
    };
};

start();