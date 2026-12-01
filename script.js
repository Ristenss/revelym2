const snow = document.querySelector('.snow');
for (let i = 0; i < 2; i++) {
    const layer = document.createElement('div');
    layer.className = 'snow-layer';
    snow.append(layer);
}
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const heroGlobe = document.querySelector('.hero-globe');
const aboutGlobe = document.querySelector('.about-globe');
const hero = document.querySelector('.hero');
const about = document.querySelector('.about');
const aboutTrack = document.querySelector('.about-track');
const aboutScene = document.querySelector('.about-scene');
let revealRunway = 0;
let sceneOverflow = 0;
const travelingGlobe = heroGlobe.cloneNode(true);
travelingGlobe.setAttribute('aria-hidden', 'true');
travelingGlobe.className = 'traveling-globe';
document.body.append(travelingGlobe);
const globeOverlay = travelingGlobe.querySelector('.globe-overlay');
const textBlocks = [...document.querySelectorAll('.about-story h2, .about-story p, .about-product p')];
const revealLetters = [];
textBlocks.forEach((block) => {
    block.setAttribute('aria-label', block.textContent);
    const textNodes = [];
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) textNodes.push(walker.currentNode);
    textNodes.forEach((node) => {
        const fragment = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach((word) => {
            if (/^\s+$/.test(word)) {
                fragment.append(document.createTextNode(word));
                return;
            }
            const wrapper = document.createElement('span');
            wrapper.className = 'reveal-word';
            wrapper.setAttribute('aria-hidden', 'true');
            for (const character of word) {
                const letter = document.createElement('span');
                letter.className = 'reveal-letter';
                letter.textContent = character;
                wrapper.append(letter);
                revealLetters.push(letter);
            }
            fragment.append(wrapper);
        });
        node.replaceWith(fragment);
    });
});

let lastRevealProgress = -1;

function renderTextReveal() {
    const start = Math.max(0, aboutTrack.offsetTop - innerHeight * .78);
    const end = aboutTrack.offsetTop + revealRunway - 160;
    const progress = Math.max(0, Math.min(1, (scrollY - start) / Math.max(1, end - start)));
    const revealProgress = reducedMotion.matches ? 1 : progress;
    if (revealProgress === lastRevealProgress) return;
    const overlap = 12;
    const cursor = revealProgress * (revealLetters.length - 1 + overlap);
    revealLetters.forEach((letter, index) => {
        const local = Math.max(0, Math.min(1, (cursor - index) / overlap));
        const eased = 1 - Math.pow(1 - local, 3);
        letter.style.opacity = eased;
        letter.style.transform = `translate3d(0, ${(1 - eased) * .95}em, 0)`;
    });
    lastRevealProgress = revealProgress;
}

let startPosition;
let endPosition;
let transitionDistance;
let framePending = false;

function measureGlobeTransition() {
    document.documentElement.classList.toggle('has-globe-transition', !reducedMotion.matches);
    const sceneHeight = aboutScene.offsetHeight;
    sceneOverflow = Math.max(0, sceneHeight - innerHeight);
    revealRunway = Math.max(900, innerHeight * 1.4);
    about.style.setProperty('--about-scene-offset', '0px');
    aboutTrack.style.setProperty('--about-stage-height', `${Math.min(sceneHeight, innerHeight)}px`);
    aboutTrack.style.setProperty('--reveal-runway', `${revealRunway}px`);
    const start = heroGlobe.getBoundingClientRect();
    const end = aboutGlobe.getBoundingClientRect();
    const pinOffset = aboutTrack.offsetTop - (about.getBoundingClientRect().top + scrollY);
    startPosition = { x: start.left, y: start.top + scrollY, width: start.width, height: start.height };
    endPosition = { x: end.left, y: end.top + scrollY + pinOffset, width: end.width, height: end.height };
    transitionDistance = hero.offsetHeight * .7;
    renderGlobeTransition();
}

function renderGlobeTransition() {
    framePending = false;
    const pinnedProgress = Math.max(0, Math.min(1, (scrollY - aboutTrack.offsetTop) / Math.max(1, revealRunway)));
    about.style.setProperty('--about-scene-offset', `${-sceneOverflow * pinnedProgress}px`);
    renderTextReveal();
    const enabled = !reducedMotion.matches;
    document.documentElement.classList.toggle('has-globe-transition', enabled);
    if (!enabled) {
        travelingGlobe.hidden = true;
        aboutGlobe.style.visibility = '';
        return;
    }

    const progress = Math.max(0, Math.min(1, scrollY / transitionDistance));
    const eased = progress * progress * (3 - 2 * progress);
    const mix = (from, to) => from + (to - from) * eased;
    const complete = progress === 1;

    travelingGlobe.hidden = complete;
    aboutGlobe.style.visibility = complete ? 'visible' : 'hidden';
    travelingGlobe.style.width = `${startPosition.width}px`;
    travelingGlobe.style.height = `${startPosition.height}px`;
    travelingGlobe.style.transform = `translate3d(${mix(startPosition.x, endPosition.x)}px, ${mix(startPosition.y, endPosition.y) - scrollY}px, 0) scale(${mix(1, endPosition.width / startPosition.width)}, ${mix(1, endPosition.height / startPosition.height)})`;
    globeOverlay.style.opacity = 1 - eased;
}

addEventListener('scroll', () => {
    if (!framePending) {
        framePending = true;
        requestAnimationFrame(renderGlobeTransition);
    }
}, { passive: true });
addEventListener('resize', measureGlobeTransition);
reducedMotion.addEventListener('change', measureGlobeTransition);
measureGlobeTransition();
document.querySelectorAll('.card').forEach((card) => {
    function setOpen(open) {
        card.classList.toggle('is-open', open);
        card.setAttribute('aria-expanded', String(open));
    }

    card.addEventListener('pointerenter', (event) => {
        if (event.pointerType === 'mouse') setOpen(true);
    });
    card.addEventListener('pointerleave', (event) => {
        if (event.pointerType === 'mouse') setOpen(false);
    });
    card.addEventListener('click', (event) => {
        if (event.detail === 0 || !matchMedia('(hover: hover)').matches) {
            setOpen(!card.classList.contains('is-open'));
        }
    });
    card.addEventListener('blur', () => setOpen(false));
    card.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') setOpen(false);
    });
});
