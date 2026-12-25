
window.addEventListener("load", () => {

    const canvas = document.getElementById("gameCanvas");
    const ctx = canvas.getContext("2d");

    const aiScore = document.getElementById("aiScore");
    const playerScore = document.getElementById("playerScore");
    const status = document.getElementById("gameStatus");
    const gameOver = document.getElementById("gameOver");
    const winnerText = document.getElementById("winnerText");

    const game = {
        player: { x: 0, y: 0, r: 24, score: 0 },
        ai: { x: 0, y: 0, r: 24, score: 0 },

        ball: {
            x: 0, y: 0, r: 12,
            vx: 0, vy: 0
        },

        balls: [],

        running: false,
        paused: false,
        started: false,

        winningScore: 7,
        level: 1,
        ballSpeed: 6,
        maxBalls: 1,

        particles: [],
        glow: 0,
        lastTime: 0
    };

    // RESIZE
    
    let canvasInitialized = false;

    function resize() {
        const rect = canvas.getBoundingClientRect();

        const oldWidth = canvas.width;
        const oldHeight = canvas.height;

        canvas.width = rect.width;
        canvas.height = rect.height;

        if (!canvasInitialized) {

            // Posição inicial correta
            game.player.x = canvas.width / 2;
            game.player.y = canvas.height * 0.85;
 
            game.ai.x = canvas.width / 2;
            game.ai.y = canvas.height * 0.15;

            canvasInitialized = true;

        } else {

            // Ajustar posições ao redimensionar
            const sx = canvas.width / oldWidth;
            const sy = canvas.height / oldHeight;

            game.player.x *= sx;
            game.player.y *= sy;

            game.ai.x *= sx;
            game.ai.y *= sy;

            game.ball.x *= sx;
            game.ball.y *= sy;
        } 

        game.player.r = Math.max(
            19, Math.min(26, canvas.width * 0.065)
        );

        game.ai.r = game.player.r;
 
        game.ball.r = Math.max(
            9, Math.min(13, canvas.width * 0.032)
        );
    }
  
    

    // CRIAR BOLA
    function createBall(side) {
        const angle = (Math.random() - .5) * .7;
        const speed = game.ballSpeed;

        return {
            x: canvas.width / 2,
            y: canvas.height / 2,
            r: game.ball.r,

            vx: Math.sin(angle) * speed,
            vy: (side === "player" ? -1 : 1) *
                Math.cos(angle) * speed,

            active: true
        };
    }

    // RESETAR BOLAS
    function resetBall() {
        game.ball = {
            x: canvas.width / 2,
            y: canvas.height / 2,
            r: game.ball.r || 12,
            vx: 0,
            vy: 0
        };

        game.balls = [];
    }

    // COMEÇAR JOGO
    function startBall(side) {
        game.ball = createBall(side);

        game.balls = [];

        // Criar bolas adicionais conforme o nível
        for (let i = 1; i < game.maxBalls; i++) {
            const extra = createBall(side);

            extra.x += (Math.random() - .5) * 60;
            extra.y += (Math.random() - .5) * 60;

            game.balls.push(extra);
        }

        game.running = true;
        game.started = true;

        status.style.display = "none";
    }

    function showStatus(message) {
        status.textContent = message;
        status.style.display = "block";
    }

    // CAMPO
    function drawField() {
        const w = canvas.width;
        const h = canvas.height;

        const bg = ctx.createLinearGradient(0, 0, w, h);

        bg.addColorStop(0, "#230d39");
        bg.addColorStop(.5, "#130a24");
        bg.addColorStop(1, "#351044");

        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Estrelas
        for (let i = 0; i < 20; i++) {
            const x = (i * 83) % w;
            const y = (i * 137) % h;

            ctx.fillStyle = "rgba(255,180,240,.25)";

            ctx.beginPath();
            ctx.arc(x, y, 2, 0, Math.PI * 2);
            ctx.fill();
        }

        // Linha central
        ctx.strokeStyle = "rgba(255,150,230,.5)";
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 12]);

        ctx.beginPath();
        ctx.moveTo(10, h / 2);
        ctx.lineTo(w - 10, h / 2);
        ctx.stroke();

        ctx.setLineDash([]);

        // Círculo central
        ctx.strokeStyle = "#d77cff";

        ctx.beginPath();
        ctx.arc(w / 2, h / 2, 42, 0, Math.PI * 2);
        ctx.stroke();

        // Balizas
        const gw = w * .48;
        const gx = (w - gw) / 2;

        ctx.shadowBlur = 15;

        ctx.shadowColor = "#b56aff";
        ctx.strokeStyle = "#b56aff";
        ctx.lineWidth = 5;
        ctx.strokeRect(gx, 0, gw, 12);

        ctx.shadowColor = "#ff55c8";
        ctx.strokeStyle = "#ff55c8";
        ctx.strokeRect(gx, h - 12, gw, 12);

        ctx.shadowBlur = 0;
    }

    // RAQUETES
    function drawPaddle(paddle, color, emoji) {
        ctx.save();

        ctx.shadowColor = color;
        ctx.shadowBlur = 25;

        const gradient = ctx.createRadialGradient(
            paddle.x - 7,
            paddle.y - 7,
            2,
            paddle.x,
            paddle.y,
            paddle.r
        );

        gradient.addColorStop(0, "#ffffff");
        gradient.addColorStop(.3, color);
        gradient.addColorStop(1, "#7024a0");

        ctx.fillStyle = gradient;

        ctx.beginPath();
        ctx.arc(
            paddle.x,
            paddle.y,
            paddle.r,
            0,
            Math.PI * 2
        );
        ctx.fill();

        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.shadowBlur = 0;

        ctx.font = `${paddle.r}px Arial`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        ctx.fillText(emoji, paddle.x, paddle.y);

        ctx.restore();
    }

    // BOLA
    function drawOneBall(ball) {
        ctx.save();

        ctx.shadowColor = "#ff9ce8";
        ctx.shadowBlur = 20;

        const gradient = ctx.createRadialGradient(
            ball.x - 4,
            ball.y - 4,
            2,
            ball.x,
            ball.y,
            ball.r
        );

        gradient.addColorStop(0, "#ffffff");
        gradient.addColorStop(.5, "#ffb6ec");
        gradient.addColorStop(1, "#ff35bd");

        ctx.fillStyle = gradient;

        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    function drawBalls() {
        drawOneBall(game.ball);

        game.balls.forEach(drawOneBall);
    }

    // PARTÍCULAS
    function createParticles(x, y) {
        for (let i = 0; i < 12; i++) {
            game.particles.push({
                x,
                y,
                vx: (Math.random() - .5) * 6,
                vy: (Math.random() - .5) * 6,
                life: 25,
                size: Math.random() * 4 + 2
            });
        }
    }

    function drawParticles() {
        game.particles.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.life--;

            ctx.globalAlpha = Math.max(0, p.life / 25);
            ctx.fillStyle = "#ff8cde";

            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
        });

        ctx.globalAlpha = 1;

        game.particles = game.particles.filter(
            p => p.life > 0
        );
    }

    // COLISÃO COM RAQUETE
    function collision(ball, paddle) {
        const dx = ball.x - paddle.x;
        const dy = ball.y - paddle.y;

        const distance = Math.hypot(dx, dy);
        const minDist = ball.r + paddle.r;

        if (distance < minDist) {
            const angle = Math.atan2(dy, dx);

            const speed = Math.min(
                Math.hypot(ball.vx, ball.vy) * 1.05 + .2,
                game.ballSpeed + 5
            );

            ball.vx = Math.cos(angle) * speed;
            ball.vy = Math.sin(angle) * speed;

            const overlap = minDist - distance;

            ball.x += Math.cos(angle) * (overlap + 1);
            ball.y += Math.sin(angle) * (overlap + 1);

            createParticles(ball.x, ball.y);
        }
    }

    // PONTUAÇÃO E NÍVEIS
    function updateScores() {
        playerScore.textContent = game.player.score;
        aiScore.textContent = game.ai.score;
    }

    function increaseDifficulty() {
        const newLevel = Math.floor(game.player.score / 3) + 1;

        if (newLevel > game.level) {
            game.level = newLevel;

            game.ballSpeed = Math.min(
                6 + (game.level - 1) * 2,
                16
            );

            game.maxBalls = Math.min(
                game.level,
                5
            );

            showStatus(
                `🔥 NÍVEL ${game.level}! ` +
                `⚡ ${game.maxBalls} BOLA(S)! 💗`
            );

            return true;
        }

        return false;
    }

    // MOVIMENTO DAS BOLAS
    function updateOneBall(ball) {
        if (!ball.active) return;

        ball.x += ball.vx;
        ball.y += ball.vy;

        // Paredes laterais
        if (ball.x <= ball.r ||
            ball.x >= canvas.width - ball.r) {

            ball.vx *= -1;

            ball.x = Math.max(
                ball.r,
                Math.min(canvas.width - ball.r, ball.x)
            );
        }

        const goalW = canvas.width * .48;
        const goalX = (canvas.width - goalW) / 2;

        // Baliza superior
        if (ball.y <= ball.r) {
            if (
                ball.x >= goalX &&
                ball.x <= goalX + goalW
            ) {
                game.player.score++;
                ball.active = false;

                updateScores();
                createParticles(ball.x, ball.y);

            } else {
                ball.vy *= -1;
                ball.y = ball.r;
            }
        }

        // Baliza inferior
        if (ball.y >= canvas.height - ball.r) {
            if (
                ball.x >= goalX &&
                ball.x <= goalX + goalW
            ) {
                game.ai.score++;
                ball.active = false;

                updateScores();
                createParticles(ball.x, ball.y);

            } else {
                ball.vy *= -1;
                ball.y = canvas.height - ball.r;
            }
        }
    }

    // ATUALIZAR JOGO
    function updateBall() {
        if (!game.running || game.paused) return;

        updateOneBall(game.ball);

        game.balls.forEach(ball => {
            updateOneBall(ball);
        });

        // Colisões
        collision(game.ball, game.player);
        collision(game.ball, game.ai);

        game.balls.forEach(ball => {
            collision(ball, game.player);
            collision(ball, game.ai);
        });

        // Remover bolas que marcaram
        game.balls = game.balls.filter(
            ball => ball.active
        );

        // Verificar fim de jogo
        if (game.player.score >= game.winningScore) {
            endGame(true);
            return;
        }

        if (game.ai.score >= game.winningScore) {
            endGame(false);
            return;
        }

        // Verificar mudança de nível
        const increased = increaseDifficulty();

        // Se alguma bola marcou, preparar nova ronda
        if (!game.ball.active || game.balls.length < game.maxBalls - 1) {

            // Uma pontuação termina a ronda inteira
            nextRound("player", increased);
        }
    }

    // INTELIGÊNCIA ARTIFICIAL
    function updateAI() {
        if (!game.running || game.paused) return;

        const ai = game.ai;

        let target = game.ball.x;

        if (game.ball.vy < 0) {
            target += game.ball.vx * 5;
        }

        target = Math.max(
            ai.r,
            Math.min(canvas.width - ai.r, target)
        );

        const difference = target - ai.x;

        const aiSpeed = Math.min(
            4.5 + (game.level - 1) * .5,
            8
        );

        ai.x += Math.sign(difference) *
                Math.min(Math.abs(difference), aiSpeed);
    }

    // MOVIMENTO DO JOGADOR
    
    function movePlayer(x, y) {
        if (game.paused) return;

        // Começar o jogo ao tocar em qualquer parte do campo
        if (!game.running) {
            game.player.x = Math.max(
                game.player.r,
                Math.min(canvas.width - game.player.r, x)
            );

            game.player.y = Math.max(
                canvas.height / 2 + game.player.r,
                Math.min(canvas.height - game.player.r - 5, y)
            );

            startBall("player");
            return;
        }

        // Movimento da raquete
        if (y > canvas.height / 2) {
            game.player.x = Math.max(
                game.player.r,
                Math.min(canvas.width - game.player.r, x)
            );

            game.player.y = Math.max(
                canvas.height / 2 + game.player.r,
                Math.min(canvas.height - game.player.r - 5, y)
            );
        }
    }


    function getPosition(event) {
        const rect = canvas.getBoundingClientRect();

        return {
            x: (event.clientX - rect.left) *
                canvas.width / rect.width,

            y: (event.clientY - rect.top) *
                canvas.height / rect.height
        };
    }

    canvas.addEventListener("pointerdown", event => {
        event.preventDefault();

        const pos = getPosition(event);
        movePlayer(pos.x, pos.y);
    });

    canvas.addEventListener("pointermove", event => {
        if (event.buttons || event.pointerType === "touch") {
            event.preventDefault();

            const pos = getPosition(event);
            movePlayer(pos.x, pos.y);
        }
    });

    // PRÓXIMA RONDA
    function nextRound(server, increased = false) {
        game.running = false;
        resetBall();

        if (!increased) {
            showStatus(
                server === "ai"
                    ? "👑 Princess AI vai jogar..."
                    : "💕 Toque na bola para começar!"
            );
        }

        setTimeout(() => {
            if (
                !game.paused &&
                !game.running &&
                game.player.score < game.winningScore &&
                game.ai.score < game.winningScore
            ) {
                startBall(server);
            }
        }, 1500);
    }

    // FIM DO JOGO
    function endGame(playerWon) {
        game.running = false;
        game.started = false;

        winnerText.textContent = playerWon
            ? "👑 Você venceu!"
            : "💜 Princess AI venceu!";

        gameOver.style.display = "flex";

        createParticles(
            canvas.width / 2,
            canvas.height / 2
        );
    }

    // REINICIAR
    function restartGame() {
        game.player.score = 0;
        game.ai.score = 0;

        game.player.x = canvas.width / 2;
        game.player.y = canvas.height * .85;

        game.ai.x = canvas.width / 2;
        game.ai.y = canvas.height * .15;

        game.running = false;
        game.paused = false;
        game.started = false;

        game.level = 1;
        game.ballSpeed = 6;
        game.maxBalls = 1;

        game.particles = [];

        resetBall();
        updateScores();

        gameOver.style.display = "none";

        document.getElementById("pause-btn").textContent =
            "Ⅱ Pausar";

        showStatus("💕 Toque na bola para começar!");
    }

    // PAUSAR
    document.getElementById("pause-btn").onclick = () => {
        if (!game.started) return;

        game.paused = !game.paused;

        const btn = document.getElementById("pause-btn");

        if (game.paused) {
            btn.textContent = "▶ Continuar";
            showStatus("⏸ Jogo pausado!");
        } else {
            btn.textContent = "Ⅱ Pausar";
            status.style.display = "none";
        }
    };

    document.getElementById("restart-btn").onclick =
        restartGame;

    document.getElementById("restart-game").onclick =
        restartGame;

    // LOOP PRINCIPAL
    function loop(timestamp) {
        if (!game.lastTime) game.lastTime = timestamp;

        const delta = Math.min(
            (timestamp - game.lastTime) / 16.67,
            2
        );

        game.lastTime = timestamp;

        // Movimento independente da taxa de atualização
        if (game.running && !game.paused) {
            updateBall();
            updateAI();
        }

        drawField();
        drawParticles();

        drawPaddle(game.ai, "#c58aff", "👑");
        drawPaddle(game.player, "#ff69c9", "💗");

        drawOneBall(game.ball);

        game.balls.forEach(drawOneBall);

        requestAnimationFrame(loop);
    }

    // INICIALIZAR
    resize();

    window.addEventListener("resize", resize);

    updateScores();
    resetBall();

    requestAnimationFrame(loop);

});
