/* ===== AUDIO SETUP WITH CROSSFADE ===== */
const audios = [
    "/audio/Tahanan.mp3",
    "/audio/Mundo.mp3"
];

const audio = document.getElementById("bgMusico");
let index = 0;
let maxVolume = 0.5;
let fadeStep = 0.02;
let fadeInterval = 50;
let audioInitialized = false;
let userHasInteracted = false; // Track if user has interacted

/* Start muted */
audio.volume = 0;
audio.autoplay = true;
audio.preload = "auto";
audio.loop = false;

/* Unlock audio on first interaction */
function initializeAudio() {
    if (audioInitialized) return;
    
    userHasInteracted = true;
    
    // Try to play immediately without fade
    playSong(index).then(() => {
        audioInitialized = true;
        console.log("Audio initialized successfully");
    }).catch(e => {
        console.log("First play failed, will retry on next interaction:", e);
        // Don't mark as initialized yet, allow retry on next click
    });
}

// Listen for multiple types of user interactions - DON'T REMOVE AFTER FIRST CLICK
document.addEventListener("click", () => {
    if (!userHasInteracted) {
        userHasInteracted = true;
        initializeAudio();
    } else if (audio.paused && !audioInitialized) {
        // If user clicks again and audio isn't playing, try again
        initializeAudio();
    }
});

document.addEventListener("touchstart", () => {
    if (!userHasInteracted) {
        userHasInteracted = true;
        initializeAudio();
    } else if (audio.paused && !audioInitialized) {
        initializeAudio();
    }
}, { passive: true });

document.addEventListener("keydown", () => {
    if (!userHasInteracted) {
        userHasInteracted = true;
        initializeAudio();
    } else if (audio.paused && !audioInitialized) {
        initializeAudio();
    }
});

// Also try to autoplay when page loads (for browsers that allow it)
document.addEventListener('DOMContentLoaded', () => {
    audio.muted = true;
    
    audio.play().then(() => {
        audio.muted = false;
        audio.volume = maxVolume;
        audioInitialized = true;
        userHasInteracted = true; // Mark as interacted since it played
        console.log("Auto-play succeeded on page load");
    }).catch(e => {
        audio.muted = false;
        console.log("Auto-play blocked on page load, waiting for user interaction");
    });
});

/* ===== PLAY SONG ===== */
function playSong(i) {
    index = i;
    audio.src = audios[i];
    audio.currentTime = 0;
    
    return audio.play().then(() => {
        audio.volume = maxVolume;
        nextTriggered = false;
        audioInitialized = true; // Mark as initialized when play succeeds
        console.log("Playing:", audios[i]);
        return true;
    }).catch(e => {
        console.log("Play failed:", e.message);
        
        // If we get a "play() request interrupted" error, wait a bit and retry
        if (e.name === 'AbortError' || e.message.includes('interrupted')) {
            return new Promise(resolve => {
                setTimeout(() => {
                    audio.play().then(() => {
                        audio.volume = maxVolume;
                        audioInitialized = true;
                        resolve(true);
                    }).catch(e2 => {
                        console.log("Retry failed:", e2.message);
                        resolve(false);
                    });
                }, 300);
            });
        }
        
        return false;
    });
}

/* ===== NEXT SONG FUNCTION ===== */
function nextSong() {
    index = (index + 1) % audios.length;
    playSong(index);
}

/* ===== TIMEUPDATE SAFEGUARD ===== */
let nextTriggered = false;
let lastNextCallTime = 0;

function safeNextSong() {
    const now = Date.now();
    if (now - lastNextCallTime > 500) {
        lastNextCallTime = now;
        nextSong();
    }
}

audio.addEventListener("timeupdate", () => {
    if (audio.duration && audio.duration > 0) {
        if (!nextTriggered && audio.currentTime >= audio.duration - 0.5) {
            nextTriggered = true;
            safeNextSong();
        }
    }
});

audio.addEventListener("ended", () => {
    nextTriggered = false;
    safeNextSong();
});

audio.addEventListener("seeking", () => {
    nextTriggered = false;
});

audio.addEventListener("pause", () => {
    nextTriggered = false;
});

// Optional: Add a manual next button for testing
document.addEventListener('keydown', (e) => {
    if (e.key === 'n' || e.key === 'N') {
        nextSong();
    }
    
    if (e.key === ' ') {
        e.preventDefault();
        if (audio.paused) {
            audio.play();
        } else {
            audio.pause();
        }
    }
});

// Add a play button for users who need it
function addAudioControls() {
    if (!document.getElementById('audio-controls')) {
        const controls = document.createElement('div');
        controls.id = 'audio-controls';
        controls.innerHTML = `
            <button id="play-btn" style="
                position: fixed;
                bottom: 20px;
                right: 20px;
                z-index: 1000;
                padding: 10px 20px;
                background: #667eea;
                color: white;
                border: none;
                border-radius: 25px;
                cursor: pointer;
                font-size: 14px;
                box-shadow: 0 4px 10px rgba(0,0,0,0.2);
            ">▶️ Play Music</button>
        `;
        document.body.appendChild(controls);
        
        document.getElementById('play-btn').addEventListener('click', () => {
            if (audio.paused) {
                // Always try to play when button is clicked
                audio.volume = maxVolume;
                audio.play().then(() => {
                    console.log("Music started via button");
                    audioInitialized = true;
                }).catch(e => {
                    console.log("Button click failed, trying to play first song");
                    playSong(index);
                });
            } else {
                audio.pause();
                document.getElementById('play-btn').textContent = '▶️ Play Music';
            }
        });
        
        // Update button text based on playback state
        audio.addEventListener('play', () => {
            const btn = document.getElementById('play-btn');
            if (btn) btn.textContent = '⏸️ Pause Music';
        });
        
        audio.addEventListener('pause', () => {
            const btn = document.getElementById('play-btn');
            if (btn) btn.textContent = '▶️ Play Music';
        });
    }
}

// Add controls immediately so user can manually start music
setTimeout(addAudioControls, 1000);

// Debug: Log audio state periodically
setInterval(() => {
    if (!audioInitialized) {
        console.log("Audio not initialized yet. User interacted:", userHasInteracted, "Paused:", audio.paused);
    }
}, 5000);

// Rest of your code continues below...

/* ===== PUZZLE LOGIC ===== */
const puzzle = document.getElementById("puzzle"); 
let positions = [], first = null;

// Dynamic sizing based on device
let PIECE_SIZE, PUZZLE_SIZE, GAP_SIZE;

function calculateSizes() {
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    
    if (viewportWidth <= 480) { // Mobile
        PIECE_SIZE = Math.min(80, (viewportWidth - 60) / 3);
        GAP_SIZE = 2;
    } else if (viewportWidth <= 768) { // Tablet
        PIECE_SIZE = Math.min(120, (viewportWidth - 80) / 3);
        GAP_SIZE = 3;
    } else if (viewportWidth <= 1024) { // Small desktop
        PIECE_SIZE = Math.min(160, (viewportWidth - 100) / 3);
        GAP_SIZE = 4;
    } else { // Large desktop
        PIECE_SIZE = Math.min(200, (viewportWidth - 120) / 3);
        GAP_SIZE = 5;
    }
    
    PUZZLE_SIZE = (PIECE_SIZE * 3) + (GAP_SIZE * 2);
    
    // Apply to puzzle container
    if (puzzle) {
        puzzle.style.width = `${PUZZLE_SIZE}px`;
        puzzle.style.height = `${PUZZLE_SIZE}px`;
        puzzle.style.gap = `${GAP_SIZE}px`;
        puzzle.style.gridTemplateColumns = `repeat(3, ${PIECE_SIZE}px)`;
        puzzle.style.gridTemplateRows = `repeat(3, ${PIECE_SIZE}px)`;
    }
}

function shuffle(arr){ 
    return arr.sort(() => Math.random() - 0.5); 
}

function initPuzzle(){
    // Calculate sizes first
    calculateSizes();
    
    positions = shuffle([...Array(9).keys()]); 
    puzzle.innerHTML = "";
    
    positions.forEach(pos => {
        const piece = document.createElement("div");
        piece.className = "piece";
        piece.style.backgroundPosition = `${-(pos % 3) * PIECE_SIZE}px ${-Math.floor(pos / 3) * PIECE_SIZE}px`;
        piece.style.width = `${PIECE_SIZE}px`;
        piece.style.height = `${PIECE_SIZE}px`;
        piece.dataset.pos = pos; 
        
        // Touch support for mobile
        piece.addEventListener('click', () => swap(piece));
        piece.addEventListener('touchstart', (e) => {
            e.preventDefault();
            swap(piece);
        }, { passive: false });
        
        puzzle.appendChild(piece);
    });
}

function swap(piece){
    if(!first){ 
        first = piece; 
        piece.style.opacity = 0.5; 
        piece.style.transform = "scale(0.95)";
    } else {
        // Swap positions with animation
        const temp = first.style.backgroundPosition;
        first.style.backgroundPosition = piece.style.backgroundPosition;
        piece.style.backgroundPosition = temp;
        
        // Reset first piece
        first.style.opacity = 1;
        first.style.transform = "scale(1)";
        first = null;
        
        checkSolved();
    }
}

function checkSolved(){
    const pieces = [...document.querySelectorAll(".piece")];
    const solved = pieces.every((p,i) => 
        p.style.backgroundPosition === `${-(i % 3) * PIECE_SIZE}px ${-Math.floor(i / 3) * PIECE_SIZE}px`
    );
    
    if(solved){
        // Celebration with device-appropriate timing
        pieces.forEach((p, i) => {
            setTimeout(() => {
                p.style.boxShadow = "0 0 20px gold";
                p.style.transform = "scale(1.05)";
            }, i * 80);
        });
        
        setTimeout(() => {
            stage1.classList.add("hidden");
            initMemory();
            stage2.classList.remove("hidden");
        }, 1200);
    }
}

// Add responsive CSS
const style = document.createElement('style');
style.textContent = `
    #puzzle {
        display: grid;
        position: relative;
        margin: 0 auto;
        background: #f8f9fa;
        border-radius: 12px;
        padding: 8px;
        box-shadow: 0 8px 30px rgba(0,0,0,0.15);
        overflow: hidden;
        transition: all 0.3s ease;
        max-width: 95vw;
        max-height: 95vh;
        aspect-ratio: 1/1;
    }
    
    .piece {
        background-image: url('/image/Puzzle.png');
        cursor: pointer;
        border-radius: 8px;
        transition: all 0.3s ease;
        border: 2px solid white;
        box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        user-select: none;
        -webkit-tap-highlight-color: transparent;
        touch-action: manipulation;
        background-size: var(--puzzle-size, 600px) var(--puzzle-size, 600px);
        background-repeat: no-repeat;
    }
    
    .piece:hover {
        transform: scale(1.02);
        box-shadow: 0 6px 18px rgba(0,0,0,0.2);
        z-index: 1;
    }
    
    /* Touch device optimizations */
    @media (hover: none) {
        .piece:hover {
            transform: none;
        }
        
        .piece:active {
            transform: scale(0.95);
        }
    }
    
    /* Mobile landscape */
    @media (max-height: 500px) and (orientation: landscape) {
        #puzzle {
            max-height: 80vh;
            margin: 10px auto;
        }
    }
    
    /* Very small phones */
    @media (max-width: 350px) {
        #puzzle {
            padding: 4px;
            border-radius: 8px;
        }
        
        .piece {
            border-radius: 5px;
            border-width: 1px;
        }
    }
    
    /* Prevent zoom on double-tap */
    .piece {
        touch-action: manipulation;
    }
`;
document.head.appendChild(style);

// Handle window resize
let resizeTimeout;
window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
        calculateSizes();
        
        // Update existing pieces if puzzle is active
        const pieces = document.querySelectorAll('.piece');
        if (pieces.length > 0) {
            pieces.forEach((piece, i) => {
                const pos = parseInt(piece.dataset.pos);
                piece.style.backgroundPosition = `${-(pos % 3) * PIECE_SIZE}px ${-Math.floor(pos / 3) * PIECE_SIZE}px`;
                piece.style.width = `${PIECE_SIZE}px`;
                piece.style.height = `${PIECE_SIZE}px`;
            });
            
            // Update puzzle background size
            puzzle.style.setProperty('--puzzle-size', `${PUZZLE_SIZE}px`);
        }
    }, 250); // Debounce resize
});

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    calculateSizes();
    puzzle.style.setProperty('--puzzle-size', `${PUZZLE_SIZE}px`);
});

// Optional: Add orientation change handling
window.addEventListener('orientationchange', () => {
    setTimeout(() => {
        calculateSizes();
        puzzle.style.setProperty('--puzzle-size', `${PUZZLE_SIZE}px`);
        
        // Re-check puzzle state
        if (document.querySelectorAll('.piece').length > 0) {
            checkSolved();
        }
    }, 300);
});


/* ===== MEMORY MATCH ===== */
const emojis = ["🌙","🥭","📖","💖","🐧","🐧","🌙","🥭","📖","💖","🍫","🍫"];
let memFirst = null, lock = false, matches = 0;

// Dynamic sizing variables
let CARD_SIZE, GRID_GAP, FONT_SIZE;

function calculateMemorySizes() {
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    
    if (viewportWidth <= 480) { // Mobile
        CARD_SIZE = Math.min(70, (viewportWidth - 80) / 4);
        GRID_GAP = 6;
        FONT_SIZE = Math.floor(CARD_SIZE * 0.5);
    } else if (viewportWidth <= 768) { // Tablet
        CARD_SIZE = Math.min(90, (viewportWidth - 100) / 4);
        GRID_GAP = 8;
        FONT_SIZE = Math.floor(CARD_SIZE * 0.6);
    } else { // Desktop
        CARD_SIZE = Math.min(100, (viewportWidth - 120) / 4);
        GRID_GAP = 10;
        FONT_SIZE = Math.floor(CARD_SIZE * 0.7);
    }
    
    // Apply to memory grid if exists
    const grid = document.getElementById("memory");
    if (grid) {
        grid.style.gap = `${GRID_GAP}px`;
        grid.style.gridTemplateColumns = `repeat(4, ${CARD_SIZE}px)`;
        grid.style.gridTemplateRows = `repeat(3, ${CARD_SIZE}px)`;
    }
}

function shuffle(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

function initMemory(){
    calculateMemorySizes();
    const grid = document.getElementById("memory"); 
    if (!grid) {
        return;
    }
    
    grid.innerHTML = "";
    matches = 0;
    memFirst = null;
    lock = false;
    
    const shuffledEmojis = shuffle([...emojis]);
    
    shuffledEmojis.forEach(e => {
        const card = document.createElement("div");
        card.className = "card"; 
        card.dataset.emoji = e; 
        card.innerHTML = "❓";
        card.style.width = `${CARD_SIZE}px`;
        card.style.height = `${CARD_SIZE}px`;
        card.style.fontSize = `${FONT_SIZE}px`;
        
        // Add touch support for mobile
        card.addEventListener('click', () => memFlip(card));
        card.addEventListener('touchstart', (e) => {
            e.preventDefault();
            memFlip(card);
        }, { passive: false });
        
        grid.appendChild(card);
    });
}

function memFlip(card){
    if(lock || card === memFirst || card.classList.contains('matched')) {
        return;
    }
    
    card.innerHTML = card.dataset.emoji;
    card.classList.add('flipped');

    if(!memFirst){ 
        memFirst = card; 
    } else {
        lock = true;

        if(memFirst.dataset.emoji === card.dataset.emoji){
            matches++;

            memFirst.classList.add("matched");
            card.classList.add("matched");
            memFirst.classList.add("matched-effect");
            card.classList.add("matched-effect");

            // Floating emojis with responsive sizes
            if(memFirst.dataset.emoji === "💖") createIconFloat(3, "💖");
            if(memFirst.dataset.emoji === "🍫") createIconFloat(5, "🍫");
            if(memFirst.dataset.emoji === "📖") createIconFloat(5, "📖");
            if(memFirst.dataset.emoji === "🌙") createIconFloat(2, "🌙");
            if(memFirst.dataset.emoji === "🥭") createIconFloat(4, "🥭");
            if(memFirst.dataset.emoji === "🐧") createIconFloat(3, "🐧");

            memFirst = null;
            lock = false;

            if(matches === 6){ 
                setTimeout(() => {
                    const stage2 = document.getElementById("stage2");
                    const stage3 = document.getElementById("stage3");
                    
                    if (stage2 && stage3) {
                        stage2.classList.add("hidden");
                        stage3.classList.remove("hidden");
                    }
                }, 800);
            }

        } else {
            setTimeout(() => {
                memFirst.innerHTML = "❓";
                card.innerHTML = "❓";
                memFirst.classList.remove('flipped');
                card.classList.remove('flipped');
                memFirst = null;
                lock = false;
            }, 800);
        }
    }
}

function createIconFloat(num = 5, innerText = "🍫") {
    for(let i = 0; i < num; i++){
        const icon = document.createElement("div");
        icon.style.position = "fixed";
        icon.style.bottom = "0px";
        icon.style.left = Math.random() * (window.innerWidth - 50) + "px";
        
        // Responsive font size for floating icons
        const iconSize = Math.min(30, window.innerWidth * 0.05);
        icon.style.fontSize = `${iconSize}px`;
        
        icon.style.zIndex = 1000;
        icon.style.pointerEvents = "none";
        icon.innerText = innerText;
        icon.classList.add('floating-icon');
        document.body.appendChild(icon);

        const animTime = 2000 + Math.random() * 1000;
        const keyframes = [
            { 
                transform: `translateY(0px) rotate(0deg)`, 
                opacity: 1 
            },
            { 
                transform: `translateY(-${window.innerHeight}px) rotate(${Math.random() * 360}deg)`, 
                opacity: 0 
            }
        ];
        
        const animation = icon.animate(keyframes, { 
            duration: animTime, 
            easing: "cubic-bezier(0.2, 0, 0.8, 1)" 
        });

        animation.onfinish = () => icon.remove();
    }
}

// Add responsive CSS for memory game
function addMemoryStyles() {
    if (!document.getElementById('memory-styles')) {
        const style = document.createElement('style');
        style.id = 'memory-styles';
        style.textContent = `
            #memory {
                display: grid;
                margin: 0 auto;
                justify-content: center;
                transition: all 0.3s ease;
                max-width: 95vw;
            }
            
            .card {
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                transition: all 0.3s ease;
                user-select: none;
                border-radius: 10px;
                background: linear-gradient(145deg, #ffffff, #e6e6e6);
                box-shadow: 3px 3px 6px #d1d1d1, -3px -3px 6px #ffffff;
                border: 2px solid transparent;
                touch-action: manipulation;
                -webkit-tap-highlight-color: transparent;
            }
            
            .card:hover {
                transform: scale(1.05);
                border-color: #667eea;
                box-shadow: 4px 4px 10px #c1c1c1, -4px -4px 10px #ffffff;
            }
            
            .card.flipped {
                transform: rotateY(180deg);
                background: linear-gradient(145deg, #f0f0f0, #ffffff);
            }
            
            .card.matched {
                cursor: default;
                opacity: 0.7;
                background: linear-gradient(145deg, #d4edda, #c3e6cb);
                transform: scale(0.95);
            }
            
            .card.matched-effect {
                animation: pulse 0.5s ease-in-out;
            }
            
            .floating-icon {
                pointer-events: none !important;
            }
            
            @keyframes pulse {
                0% { transform: scale(1); }
                50% { transform: scale(1.15); }
                100% { transform: scale(1); }
            }
            
            /* Mobile touch optimizations */
            @media (hover: none) {
                .card:hover {
                    transform: none;
                }
                
                .card:active {
                    transform: scale(0.95);
                }
            }
            
            /* Landscape mode for mobile */
            @media (max-height: 500px) and (orientation: landscape) {
                #memory {
                    margin: 5px auto;
                    transform: scale(0.9);
                }
            }
            
            /* Very small phones */
            @media (max-width: 350px) {
                #memory {
                    gap: 4px !important;
                }
                
                .card {
                    border-radius: 6px;
                    border-width: 1px;
                }
            }
            
            /* Large screens */
            @media (min-width: 1200px) {
                #memory {
                    max-width: 600px;
                }
            }
        `;
        document.head.appendChild(style);
    }
}

// Handle window resize
let memoryResizeTimeout;
window.addEventListener('resize', () => {
    clearTimeout(memoryResizeTimeout);
    memoryResizeTimeout = setTimeout(() => {
        calculateMemorySizes();
        
        // Update existing cards if game is active
        const cards = document.querySelectorAll('#memory .card');
        if (cards.length > 0) {
            cards.forEach(card => {
                card.style.width = `${CARD_SIZE}px`;
                card.style.height = `${CARD_SIZE}px`;
                card.style.fontSize = `${FONT_SIZE}px`;
            });
        }
    }, 250);
});

// Orientation change handling
window.addEventListener('orientationchange', () => {
    setTimeout(() => {
        calculateMemorySizes();
        
        const cards = document.querySelectorAll('#memory .card');
        if (cards.length > 0) {
            cards.forEach(card => {
                card.style.width = `${CARD_SIZE}px`;
                card.style.height = `${CARD_SIZE}px`;
                card.style.fontSize = `${FONT_SIZE}px`;
            });
        }
    }, 300);
});

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    addMemoryStyles();
    calculateMemorySizes();
});

/* ===== CHOICE GAME ===== */
function wrong() { 
    showCuteModal("HAHHAHAH, try again lang. 😏");
}

/* ===== CUTE MODAL ===== */
function showCuteModal(message) {
    // Create or get modal elements
    let modal = document.getElementById('cute-modal');
    let overlay = document.getElementById('cute-modal-overlay');
    
    // Create modal if it doesn't exist
    if (!modal) {
        // Create overlay
        overlay = document.createElement('div');
        overlay.id = 'cute-modal-overlay';
        overlay.style.cssText = `
            position: fixed;
            top: 0; left: 0; right: 0; bottom: 0;
            background: rgba(255, 255, 255, 0.8);
            backdrop-filter: blur(4px);
            z-index: 999;
            display: none;
        `;
        
        // Create modal
        modal = document.createElement('div');
        modal.id = 'cute-modal';
        modal.style.cssText = `
            position: fixed;
            top: 50%; left: 50%;
            transform: translate(-50%, -50%);
            background: linear-gradient(135deg, #ffafbd, #ffc3a0);
            padding: 30px 40px;
            border-radius: 20px;
            box-shadow: 0 10px 30px rgba(255, 107, 129, 0.3);
            z-index: 1000;
            text-align: center;
            min-width: 250px;
            border: 3px solid white;
            animation: popIn 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
            display: none;
        `;
        
        // Add content structure
        modal.innerHTML = `
            <div style="margin-bottom: 15px;">
                <div style="
                    font-size: 40px;
                    margin-bottom: 10px;
                    animation: bounce 1s infinite alternate;
                ">🤔</div>
                <p style="
                    font-size: 18px;
                    color: #5a3d5c;
                    margin: 0;
                    font-weight: 500;
                "></p>
            </div>
            <button id="cute-modal-btn" style="
                background: white;
                color: #ff6b81;
                border: none;
                padding: 8px 25px;
                border-radius: 20px;
                font-size: 16px;
                cursor: pointer;
                font-weight: 600;
                transition: all 0.2s;
                box-shadow: 0 4px 10px rgba(255, 107, 129, 0.2);
            ">Got it!</button>
        `;
        
        // Add to page
        document.body.appendChild(overlay);
        document.body.appendChild(modal);
        
        // Add animations
        const style = document.createElement('style');
        style.textContent = `
            @keyframes popIn {
                0% {
                    opacity: 0;
                    transform: translate(-50%, -50%) scale(0.5);
                }
                100% {
                    opacity: 1;
                    transform: translate(-50%, -50%) scale(1);
                }
            }
            
            @keyframes bounce {
                0% {
                    transform: translateY(0px);
                }
                100% {
                    transform: translateY(-10px);
                }
            }
            
            @keyframes shake {
                0%, 100% { transform: translate(-50%, -50%) rotate(0deg); }
                25% { transform: translate(-50%, -50%) rotate(-5deg); }
                75% { transform: translate(-50%, -50%) rotate(5deg); }
            }
            
            #cute-modal-btn:hover {
                transform: translateY(-2px);
                box-shadow: 0 6px 15px rgba(255, 107, 129, 0.3);
            }
            
            #cute-modal-btn:active {
                transform: translateY(0px);
            }
        `;
        document.head.appendChild(style);
        
        // Close modal when button is clicked
        document.getElementById('cute-modal-btn').addEventListener('click', () => {
            modal.style.display = 'none';
            overlay.style.display = 'none';
        });
        
        // Also close when clicking overlay
        overlay.addEventListener('click', () => {
            modal.style.display = 'none';
            overlay.style.display = 'none';
        });
    }
    
    // Set message
    modal.querySelector('p').textContent = message;
    
    // Add slight shake effect for wrong answers
    modal.style.animation = 'popIn 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275), shake 0.5s ease-in-out';
    
    // Show modal
    modal.style.display = 'block';
    overlay.style.display = 'block';
    
    // Auto-hide after 3 seconds (optional)
    setTimeout(() => {
        if (modal.style.display === 'block') {
            modal.style.display = 'none';
            overlay.style.display = 'none';
        }
    }, 3000);
    
    // Focus button for keyboard accessibility
    setTimeout(() => {
        document.getElementById('cute-modal-btn').focus();
    }, 100);
}

// Also close with Escape key
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.getElementById('cute-modal')) {
        const modal = document.getElementById('cute-modal');
        const overlay = document.getElementById('cute-modal-overlay');
        if (modal.style.display === 'block') {
            modal.style.display = 'none';
            overlay.style.display = 'none';
        }
    }
});

function correct(){ stage3.classList.add("hidden"); stage4.classList.remove("hidden"); }

/* ===== BOOKS CATCH ===== */
let bookScore = 0;
const bookArea = document.getElementById("bookArea");

// Responsive settings
let BOOK_SIZE, BOOK_SPEED, DROP_INTERVAL;

function calculateResponsiveSettings() {
    const width = window.innerWidth;
    
    if (width <= 480) { // Mobile phones
        BOOK_SIZE = 30;
        BOOK_SPEED = 4;
        DROP_INTERVAL = 1000; // Slower on mobile
    } else if (width <= 768) { // Tablets
        BOOK_SIZE = 60;
        BOOK_SPEED = 5;
        DROP_INTERVAL = 900;
    } else { // Desktop
        BOOK_SIZE = 80;
        BOOK_SPEED = 5;
        DROP_INTERVAL = 800;
    }
}

function dropBook() {
    if (stage4.classList.contains("hidden")) return;
    
    // Calculate responsive settings
    calculateResponsiveSettings();
    
    const book = document.createElement("div");
    book.innerHTML = "📚";
    
    // Responsive positioning - make sure book stays in bounds
    const maxLeft = Math.max(0, bookArea.clientWidth - BOOK_SIZE);
    const leftPos = Math.random() * maxLeft;
    
    book.style.cssText = `
        position: absolute;
        left: ${leftPos}px;
        top: 0px;
        font-size: ${BOOK_SIZE}px;
        cursor: pointer;
        width: ${BOOK_SIZE}px;
        height: ${BOOK_SIZE}px;
        display: flex;
        align-items: center;
        justify-content: center;
        user-select: none;
        -webkit-tap-highlight-color: transparent;
        touch-action: manipulation;
        z-index: 10;
        will-change: transform, top;
    `;
    
    // Add both click and touch support
    book.addEventListener('click', catchBook);
    book.addEventListener('touchstart', function(e) {
        e.preventDefault();
        catchBook.call(this);
    }, { passive: false });
    
    bookArea.appendChild(book);

    let y = 0;
    const fall = setInterval(() => {
        if (!book.parentNode || stage4.classList.contains("hidden")) {
            clearInterval(fall);
            if (book.parentNode) book.remove();
            return;
        }
        
        y += BOOK_SPEED;
        book.style.top = y + "px";
        
        // Check if book reached bottom (responsive check)
        if (y >= bookArea.clientHeight - BOOK_SIZE) { 
            book.remove(); 
            clearInterval(fall); 
        }
    }, 30);
    
    function catchBook() {
        // Prevent double catching
        if (this._caught) return;
        this._caught = true;
        
        clearInterval(fall);
        
        bookScore++;
        const scoreElement = document.getElementById("score");
        if (scoreElement) {
            scoreElement.innerText = `${bookScore} / 20`;
            // Add score animation
            scoreElement.style.transform = 'scale(1.2)';
            setTimeout(() => {
                scoreElement.style.transform = 'scale(1)';
            }, 300);
        }
        
        // Catch animation
        this.style.transform = 'scale(1.3) rotate(15deg)';
        this.style.opacity = '0.7';
        this.style.transition = 'all 0.3s ease-out';
        
        // Remove after animation
        setTimeout(() => {
            if (this.parentNode) this.remove();
        }, 300);

        // Vibration feedback
        if (navigator.vibrate) {
            navigator.vibrate(20);
        }

        // Create floating hearts
        if (typeof createHearts === 'function') {
            createHearts(2);
        }
        
        // Check win condition
        if (bookScore >= 20) {
            clearInterval(bookInterval);
            
            // Victory celebration with more hearts
            if (typeof createHearts === 'function') {
                createHearts(10);
            }
            
            setTimeout(() => {
                if (stage4 && !stage4.classList.contains("hidden")) {
                    stage4.classList.add("hidden");
                    if (stage5) {
                        stage5.classList.remove("hidden");
                    }
                }
            }, 1000);
        }
    }
}

// Initialize responsive settings
calculateResponsiveSettings();

// Update settings on window resize
let resizeTimer;
window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
        calculateResponsiveSettings();
    }, 250);
});

// Start the game interval
let bookInterval = setInterval(dropBook, DROP_INTERVAL);

// Add responsive CSS for book area
const bookAreaStyle = document.createElement('style');
bookAreaStyle.textContent = `
    #bookArea {
        position: relative;
        width: 100%;
        height: 500px;
        overflow: hidden;
        border-radius: 12px;
        margin: 20px auto;
        touch-action: none;
    }
    
    /* Responsive adjustments */
    @media (max-width: 768px) {
        #bookArea {
            height: 300px;
            margin: 15px auto;
        }
    }
    
    @media (max-width: 480px) {
        #bookArea {
            height: 250px;
            margin: 10px auto;
            border-width: 2px;
        }
        
        #score {
            font-size: 1.5em !important;
            padding: 8px 16px !important;
        }
    }
    
    @media (max-height: 600px) {
        #bookArea {
            height: 200px;
        }
    }
    
    /* Landscape mode for mobile */
    @media (orientation: landscape) and (max-height: 500px) {
        #bookArea {
            height: 150px;
        }
    }
    
    /* Score display styling */
    #score {
        display: inline-block;
        padding: 10px 20px;
        background: linear-gradient(135deg, #667eea, #764ba2);
        color: white;
        border-radius: 25px;
        font-weight: bold;
        font-size: 1.8em;
        margin: 10px 0;
        transition: transform 0.3s;
        box-shadow: 0 4px 15px rgba(102, 126, 234, 0.3);
    }
`;
document.head.appendChild(bookAreaStyle);

/* ===== FLOATING HEARTS ===== */
const maxHearts=50;
function createHearts(num=1){
    const existing=document.querySelectorAll('.heart-bg').length;
    if(existing>=maxHearts) return;
    for(let i=0;i<num;i++){
        const heart=document.createElement('div'); heart.className='heart-bg';
        heart.style.left=Math.random()*window.innerWidth+'px';
        heart.style.width=heart.style.height=(10+Math.random()*20)+'px';
        document.body.appendChild(heart);
        heart.addEventListener('animationend',()=>heart.remove());
    }
}
setInterval(()=>createHearts(1),1200);

/* ===== VALENTINE ===== */
const noBtn=document.getElementById("noBtn");
noBtn.addEventListener("mouseenter",moveNo);
noBtn.addEventListener("click",moveNo);

function moveNo(){
    const parent=document.querySelector(".valentine-buttons");
    const maxX=parent.clientWidth-noBtn.offsetWidth;
    const maxY=parent.clientHeight-noBtn.offsetHeight;
    const x=Math.random()*maxX; 
    const y=Math.random()*maxY;
    noBtn.style.left=`${x}px`; 
    noBtn.style.top=`${y}px`;
}
function yes(){
    createHearts(15);
    document.getElementById("yesPopup").classList.remove("hidden");
}

function closePopup(){ 
    document.getElementById("yesPopup").classList.add("hidden");
}

/* ===== GUIDE DRAG ===== */
const guide = document.getElementById("guide");
let isDragging = false;
let offsetX = 0;
let offsetY = 0;

function clamp(value, min, max) {
    return Math.max(min, Math.min(value, max));
}

/* ===== DESKTOP ===== */
guide.addEventListener("mousedown", e => {
    isDragging = true;
    offsetX = e.clientX - guide.offsetLeft;
    offsetY = e.clientY - guide.offsetTop;
    guide.style.transition = "none";
});

document.addEventListener("mousemove", e => {
    if (!isDragging) return;

    const guideWidth  = guide.offsetWidth;
    const guideHeight = guide.offsetHeight;

    const maxX = window.innerWidth  - guideWidth;
    const maxY = window.innerHeight - guideHeight;

    let x = e.clientX - offsetX;
    let y = e.clientY - offsetY;

    x = clamp(x, 0, maxX);
    y = clamp(y, 0, maxY);

    guide.style.left = x + "px";
    guide.style.top  = y + "px";
});


document.addEventListener("mouseup", () => {
    isDragging = false;
    guide.style.transition = "all 0.3s ease";
});

/* ===== MOBILE ===== */
guide.addEventListener("touchstart", e => {
    isDragging = true;
    const touch = e.touches[0];
    offsetX = touch.clientX - guide.offsetLeft;
    offsetY = touch.clientY - guide.offsetTop;
    guide.style.transition = "none";
});

document.addEventListener("touchmove", e => {
    if (!isDragging) return;

    const touch = e.touches[0];

    const guideWidth  = guide.offsetWidth;
    const guideHeight = guide.offsetHeight;

    const maxX = window.innerWidth  - guideWidth;
    const maxY = window.innerHeight - guideHeight;

    let x = touch.clientX - offsetX;
    let y = touch.clientY - offsetY;

    x = clamp(x, 0, maxX);
    y = clamp(y, 0, maxY);

    guide.style.left = x + "px";
    guide.style.top  = y + "px";
});

document.addEventListener("touchend", () => {
    isDragging = false;
    guide.style.transition = "all 0.3s ease";
});


/* ===== INIT ===== */
initPuzzle();