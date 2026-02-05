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

/* Start muted */
audio.volume = 0;

/* Unlock audio on first click */
document.addEventListener("click", () => {
    playSong(index);
}, { once: true });

/* ===== PLAY SONG ===== */
function playSong(i) {
    index = i; // Update the current index
    audio.src = audios[i];
    audio.currentTime = 0; // Reset position to start
    audio.play().catch(e => {});
    fadeIn();
    nextTriggered = false; // Reset when starting new song
}

/* ===== NEXT SONG FUNCTION ===== */
function nextSong() {
    index = (index + 1) % audios.length; // Move to next, loop back to 0
    playSong(index);
}

/* ===== TIMEUPDATE SAFEGUARD ===== */
let nextTriggered = false;
let lastNextCallTime = 0; // Track when we last called nextSong

function safeNextSong() {
    const now = Date.now();
    // Prevent multiple calls within 500ms
    if (now - lastNextCallTime > 500) {
        lastNextCallTime = now;
        nextSong(); // THIS WAS MISSING!
    }
}

audio.addEventListener("timeupdate", () => {
    // Only check if we have a valid duration
    if (audio.duration && audio.duration > 0) {
        // More reliable check: when we're within 0.5s of the end AND playback has actually progressed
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

// Reset flag when seeking manually
audio.addEventListener("seeking", () => {
    nextTriggered = false;
});

// Also reset when pausing
audio.addEventListener("pause", () => {
    nextTriggered = false;
});

/* ===== CROSSFADE FUNCTIONS ===== */
function fadeIn() {
    audio.volume = 0;
    const fadeInInterval = setInterval(() => {
        if (audio.volume < maxVolume) {
            audio.volume = Math.min(audio.volume + fadeStep, maxVolume);
        } else {
            clearInterval(fadeInInterval);
        }
    }, fadeInterval);
}

function fadeOut(callback) {
    const fadeOutInterval = setInterval(() => {
        if (audio.volume > fadeStep) {
            audio.volume = Math.max(audio.volume - fadeStep, 0);
        } else {
            audio.volume = 0;
            clearInterval(fadeOutInterval);
            if (callback) callback();
        }
    }, fadeInterval);
}

// Optional: Add a manual next button for testing
document.addEventListener('keydown', (e) => {
    if (e.key === 'n' || e.key === 'N') {
        nextSong();
    }
});

/* ===== PUZZLE LOGIC ===== */
const puzzle=document.getElementById("puzzle"); 
let positions=[], first=null;
function shuffle(arr){ return arr.sort(()=>Math.random()-0.5); }

function initPuzzle(){
    positions=shuffle([...Array(9).keys()]); 
    puzzle.innerHTML="";
    positions.forEach(pos=>{
        const piece=document.createElement("div");
        piece.className="piece";
        piece.style.backgroundPosition=`${-(pos%3)*100}px ${-Math.floor(pos/3)*100}px`;
        piece.dataset.pos=pos; 
        piece.onclick=()=>swap(piece);
        puzzle.appendChild(piece);
    });
}

function swap(piece){
    if(!first){ first=piece; piece.style.opacity=.5; }
    else{
        const temp=first.style.backgroundPosition;
        first.style.backgroundPosition=piece.style.backgroundPosition;
        piece.style.backgroundPosition=temp;
        first.style.opacity=1; first=null;
        checkSolved();
    }
}

function checkSolved(){
    const pieces=[...document.querySelectorAll(".piece")];
    const solved=pieces.every((p,i)=>p.style.backgroundPosition===`${-(i%3)*100}px ${-Math.floor(i/3)*100}px`);
    if(solved){setTimeout(()=>{stage1.classList.add("hidden"); initMemory(); stage2.classList.remove("hidden");},500);}
}

/* ===== MEMORY MATCH ===== */
const emojis = ["🌙","🥭","📖","💖","🐧","🐧","🌙","🥭","📖","💖","🍫","🍫"];
let memFirst = null, lock = false, matches = 0;

// Add the missing shuffle function
function shuffle(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

function initMemory(){
    const grid = document.getElementById("memory"); 
    if (!grid) {
        return;
    }
    
    grid.innerHTML = "";
    matches = 0; // Reset matches counter
    memFirst = null; // Reset first card
    lock = false; // Reset lock
    
    // Create shuffled cards
    const shuffledEmojis = shuffle([...emojis]); // Create a copy before shuffling
    
    shuffledEmojis.forEach(e => {
        const card = document.createElement("div");
        card.className = "card"; 
        card.dataset.emoji = e; 
        card.innerHTML = "❓";
        card.onclick = () => memFlip(card); 
        grid.appendChild(card);
    });
}

function memFlip(card){
    if(lock || 
       card === memFirst || 
       card.classList.contains('matched')) {
        return; // Prevent clicking matched cards or during lock
    }
    
    card.innerHTML = card.dataset.emoji;
    card.classList.add('flipped');

    if(!memFirst){ 
        // first card clicked
        memFirst = card; 
    } else {
        // second card clicked
        lock = true;

        if(memFirst.dataset.emoji === card.dataset.emoji){
            // MATCH 💖
            matches++;

            // Mark cards as matched
            memFirst.classList.add("matched");
            card.classList.add("matched");
            
            // Add matched effect
            memFirst.classList.add("matched-effect");
            card.classList.add("matched-effect");

            // Optional: floating emojis
            if(memFirst.dataset.emoji === "💖") createIconFloat(3, "💖");
            if(memFirst.dataset.emoji === "🍫") createIconFloat(5, "🍫");
            if(memFirst.dataset.emoji === "📖") createIconFloat(5, "📖");
            if(memFirst.dataset.emoji === "🌙") createIconFloat(2, "🌙");
            if(memFirst.dataset.emoji === "🥭") createIconFloat(4, "🥭");
            if(memFirst.dataset.emoji === "🐧") createIconFloat(3, "🐧");

            // Reset for next pair
            memFirst = null;
            lock = false;

            // Check if all pairs are matched (6 pairs total)
            if(matches === 6){ 
                setTimeout(() => {
                    // Make sure stage elements exist
                    const stage2 = document.getElementById("stage2");
                    const stage3 = document.getElementById("stage3");
                    
                    if (stage2 && stage3) {
                        stage2.classList.add("hidden");
                        stage3.classList.remove("hidden");
                    } else {
                    }
                }, 800);
            }

        } else {
            // NOT A MATCH ❌ → flip back after short delay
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
        icon.style.bottom = "0px"; // Start from bottom
        icon.style.left = Math.random() * (window.innerWidth - 50) + "px"; // Keep within view
        icon.style.fontSize = (20 + Math.random() * 20) + "px";
        icon.style.zIndex = 1000;
        icon.style.pointerEvents = "none"; // So they don't interfere with clicks
        icon.innerText = innerText;
        icon.classList.add('floating-icon');
        document.body.appendChild(icon);

        // Animate up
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

        // Remove after animation
        animation.onfinish = () => icon.remove();
    }
}

// Add CSS for better card handling
function addMemoryStyles() {
    if (!document.getElementById('memory-styles')) {
        const style = document.createElement('style');
        style.id = 'memory-styles';
        style.textContent = `
            .card {
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                transition: transform 0.3s;
                font-size: 2em;
                user-select: none;
            }
            .card.flipped {
                transform: rotateY(180deg);
            }
            .card.matched {
                cursor: default;
                opacity: 0.7;
            }
            .card.matched-effect {
                animation: pulse 0.5s;
            }
            .floating-icon {
                pointer-events: none !important;
            }
            @keyframes pulse {
                0% { transform: scale(1); }
                50% { transform: scale(1.2); }
                100% { transform: scale(1); }
            }
            #memory {
                display: grid;
                grid-template-columns: repeat(4, 1fr);
                gap: 10px;
                max-width: 500px;
                margin: 0 auto;
            }
        `;
        document.head.appendChild(style);
    }
}

// Initialize when page loads
document.addEventListener('DOMContentLoaded', () => {
    addMemoryStyles();
    // Don't auto-init, wait for button click or manual call
    // initMemory(); // Call this when you want to start the game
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
let bookScore=0;
const bookArea=document.getElementById("bookArea");

function dropBook(){
    if(stage4.classList.contains("hidden")) return;
    const book=document.createElement("div");
    book.innerHTML="📚";
    book.style.position="absolute";
    book.style.left=Math.random()*(bookArea.clientWidth-40)+"px";
    book.style.top="0px";
    book.style.fontSize="36px";
    book.style.cursor="pointer";
    bookArea.appendChild(book);

    book.onclick=()=>{
        bookScore++;
        document.getElementById("score").innerText=`${bookScore} / 20`;
        book.remove();

        if (navigator.vibrate) {
            navigator.vibrate(30);
        }

        createHearts(2);
        if(bookScore>=20){
            clearInterval(bookInterval);
            stage4.classList.add("hidden");
            stage5.classList.remove("hidden");
        }
    };

    let y=0;
    const fall=setInterval(()=>{
        y+=5;
        book.style.top=y+"px";
        if(y>=bookArea.clientHeight-40){ book.remove(); clearInterval(fall); }
    },30);
}
let bookInterval = setInterval(dropBook,800);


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

function closePopup(){ document.getElementById("yesPopup").classList.add("hidden"); }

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