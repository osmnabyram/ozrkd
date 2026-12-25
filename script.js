// "Yok git"e her basışta sırayla çıkan yazılar. Bitince başa döner, "Affettim" denene kadar.
const messages = [
    "Emin misin",
    "Eminsin yani",
    "He baya baya eminsin yani",
    "Sanki bi elin kaydı ama",
    "Yanlış basmış olabilir misin",
    "Hani bi ihtimal",
    "Bence hâlâ yanlış olmuş gibi ama",
    ":(",
    ":((",
    ":(((("
];

const question = document.getElementById("soru");
const letter = document.getElementById("mektup");
const yesButton = question.querySelector(".yes-button");
const noButton = question.querySelector(".no-button");
const scene = document.querySelector(".sahne");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const MARGIN = 14;
let noCount = 0;

const part = Object.fromEntries([...document.querySelectorAll("#donus, #donus [id]")].map(el => [el.id, el]));
const clamp = v => Math.min(1, Math.max(0, v));

// Tavşanı kendi ekseninde (x = 236) döndürür. p = 0 sırtı dönük, p = 1 yüzü dönük, hafif ayıya bakar.
// Her parça bir silindirin üstündeymiş gibi sinüsle kayar, kosinüsle daralır.
function drawTurn(p) {
    const angle = (160 * p - 180) * Math.PI / 180;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    const onSurface = (id, cx, radius, minWidth = 0) => {
        const a = angle + Math.asin((cx - 236) / radius);
        const width = Math.cos(a) > -0.1 ? Math.max(Math.cos(a), minWidth) : 0;
        part[id].setAttribute("transform", `translate(${236 + radius * Math.sin(a)} 0) scale(${width} 1) translate(${-cx} 0)`);
    };
    onSurface("goz-1", 223, 31);
    onSurface("goz-2", 249, 31);
    onSurface("yanak-1", 215, 31);
    onSurface("yanak-2", 257, 31);
    onSurface("patiler", 236, 47);
    onSurface("burun", 236, 34, 0.4);
    part["burun-cikinti"].setAttribute("transform", `translate(${23 * sin} 0)`);

    const tail = `translate(${-53 * sin} 0)`;
    part["kuyruk-arka"].setAttribute("transform", tail);
    part["kuyruk-on"].setAttribute("transform", tail);
    part["kuyruk-on"].setAttribute("opacity", clamp(0.5 - cos * 5));

    for (const [n, side] of [[1, -1], [2, 1]]) {
        const base = 236 + side * 6.5;
        part[`kulak-${n}`].setAttribute("transform",
            `translate(${236 + side * 6.5 * cos} 150) rotate(${-side * 16 * (1 - cos)}) scale(${0.6 + 0.4 * Math.abs(cos)} ${0.74 + 0.26 * p}) translate(${-base} -150)`);
        const inner = 236 + side * 15;
        part[`ic-${n}`].setAttribute("transform", `translate(${inner} 0) scale(${clamp(cos)} 1) translate(${-inner} 0)`);
        part[`ayak-${n}`].setAttribute("transform", `translate(${side * 22 * (cos - 1) + 16 * sin} ${-4 * (1 - cos)})`);
        part[`ayak-${n}`].setAttribute("opacity", clamp((cos + 0.35) / 0.35));
    }
}

// Üç küçük sekişle, hafif bir yay çizerek döner.
function playTurn() {
    const HOPS = 3;
    const DELAY = 2400;
    const DURATION = 1900;
    const start = performance.now() + DELAY;
    requestAnimationFrame(function frame(now) {
        const t = clamp((now - start) / DURATION);
        const hop = Math.min(Math.floor(t * HOPS), HOPS - 1);
        const u = t * HOPS - hop;
        const air = clamp((u - 0.15) / 0.7);
        const p = (hop + (1 - Math.cos(Math.PI * air)) / 2) / HOPS;
        const squash = 0.06 * (Math.sin(Math.PI * clamp(u / 0.15)) + Math.sin(Math.PI * clamp((u - 0.85) / 0.15)));
        drawTurn(p);
        part.donus.setAttribute("transform",
            `translate(${236 + 14 * Math.sin(Math.PI * p)} ${263 - 11 * Math.sin(Math.PI * air)}) scale(${1 + squash} ${1 - squash}) translate(-236 -263)`);
        if (t < 1) requestAnimationFrame(frame);
    });
}

drawTurn(0);

function openLetter() {
    const before = scene.getScreenCTM();
    document.body.dataset.durum = "affetti";
    document.querySelector('meta[name="theme-color"]').content = "#cb8d4a";
    question.hidden = true;
    letter.hidden = false;
    letter.querySelector("h1").focus({ preventScroll: true });
    scrollTo(0, 0);
    if (reducedMotion.matches) {
        drawTurn(1);
        return;
    }
    playTurn();
    // Sahne yeni boyuna zıplamasın, eski yerinden yumuşakça geçsin.
    const after = scene.getScreenCTM();
    const box = scene.getBoundingClientRect();
    const scale = before.a / after.a;
    const x = before.e - box.left - scale * (after.e - box.left);
    const y = before.f - box.top - scale * (after.f - box.top);
    scene.animate(
        [{ transformOrigin: "0 0", transform: `translate(${x}px, ${y}px) scale(${scale})` }, { transformOrigin: "0 0", transform: "none" }],
        { duration: 800, easing: "ease-in-out" }
    );
}

function overlaps(x, y, w, h, r) {
    return x < r.right + MARGIN && x + w > r.left - MARGIN && y < r.bottom + MARGIN && y + h > r.top - MARGIN;
}

// Ekranın içinde, yazıların, "Affettim"in ve hayvanların üstüne binmeyen, eskisinden belirgin uzakta rastgele bir nokta seçer.
function findSpot(from) {
    const w = noButton.offsetWidth;
    const h = noButton.offsetHeight;
    const maxX = Math.max(MARGIN, document.documentElement.clientWidth - w - MARGIN);
    const maxY = Math.max(MARGIN, innerHeight - h - MARGIN);
    const taken = [...document.querySelectorAll("#soru :is(h1, p, .yes-button), .kafa, .govde")].map(el => el.getBoundingClientRect());
    const farEnough = Math.hypot(innerWidth, innerHeight) * 0.25;
    let best = { x: MARGIN, y: maxY, distance: -1 };
    for (let i = 0; i < 600; i++) {
        const x = MARGIN + Math.random() * (maxX - MARGIN);
        const y = MARGIN + Math.random() * (maxY - MARGIN);
        const distance = Math.hypot(x - from.left, y - from.top);
        if (distance <= best.distance || taken.some(r => overlaps(x, y, w, h, r))) continue;
        best = { x, y, distance };
        if (distance > farEnough) break;
    }
    return best;
}

function moveNo(from) {
    const { x, y } = findSpot(from);
    const target = `translate(${x}px, ${y}px)`;
    noButton.style.transform = target;
    if (reducedMotion.matches) return;
    noButton.animate(
        [{ transform: `translate(${from.left}px, ${from.top}px)` }, { transform: target }],
        { duration: 480, easing: "cubic-bezier(.2,.9,.3,1)" }
    );
}

noButton.addEventListener("click", () => {
    const from = noButton.getBoundingClientRect();
    noButton.textContent = messages[noCount % messages.length];
    noCount++;
    const root = document.documentElement.style;
    root.setProperty("--dusuk", Math.min(noCount / 8, 1));
    root.setProperty("--buyu", Math.min(1.2 ** noCount, 20));
    noButton.classList.add("kacti");
    moveNo(from);
});

// Safari'nin adres çubuğu açılıp kapanınca sadece yükseklik değişir, buton hâlâ ekrandaysa yerinde kalır.
let lastWidth = innerWidth;
addEventListener("resize", () => {
    const from = noButton.getBoundingClientRect();
    const sameWidth = innerWidth === lastWidth;
    lastWidth = innerWidth;
    if (!noCount || question.hidden || (sameWidth && from.bottom <= innerHeight)) return;
    moveNo(from);
});

yesButton.addEventListener("click", openLetter);
