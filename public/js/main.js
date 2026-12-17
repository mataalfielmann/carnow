
// Open search box 
let search = document.querySelector(".search-box")

document.querySelector(".search-icon").onclick = () => {
    search.classList.toggle("active")
    navLinks.classList.remove("menu-open")
    menu.classList.remove("move")
}

// Menu Open Close
let menu = document.querySelector(".menu-icon");
let navLinks = document.querySelector(".nav-links");

menu.onclick = () => {
    menu.classList.toggle("move")
    navLinks.classList.toggle("menu-open")
    search.classList.remove("active")
}

// On scroll
window.onscroll = () => {
    search.classList.remove("active")
    navLinks.classList.remove("menu-open")
    search.classList.remove("move")
}

//Header background change on scroll
let header = document.querySelector("header");

window.addEventListener("scroll", () => {
    header.classList.toggle("shadow", window.scrollY > 0)
})
// Faqs
const accordionItems = document.querySelectorAll(".accordion-item");

const toggleItem = (item) => {
    const accordionContent = item.querySelector(".accordion-content");

    if (item.classList.contains("accordion-open")) {
        accordionContent.removeAttribute("style");
        item.classList.remove("accordion-open");
    } else {
        accordionContent.style.height = accordionContent.scrollHeight + "px";
        item.classList.add("accordion-open");
    }
};

accordionItems.forEach((item) => {
    const accordionHeader = item.querySelector(".accordion-header");

    accordionHeader.addEventListener("click", () => {
        const openItem = document.querySelector(".accordion-open");

        toggleItem(item);

        if (openItem && openItem !== item) {
            toggleItem(openItem);
        }
    });
});


// ===== MODALS =====
const loginModal  = document.getElementById('loginModal');
const signupModal = document.getElementById('signupModal');

const openModal  = (modal) => modal.classList.add('active');
const closeModal = (modal) => modal.classList.remove('active');

// Open modals via nav buttons
document.querySelector('.login-btn').addEventListener('click', (e) => {
    // Only open if not logged in
    if (!e.currentTarget.querySelector('a') && !e.currentTarget.textContent.includes('Hi,')) {
        openModal(loginModal);
    }
});
document.querySelector('.sign-up-btn').addEventListener('click', (e) => {
    // Only open if not a logout button
    if (e.currentTarget.textContent.includes('Sign Up')) {
        openModal(signupModal);
    }
});

// Close buttons
document.getElementById('closeLogin').addEventListener('click', () => closeModal(loginModal));
document.getElementById('closeSignup').addEventListener('click', () => closeModal(signupModal));

// Switch between modals
document.getElementById('goToSignup').addEventListener('click', () => {
    closeModal(loginModal);
    openModal(signupModal);
});
document.getElementById('goToLogin').addEventListener('click', () => {
    closeModal(signupModal);
    openModal(loginModal);
});

// Close on overlay click (outside the card)
loginModal.addEventListener('click', (e) => { if (e.target === loginModal) closeModal(loginModal); });
signupModal.addEventListener('click', (e) => { if (e.target === signupModal) closeModal(signupModal); });

// Close on Escape key
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeModal(loginModal);
        closeModal(signupModal);
    }
});

// ===== AUTH FORMS =====
window.currentUser = null;
window.pendingCarBooking = null;

// Helper: show error inside the modal
function showModalError(formId, message) {
    const form = document.getElementById(formId);
    let err = form.querySelector('.modal-error');
    if (!err) {
        err = document.createElement('p');
        err.className = 'modal-error';
        form.prepend(err);
    }
    err.textContent = message;
}

function clearModalError(formId) {
    const err = document.getElementById(formId)?.querySelector('.modal-error');
    if (err) err.textContent = '';
}

// Update nav buttons when logged in
function setLoggedIn(user) {
    window.currentUser = user;
    const loginBtn = document.querySelector('.login-btn');
    const signUpBtn = document.querySelector('.sign-up-btn');
    
    if (user.role === 'admin') {
        loginBtn.style.display = 'block';
        loginBtn.innerHTML = `<a href="/admin" style="color: inherit; text-decoration: none; display: flex; align-items: center; gap: 4px;"><i class="bx bx-shield-quarter"></i> Admin</a>`;
        loginBtn.style.cursor = 'pointer';
    } else {
        loginBtn.style.display = 'block';
        loginBtn.innerHTML = `<a href="/profile" style="color: inherit; text-decoration: none; display: flex; align-items: center; gap: 5px;"><i class="bx bx-calendar-check"></i> My Bookings</a>`;
        loginBtn.style.cursor = 'pointer';
    }

    // Change Sign Up button to Logout
    signUpBtn.innerHTML = `<span style="display: flex; align-items: center; gap: 4px;"><i class="bx bx-log-out"></i> Logout</span>`;
    signUpBtn.style.cursor = 'pointer';
    signUpBtn.onclick = async (e) => {
        e.stopPropagation();
        try {
            await fetch('/api/auth/logout', { method: 'POST' });
            window.location.reload();
        } catch (err) {
            console.error('Logout failed:', err);
        }
    };
}

// Restore default buttons when logged out
function setLoggedOut() {
    window.currentUser = null;
    const loginBtn = document.querySelector('.login-btn');
    const signUpBtn = document.querySelector('.sign-up-btn');
    
    loginBtn.style.display = 'block';
    loginBtn.innerHTML = `<span>Login</span>`;
    loginBtn.style.cursor = 'pointer';
    loginBtn.onclick = () => openModal(loginModal);

    signUpBtn.innerHTML = `<span>Sign Up</span>`;
    signUpBtn.style.cursor = 'pointer';
    signUpBtn.onclick = () => openModal(signupModal);
}

// Check session on load
fetch('/api/auth/me')
    .then(r => r.json())
    .then(data => { 
        if (data.user) {
            setLoggedIn(data.user);
        } else {
            setLoggedOut();
            checkUrlLoginRequired();
        }
    })
    .catch(() => {
        setLoggedOut();
        checkUrlLoginRequired();
    });

function checkUrlLoginRequired() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('error') === 'unauthorized') {
        openModal(loginModal);
        showModalError('loginForm', 'Access restricted. Please log in with an authorized admin email (e.g. admin@carnow.com).');
    } else if (params.get('login') === 'required') {
        if (params.get('carId')) {
            window.pendingCarBooking = params.get('carId');
        }
        openModal(loginModal);
        showModalError('loginForm', 'Please log in or sign up to book a car.');
    }
}

// Login form submit
document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    clearModalError('loginForm');
    const [emailInput, passInput] = e.target.querySelectorAll('input[type="email"], input[type="password"]');
    const btn = e.target.querySelector('.modal-btn');

    btn.textContent = 'Logging in...';
    btn.disabled = true;

    try {
        const res  = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: emailInput.value, password: passInput.value })
        });
        const data = await res.json();

        if (!res.ok) {
            showModalError('loginForm', data.error);
        } else {
            closeModal(loginModal);
            setLoggedIn(data.user);
            e.target.reset();

            if (window.pendingCarBooking) {
                window.location.href = `/book?carId=${window.pendingCarBooking}`;
            } else if (data.user.role === 'admin') {
                window.location.href = '/admin';
            }
        }
    } catch {
        showModalError('loginForm', 'Something went wrong. Try again.');
    } finally {
        btn.textContent = 'Login';
        btn.disabled = false;
    }
});

// Sign Up form submit
document.getElementById('signupForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    clearModalError('signupForm');
    const inputs = e.target.querySelectorAll('input');
    const btn    = e.target.querySelector('.modal-btn');

    btn.textContent = 'Creating account...';
    btn.disabled = true;

    try {
        const res  = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name:            inputs[0].value,
                email:           inputs[1].value,
                password:        inputs[2].value,
                confirmPassword: inputs[3].value
            })
        });
        const data = await res.json();

        if (!res.ok) {
            showModalError('signupForm', data.error);
        } else {
            closeModal(signupModal);
            setLoggedIn(data.user);
            e.target.reset();

            if (window.pendingCarBooking) {
                window.location.href = `/book?carId=${window.pendingCarBooking}`;
            }
        }
    } catch {
        showModalError('signupForm', 'Something went wrong. Try again.');
    } finally {
        btn.textContent = 'Create Account';
        btn.disabled = false;
    }
});


// ===== RENT BUTTON CLICK HANDLER =====
window.handleRentClick = function(event, carId) {
    if (!window.currentUser) {
        event.preventDefault();
        window.pendingCarBooking = carId;
        openModal(loginModal);
        showModalError('loginForm', 'Please log in or create an account to book this car!');
    }
};

// ===== FETCH & RENDER RENTALS FROM DATABASE =====
async function loadHomeRentals() {
    const container = document.getElementById('rentalCardsContainer');
    if (!container) return;

    try {
        const response = await fetch('/api/rentals');
        const rentals = await response.json();

        if (!rentals.length) {
            container.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: var(--container-color);">No rental cars available at the moment.</p>';
            return;
        }

        container.innerHTML = rentals.map(car => `
            <div class="rental-box">
                <div class="rental-top">
                    <h4>${car.type || 'Car'}</h4>
                    <i class="bx bx-heart"></i>
                </div>
                <img src="${car.image}" alt="${car.title}" onerror="this.src='images/rental-1.png'">
                <h3>${car.title}</h3>
                <span><i class="bx bx-cog"></i> ${car.transmission}</span>
                <div class="rental-btn-wrapper">
                    <p class="price">$${car.price}<span>/day</span></p>
                    <a href="/book?carId=${car.id}" class="rental-btn" onclick="handleRentClick(event, ${car.id})"><i class="bx bx-key"></i> Rent Now</a>
                </div>
            </div>
        `).join('');
    } catch (err) {
        console.error('Failed to load rentals from DB:', err);
    }
}

// Call on load
loadHomeRentals();


// ===== CINEMATIC INTRO SPLASH SCREEN & LUXURY BRANDS BLITZ =====
(function initIntroSplash() {
    const splash = document.getElementById('introSplash');
    const skipBtn = document.getElementById('skipIntroBtn');
    const introCenter = document.getElementById('introCenter');
    const blitzOverlay = document.getElementById('brandsBlitzOverlay');
    const blitzWall = document.getElementById('brandsBlitzWall');
    const blitzStage = document.getElementById('brandsBlitzStage');
    if (!splash) return;

    const params = new URLSearchParams(window.location.search);
    const shouldSkipImmediately =
        params.get('login') === 'required' ||
        params.get('error') === 'unauthorized' ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (shouldSkipImmediately) {
        splash.remove();
        return;
    }

    document.body.classList.add('intro-lock');

    const LUXURY_BRANDS = [
        {
            name: 'Mercedes-Benz',
            svg: `<svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="27" stroke="#F8FAFC" stroke-width="2.6"/><path d="M32 7 L35.5 29.5 L54 45 L32 34.5 L10 45 L28.5 29.5 Z" fill="#F8FAFC"/></svg>`
        },
        {
            name: 'Mercedes-AMG',
            svg: `<svg viewBox="0 0 64 64" fill="none"><rect x="6" y="18" width="52" height="28" rx="6" stroke="#FF2E54" stroke-width="2.5"/><text x="32" y="38" text-anchor="middle" fill="#FFFFFF" font-size="16" font-weight="900" font-style="italic" font-family="Outfit,sans-serif">AMG</text></svg>`
        },
        {
            name: 'Porsche',
            svg: `<svg viewBox="0 0 64 64" fill="none"><path d="M14 10 H50 V34 C50 47 32 56 32 56 C32 56 14 47 14 34 Z" stroke="#D4AF37" stroke-width="2.8" fill="rgba(212,175,55,0.12)"/><path d="M14 26 H50 M32 10 V56" stroke="#E11D48" stroke-width="2"/></svg>`
        },
        {
            name: 'BMW M',
            svg: `<svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="26" stroke="#FFFFFF" stroke-width="2.6"/><circle cx="32" cy="32" r="18" stroke="#94A3B8" stroke-width="1.6"/><path d="M32 14 A18 18 0 0 1 50 32 H32 Z" fill="#38BDF8"/><path d="M14 32 A18 18 0 0 0 32 50 V32 Z" fill="#38BDF8"/></svg>`
        },
        {
            name: 'Audi Sport',
            svg: `<svg viewBox="0 0 84 40" fill="none"><circle cx="17" cy="20" r="11" stroke="#F8FAFC" stroke-width="2.4"/><circle cx="34" cy="20" r="11" stroke="#F8FAFC" stroke-width="2.4"/><circle cx="51" cy="20" r="11" stroke="#F8FAFC" stroke-width="2.4"/><circle cx="68" cy="20" r="11" stroke="#E11D48" stroke-width="2.6"/></svg>`
        },
        {
            name: 'Rolls-Royce',
            svg: `<svg viewBox="0 0 64 64" fill="none"><rect x="14" y="8" width="36" height="48" rx="4" stroke="#E2E8F0" stroke-width="2.4"/><text x="32" y="40" text-anchor="middle" fill="#F8FAFC" font-size="22" font-weight="800" font-family="Georgia,serif">RR</text></svg>`
        },
        {
            name: 'Ferrari',
            svg: `<svg viewBox="0 0 64 64" fill="none"><path d="M14 10 H50 V35 C50 48 32 56 32 56 C32 56 14 48 14 35 Z" fill="#FACC15" stroke="#E11D48" stroke-width="2.4"/><path d="M14 16 H50" stroke="#16A34A" stroke-width="4"/><text x="32" y="41" text-anchor="middle" fill="#0B132B" font-size="14" font-weight="900" font-family="Outfit,sans-serif">SF</text></svg>`
        },
        {
            name: 'Lamborghini',
            svg: `<svg viewBox="0 0 64 64" fill="none"><path d="M14 12 L32 6 L50 12 L48 40 L32 56 L16 40 Z" stroke="#D4AF37" stroke-width="2.8" fill="rgba(212,175,55,0.14)"/><path d="M24 38 L32 22 L40 38" stroke="#D4AF37" stroke-width="2.6" stroke-linecap="round"/></svg>`
        },
        {
            name: 'Bentley',
            svg: `<svg viewBox="0 0 84 48" fill="none"><path d="M6 16 L32 20 M10 24 L32 24 M16 32 L32 28 M78 16 L52 20 M74 24 L52 24 M68 32 L52 28" stroke="#E2E8F0" stroke-width="2.4" stroke-linecap="round"/><circle cx="42" cy="24" r="12" stroke="#F8FAFC" stroke-width="2.4"/><text x="42" y="29" text-anchor="middle" fill="#FFFFFF" font-size="14" font-weight="900">B</text></svg>`
        },
        {
            name: 'Bugatti',
            svg: `<svg viewBox="0 0 80 50" fill="none"><ellipse cx="40" cy="25" rx="33" ry="18" stroke="#FFFFFF" stroke-width="2.8" fill="#BE123C"/><text x="40" y="31" text-anchor="middle" fill="#FFFFFF" font-size="16" font-weight="900" font-family="Outfit,sans-serif">EB</text></svg>`
        },
        {
            name: 'McLaren',
            svg: `<svg viewBox="0 0 80 44" fill="none"><path d="M10 30 C26 12, 52 8, 72 16 C58 20, 42 26, 26 36 C38 26, 46 20, 10 30 Z" fill="#F97316"/></svg>`
        },
        {
            name: 'Aston Martin',
            svg: `<svg viewBox="0 0 84 46" fill="none"><path d="M6 16 H32 M10 23 H34 M16 30 H36 M78 16 H52 M74 23 H50 M68 30 H48" stroke="#E2E8F0" stroke-width="2.4" stroke-linecap="round"/><rect x="30" y="14" width="24" height="18" rx="4" stroke="#10B981" stroke-width="2.2"/></svg>`
        },
        {
            name: 'Maserati',
            svg: `<svg viewBox="0 0 64 64" fill="none"><path d="M32 10 V52 M20 18 V32 C20 38 44 38 44 32 V18 M16 42 H48" stroke="#38BDF8" stroke-width="2.8" stroke-linecap="round"/></svg>`
        },
        {
            name: 'Maybach',
            svg: `<svg viewBox="0 0 64 64" fill="none"><path d="M32 8 L54 24 L46 52 H18 L10 24 Z" stroke="#D4AF37" stroke-width="2.4"/><text x="32" y="38" text-anchor="middle" fill="#FDE68A" font-size="17" font-weight="800">MM</text></svg>`
        },
        {
            name: 'Nissan GT-R',
            svg: `<svg viewBox="0 0 64 64" fill="none"><rect x="12" y="10" width="40" height="44" rx="6" stroke="#E2E8F0" stroke-width="2.4"/><text x="32" y="32" text-anchor="middle" fill="#FFFFFF" font-size="14" font-weight="900">GT</text><text x="32" y="47" text-anchor="middle" fill="#FF2E54" font-size="15" font-weight="900">R</text></svg>`
        },
        {
            name: 'Jaguar',
            svg: `<svg viewBox="0 0 80 48" fill="none"><path d="M12 30 C28 14, 52 12, 68 20 C58 24, 42 28, 12 30 Z" fill="#CBD5E1"/><text x="40" y="42" text-anchor="middle" fill="#94A3B8" font-size="10" font-weight="800" letter-spacing="3">JAGUAR</text></svg>`
        },
        {
            name: 'Range Rover',
            svg: `<svg viewBox="0 0 80 48" fill="none"><path d="M12 30 L15 21 C17 17, 22 15, 28 15 L52 15 C58 15, 62 18, 66 23 L68 30 Z" fill="#CBD5E1"/><text x="40" y="42" text-anchor="middle" fill="#94A3B8" font-size="7" font-weight="800" letter-spacing="1.5">RANGE ROVER</text></svg>`
        },
        {
            name: 'Mansory',
            svg: '`<svg viewBox="0 0 80 48" fill="none"><path d="M10 30 C14 22, 24 17, 34 16 L48 16 C58 16, 66 21, 70 30 Z" fill="#CBD5E1"/><text x="40" y="42" text-anchor="middle" fill="#94A3B8" font-size="9" font-weight="800" letter-spacing="2.5">MANSORY</text></svg>`'
        },
    ];

    let finished = false;
    let blitzInterval = null;
    let blitzTimer = null;

    function finishIntro() {
        if (finished) return;
        finished = true;
        if (blitzInterval) clearInterval(blitzInterval);
        if (blitzTimer) clearTimeout(blitzTimer);
        splash.classList.add('is-leaving');
        document.body.classList.remove('intro-lock');
        setTimeout(() => {
            splash.remove();
        }, 780);
    }

    function runBrandsBlitz() {
        if (finished || !blitzOverlay || !blitzWall || !blitzStage) {
            finishIntro();
            return;
        }

        if (introCenter) introCenter.classList.add('is-hidden');

        // Populate mass logo grid in background (24 tiles cycling all brands)
        const wallTiles = [];
        for (let i = 0; i < 24; i++) {
            const brand = LUXURY_BRANDS[i % LUXURY_BRANDS.length];
            const tile = document.createElement('div');
            tile.className = 'blitz-wall-tile';
            tile.innerHTML = `${brand.svg}<span>${brand.name}</span>`;
            blitzWall.appendChild(tile);
            wallTiles.push(tile);
        }

        blitzOverlay.classList.add('active');

        let idx = 0;
        function showNextBrand() {
            const brand = LUXURY_BRANDS[idx % LUXURY_BRANDS.length];
            blitzStage.innerHTML = `
                <div class="blitz-stage-card">
                    ${brand.svg}
                    <div class="blitz-stage-name">${brand.name}</div>
                </div>
            `;

            // Rapidly flash multiple background brand tiles at once
            wallTiles.forEach(t => t.classList.remove('lit'));
            for (let k = 0; k < 5; k++) {
                const randTile = wallTiles[(idx * 3 + k * 5) % wallTiles.length];
                if (randTile) randTile.classList.add('lit');
            }
            idx++;
        }

        showNextBrand();
        blitzInterval = setInterval(showNextBrand, 85);
        blitzTimer = setTimeout(finishIntro, 1450);
    }

    // Main 5-second intro -> triggers rapid brand logos blitz -> lands on page
    const autoTimer = setTimeout(runBrandsBlitz, 5000);

    if (skipBtn) {
        skipBtn.addEventListener('click', () => {
            clearTimeout(autoTimer);
            finishIntro();
        });
    }
})();
