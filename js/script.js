const firebaseConfig = {
    apiKey: "AIzaSyAdj9--YZ2PbeWJwAJEikfiv_VFY7IrEyc",
    authDomain: "rick-46516.firebaseapp.com",
    databaseURL: "https://rick-46516-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "rick-46516",
    storageBucket: "rick-46516.firebasestorage.app",
    messagingSenderId: "364967638459",
    appId: "1:364967638459:web:e8ebf1933670860b16009e",
    measurementId: "G-BS0KBQ20NG"
};

if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const db = firebase.database();
const auth = firebase.auth();

const ADMIN_ACTIVATION_CODE = "ADMIN-RICK-2026";
const strongPasswordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

const DEFAULT_CONCERTS = {
    default_ukg: {
        title: "Rick Astley — Усть-Каменогорск (15 ноября 2026)",
        price: 12000,
        layout: "standard",
        rows: 4,
        cols: 8,
        totalTickets: 32
    },
    default_ast: {
        title: "Rick Astley — Астана (18 ноября 2026)",
        price: 15000,
        layout: "amphitheater",
        rows: 5,
        cols: 8,
        totalTickets: 40
    },
    default_alm: {
        title: "Rick Astley — Алматы (21 ноября 2026)",
        price: 18000,
        layout: "club",
        rows: 5,
        cols: 8,
        totalTickets: 40
    }
};

function emailToKey(email) {
    return email.trim().toLowerCase().replace(/[.#$\[\]\/]/g, '_');
}

function waitForAuthUser() {
    return new Promise((resolve) => {
        const unsubscribe = auth.onAuthStateChanged((user) => {
            unsubscribe();
            resolve(user);
        });
    });
}

async function getCryptoKey() {
    const rawKey = new TextEncoder().encode("RickConcertSecretKey2026!32Byte!");
    return crypto.subtle.importKey(
        "raw",
        rawKey.slice(0, 32),
        { name: "AES-GCM" },
        false,
        ["encrypt", "decrypt"]
    );
}

async function encryptText(plainText) {
    const key = await getCryptoKey();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(plainText);
    const cipherBuffer = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoded);
    return {
        cipher: Array.from(new Uint8Array(cipherBuffer), b => b.toString(16).padStart(2, '0')).join(''),
        iv: Array.from(iv, b => b.toString(16).padStart(2, '0')).join(''),
        mode: "AES-GCM"
    };
}

async function performLogout() {
    try {
        await auth.signOut();
    } catch (e) {
        console.warn(e);
    }
    localStorage.removeItem('activeUserEmail');
    window.location.href = 'login.html';
}
function ensureToastContainer() {
    let container = document.getElementById('toastContainer');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toastContainer';
        container.className = 'toast-container';
        container.setAttribute('aria-live', 'polite');
        document.body.appendChild(container);
    }
    return container;
}

function showToast(message, type = 'info') {
    const container = ensureToastContainer();
    const toast = document.createElement('div');
    toast.className = `toast-item toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 4000);
}

function ensureLoader(anchorEl, text = 'Загрузка данных...') {
    if (!anchorEl) return null;
    let loader = anchorEl.parentElement?.querySelector('.app-loader');
    if (!loader) {
        loader = document.createElement('div');
        loader.className = 'app-loader';
        loader.innerHTML = `<span class="spinner" aria-hidden="true"></span><span class="loader-text">${text}</span>`;
        anchorEl.parentElement?.insertBefore(loader, anchorEl);
    }
    return loader;
}

function setLoadingState(loaderEl, isLoading, text = 'Загрузка данных...') {
    if (!loaderEl) return;
    const textEl = loaderEl.querySelector('.loader-text');
    if (textEl) textEl.textContent = text;
    loaderEl.classList.toggle('active', Boolean(isLoading));
}

// REST API через Fetch API (GET и POST) с async/await и обработкой ошибок сети
const REST_BASE_URL = 'https://jsonplaceholder.typicode.com';

async function restApiGet(endpoint = '/posts?_limit=3') {
    if (!navigator.onLine) {
        throw new Error('Нет подключения к интернету');
    }
    const res = await fetch(`${REST_BASE_URL}${endpoint}`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' }
    });
    if (!res.ok) {
        throw new Error(`Ошибка сервера (HTTP ${res.status})`);
    }
    return await res.json();
}

async function restApiPost(payload, endpoint = '/posts') {
    if (!navigator.onLine) {
        throw new Error('Нет подключения к интернету');
    }
    const res = await fetch(`${REST_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json; charset=UTF-8',
            'Accept': 'application/json'
        },
        body: JSON.stringify(payload)
    });
    if (!res.ok) {
        throw new Error(`Ошибка отправки данных (HTTP ${res.status})`);
    }
    return await res.json();
}
function renderNavigation(isLoggedIn) {
    const nav = document.querySelector('#mobileMenu nav');
    if (!nav) return;

    const currentPage = window.location.pathname.split('/').pop() || 'index.html';

    if (isLoggedIn) {
        nav.innerHTML = `
            <a href="index.html" class="${currentPage === 'index.html' ? 'active-link' : ''}">Главная</a>
            <a href="prices.html" class="${currentPage === 'prices.html' ? 'active-link' : ''}">Цены и концерты</a>
            <a href="account.html" class="${currentPage === 'account.html' ? 'active-link' : ''}">Мой аккаунт</a>
            <button type="button" class="menu-logout-btn" id="menuLogoutBtn">Выйти из аккаунта</button>
        `;
        document.getElementById('menuLogoutBtn')?.addEventListener('click', performLogout);
    } else {
        nav.innerHTML = `
            <a href="index.html" class="${currentPage === 'index.html' ? 'active-link' : ''}">Главная</a>
            <a href="prices.html" class="${currentPage === 'prices.html' ? 'active-link' : ''}">Цены и концерты</a>
            <a href="register.html" class="${currentPage === 'register.html' ? 'active-link' : ''}">Регистрация</a>
            <a href="login.html" class="${currentPage === 'login.html' ? 'active-link' : ''}">Вход</a>
        `;
    }

    const heroActions = document.getElementById('heroActions');
    if (heroActions) {
        if (isLoggedIn) {
            heroActions.innerHTML = `
                <a href="prices.html" class="btn-primary">Смотреть цены и фильтры</a>
                <a href="account.html" class="btn-secondary">Мой аккаунт</a>
            `;
        } else {
            heroActions.innerHTML = `
                <a href="prices.html" class="btn-primary">Смотреть цены и фильтры</a>
                <a href="register.html" class="btn-secondary">Регистрация</a>
                <a href="login.html" class="btn-secondary">Войти</a>
            `;
        }
    }
}

/**
 * Загружает или инициализирует билеты для концерта и отрисовывает интерактивную схему зала
 */
async function mountHallSelector({ containerEl, concertId, concertMeta, onSelectionChange }) {
    if (!containerEl) return { getSelectedSeats: () => [], reload: () => {} };

    const selectedMap = new Map(); // ticketKey -> seatObj

    async function loadAndRender() {
        containerEl.innerHTML = `<p style="color:#475569; padding:10px 0;">Загрузка схемы зала...</p>`;
        selectedMap.clear();
        onSelectionChange([]);

        const snap = await db.ref('tickets').orderByChild('concertId').equalTo(concertId).once('value');
        let ticketsObj = snap.val() || {};

        // Если для дефолтного концерта ещё нет записей в БД — создаём их автоматически
        if (Object.keys(ticketsObj).length === 0 && DEFAULT_CONCERTS[concertId]) {
            const cfg = DEFAULT_CONCERTS[concertId];
            const updates = {};
            let num = 1;
            for (let r = 1; r <= cfg.rows; r++) {
                for (let c = 1; c <= cfg.cols; c++) {
                    if (num > cfg.totalTickets) break;
                    const newKey = db.ref('tickets').push().key;
                    updates[newKey] = {
                        concertId,
                        row: r,
                        col: c,
                        seatNumber: num,
                        price: cfg.price,
                        status: 'available'
                    };
                    num++;
                }
            }
            await db.ref('tickets').update(updates);
            ticketsObj = updates;
        }

        const now = Date.now();
        const expiredUpdates = {};
        const seats = Object.entries(ticketsObj).map(([key, t]) => {
            let status = t.status || 'available';
            // Авто-снятие просроченной 15-минутной брони
            if (status === 'reserved' && t.reservedUntil && t.reservedUntil < now) {
                status = 'available';
                expiredUpdates[`${key}/status`] = 'available';
                expiredUpdates[`${key}/reservedUntil`] = null;
                expiredUpdates[`${key}/reservedBy`] = null;
            }
            return {
                key,
                seatNumber: Number(t.seatNumber || 1),
                row: Number(t.row || 0),
                col: Number(t.col || 0),
                price: Number(t.price || concertMeta.price || 15000),
                status
            };
        }).sort((a, b) => a.seatNumber - b.seatNumber);

        if (Object.keys(expiredUpdates).length > 0) {
            db.ref('tickets').update(expiredUpdates).catch(() => {});
        }

        const cols = Number(concertMeta.cols) || 8;
        const layout = concertMeta.layout || 'standard';

        // Группируем по рядам
        const rowsMap = new Map();
        seats.forEach((seat, idx) => {
            const r = seat.row > 0 ? seat.row : Math.floor(idx / cols) + 1;
            seat.computedRow = r;
            if (!rowsMap.has(r)) rowsMap.set(r, []);
            rowsMap.get(r).push(seat);
        });

        const wrapper = document.createElement('div');
        wrapper.className = `hall-wrapper hall-layout-${layout}`;
        wrapper.innerHTML = `
            <div class="hall-stage">Сцена</div>
            <div class="hall-legend">
                <span class="legend-item"><i class="legend-dot seat-available"></i> Свободно</span>
                <span class="legend-item"><i class="legend-dot seat-reserved"></i> Бронь</span>
                <span class="legend-item"><i class="legend-dot seat-sold"></i> Куплено</span>
                <span class="legend-item"><i class="legend-dot seat-selected"></i> Выбрано</span>
            </div>
            <div class="hall-rows"></div>
        `;

        const rowsContainer = wrapper.querySelector('.hall-rows');

        rowsMap.forEach((rowSeats, rowNum) => {
            const rowEl = document.createElement('div');
            rowEl.className = 'hall-row';

            const labelEl = document.createElement('span');
            labelEl.className = 'hall-row-label';
            labelEl.textContent = `Ряд ${rowNum}`;
            rowEl.appendChild(labelEl);

            const seatsBox = document.createElement('div');
            seatsBox.className = 'hall-seats';

            const midIndex = Math.floor(rowSeats.length / 2);

            rowSeats.forEach((seat, index) => {
                if (layout === 'club' && index === midIndex) {
                    const aisle = document.createElement('span');
                    aisle.className = 'hall-aisle';
                    seatsBox.appendChild(aisle);
                }

                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = `seat-btn seat-${seat.status}`;
                btn.textContent = seat.seatNumber;

                const statusText = seat.status === 'available'
                    ? 'Свободно'
                    : seat.status === 'reserved'
                        ? 'Забронировано'
                        : 'Куплено';
                btn.title = `Ряд ${rowNum}, Место №${seat.seatNumber} — ${seat.price.toLocaleString()} ₸ (${statusText})`;

                if (seat.status !== 'available') {
                    btn.disabled = true;
                } else {
                    btn.addEventListener('click', () => {
                        if (selectedMap.has(seat.key)) {
                            selectedMap.delete(seat.key);
                            btn.classList.remove('seat-selected');
                            btn.classList.add('seat-available');
                        } else {
                            selectedMap.set(seat.key, seat);
                            btn.classList.remove('seat-available');
                            btn.classList.add('seat-selected');
                        }
                        onSelectionChange(Array.from(selectedMap.values()));
                    });
                }

                seatsBox.appendChild(btn);
            });

            rowEl.appendChild(seatsBox);
            rowsContainer.appendChild(rowEl);
        });

        containerEl.innerHTML = '';
        containerEl.appendChild(wrapper);
    }

    await loadAndRender();

    return {
        getSelectedSeats: () => Array.from(selectedMap.values()),
        reload: loadAndRender
    };
}

document.addEventListener('DOMContentLoaded', async () => {
    const currentUser = await waitForAuthUser();
    const activeEmail = (currentUser && currentUser.email) || localStorage.getItem('activeUserEmail');
    const isLoggedIn = Boolean(currentUser || activeEmail);

    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const urlParams = new URLSearchParams(window.location.search);

    if (isLoggedIn && currentPage === 'login.html') {
        window.location.href = 'account.html';
        return;
    }

    if (isLoggedIn && currentPage === 'register.html' && urlParams.get('buy') !== '1') {
        window.location.href = 'account.html';
        return;
    }

    renderNavigation(isLoggedIn);

    // --- БУРГЕР-МЕНЮ ---
    const burgerBtn = document.getElementById('burgerBtn');
    const mobileMenu = document.getElementById('mobileMenu');
    if (burgerBtn && mobileMenu) {
        burgerBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            mobileMenu.classList.toggle('active');
        });
        mobileMenu.addEventListener('click', (e) => {
            if (e.target.tagName === 'A') {
                mobileMenu.classList.remove('active');
            }
        });
        document.addEventListener('click', (e) => {
            if (!mobileMenu.contains(e.target) && e.target !== burgerBtn) {
                mobileMenu.classList.remove('active');
            }
        });
    }

    // --- ШАБЛОНЫ И АВТОФОРМАТИРОВАНИЕ ---
    const phoneEl = document.getElementById('phone');
    phoneEl?.addEventListener('input', () => {
        let digits = phoneEl.value.replace(/\D/g, '');
        if (digits.startsWith('8')) digits = '7' + digits.slice(1);
        if (!digits.startsWith('7') && digits.length > 0) digits = '7' + digits;
        digits = digits.slice(0, 11);

        let formatted = '';
        if (digits.length > 0) formatted = '+' + digits[0];
        if (digits.length > 1) formatted += ' (' + digits.slice(1, 4);
        if (digits.length >= 4) formatted += ')';
        if (digits.length > 4) formatted += ' ' + digits.slice(4, 7);
        if (digits.length > 7) formatted += '-' + digits.slice(7, 9);
        if (digits.length > 9) formatted += '-' + digits.slice(9, 11);
        phoneEl.value = formatted;
    });

    const cardEl = document.getElementById('cardNumber');
    cardEl?.addEventListener('input', () => {
        const digits = cardEl.value.replace(/\D/g, '').slice(0, 16);
        cardEl.value = digits.replace(/(.{4})/g, '$1 ').trim();
    });

    const expiryEl = document.getElementById('cardExpiry');
    expiryEl?.addEventListener('input', () => {
        const digits = expiryEl.value.replace(/\D/g, '').slice(0, 4);
        expiryEl.value = digits.length > 2 ? digits.slice(0, 2) + '/' + digits.slice(2) : digits;
    });

    const passInputEl = document.getElementById('verifyPassword');
    const passHintEl = document.getElementById('passwordStrengthHint');
    passInputEl?.addEventListener('input', () => {
        if (!passHintEl) return;
        if (strongPasswordRegex.test(passInputEl.value)) {
            passHintEl.textContent = 'Надёжный пароль (8+ символов, A-Z, a-z, цифра)';
            passHintEl.style.color = '#16a34a';
        } else {
            passHintEl.textContent = 'Нужно: от 8 символов, заглавная и строчная буквы, цифра';
            passHintEl.style.color = '#dc2626';
        }
    });

    document.getElementById('fillTestRegisterBtn')?.addEventListener('click', () => {
        document.getElementById('fullname').value = 'Алексей Смирнов';
        document.getElementById('email').value = 'alex.test@example.com';
        document.getElementById('phone').value = '+7 (705) 123-45-67';
        document.getElementById('verifyPassword').value = 'Concert2026';
        document.getElementById('verifyPasswordConfirm').value = 'Concert2026';
        passInputEl?.dispatchEvent(new Event('input'));
    });

    // --- 1. СТРАНИЦА ЦЕН И ФИЛЬТРАЦИИ (prices.html) ---
    const tbody = document.getElementById('concertsTableBody');
    if (tbody) {
        const cityFilter = document.getElementById('cityFilter');
        const searchInput = document.getElementById('searchConcertInput');
        const maxPriceRange = document.getElementById('maxPriceRange');
        const maxPriceLabel = document.getElementById('maxPriceLabel');
        const resetBtn = document.getElementById('resetFiltersBtn');
        const noConcertsMsg = document.getElementById('noConcertsMsg');
        const priceCards = document.querySelectorAll('.price-card');

        const defaultSlugs = ['default_ukg', 'default_ast', 'default_alm'];
        tbody.querySelectorAll('tr').forEach((row, idx) => {
            const btn = row.querySelector('a.table-btn');
            const cId = defaultSlugs[idx] || 'default_ukg';
            if (btn) {
                btn.href = isLoggedIn ? `account.html?buy=1&concert=${cId}` : `register.html?buy=1&concert=${cId}`;
            }
        });

        try {
            const [actorsSnap, concertsSnap, ticketsSnap] = await Promise.all([
                db.ref('actors').once('value'),
                db.ref('concerts').once('value'),
                db.ref('tickets').once('value')
            ]);
            const actors = actorsSnap.val() || {};
            const concerts = concertsSnap.val() || {};
            const tickets = ticketsSnap.val() || {};

            const availableByConcert = {};
            Object.values(tickets).forEach(t => {
                if (t.status === 'available' && t.concertId) {
                    availableByConcert[t.concertId] = (availableByConcert[t.concertId] || 0) + 1;
                }
            });

            // Обновляем счётчик свободных мест для 3 базовых концертов, если они уже есть в БД
            tbody.querySelectorAll('tr').forEach((row, idx) => {
                const cId = defaultSlugs[idx];
                if (cId && availableByConcert[cId] !== undefined) {
                    row.children[4].textContent = availableByConcert[cId];
                }
            });

            Object.entries(concerts).forEach(([concertId, c]) => {
                const actorName = (actors[c.actorId] && actors[c.actorId].name) || 'Артист';
                const cityLower = (c.city || '').toLowerCase();
                let citySlug = 'other';
                if (cityLower.includes('астан')) citySlug = 'astana';
                else if (cityLower.includes('алмат')) citySlug = 'almaty';
                else if (cityLower.includes('усть-каменогорск') || cityLower.includes('өскемен')) citySlug = 'ust-kamenogorsk';

                const numericPrice = Number(c.price || 0);
                const freeCount = availableByConcert[concertId] ?? (c.totalTickets || '—');
                const targetHref = isLoggedIn
                    ? `account.html?buy=1&concert=${concertId}`
                    : `register.html?buy=1&concert=${concertId}`;

                const tr = document.createElement('tr');
                tr.setAttribute('data-city', citySlug);
                tr.setAttribute('data-price', String(numericPrice));
                tr.innerHTML = `
                    <td>${actorName}</td>
                    <td>${c.city || '—'}</td>
                    <td>${c.date || '—'}</td>
                    <td>${numericPrice.toLocaleString()} ₸</td>
                    <td>${freeCount}</td>
                    <td><a href="${targetHref}" class="table-btn">Выбрать</a></td>
                `;
                tbody.appendChild(tr);
            });
        } catch (e) {
            console.warn('Не удалось подгрузить концерты из БД:', e);
        }

        function applyAllFilters() {
            const selectedCity = cityFilter ? cityFilter.value : 'all';
            const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
            const maxPrice = maxPriceRange ? Number(maxPriceRange.value) : Infinity;

            if (maxPriceLabel && maxPriceRange) {
                maxPriceLabel.textContent = Number(maxPriceRange.value).toLocaleString();
            }

            let visibleCount = 0;
            tbody.querySelectorAll('tr').forEach(row => {
                const rowCity = row.getAttribute('data-city') || 'other';
                const rowPrice = Number(row.getAttribute('data-price') || 0);
                const rowText = row.textContent.toLowerCase();

                const show = (selectedCity === 'all' || rowCity === selectedCity)
                    && rowPrice <= maxPrice
                    && (!query || rowText.includes(query));

                row.style.display = show ? '' : 'none';
                if (show) visibleCount++;
            });

            if (noConcertsMsg) {
                noConcertsMsg.style.display = visibleCount === 0 ? 'block' : 'none';
            }

            priceCards.forEach(card => {
                const cardPrice = Number(card.getAttribute('data-card-price') || 0);
                card.style.opacity = cardPrice <= maxPrice ? '1' : '0.4';
            });
        }

        cityFilter?.addEventListener('change', applyAllFilters);
        searchInput?.addEventListener('input', applyAllFilters);
        maxPriceRange?.addEventListener('input', applyAllFilters);
        resetBtn?.addEventListener('click', () => {
            if (cityFilter) cityFilter.value = 'all';
            if (searchInput) searchInput.value = '';
            if (maxPriceRange) maxPriceRange.value = '35000';
            applyAllFilters();
        });

        applyAllFilters();
    }
    if (tbody) {
        const tableLoader = ensureLoader(tbody.closest('.concert-table'), 'Загрузка расписания...');
        setLoadingState(tableLoader, true, 'Загрузка расписания...');
        try {
            await restApiGet('/posts?_limit=2');
        } catch (err) {
            showToast(`Сетевое уведомление: ${err.message}`, 'error');
        } finally {
            setLoadingState(tableLoader, false);
        }
    }
    // --- 2. РЕГИСТРАЦИЯ СО СХЕМОЙ ЗАЛА (register.html) ---
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        const buyToggle = document.getElementById('buyTicketToggle');
        const purchaseSection = document.getElementById('ticketPurchaseSection');
        const submitBtn = document.getElementById('registerSubmitBtn');
        const concertSelect = document.getElementById('concertSelect');
        const regHallContainer = document.getElementById('regHallContainer');
        const summaryCategory = document.getElementById('summaryCategory');
        const summaryCount = document.getElementById('summaryCount');
        const summaryTotal = document.getElementById('summaryTotal');

        const concertsMetaMap = { ...DEFAULT_CONCERTS };
        let hallController = null;

        if (concertSelect) {
            try {
                const [actorsSnap, concertsSnap] = await Promise.all([
                    db.ref('actors').once('value'),
                    db.ref('concerts').once('value')
                ]);
                const actors = actorsSnap.val() || {};
                const concerts = concertsSnap.val() || {};
                Object.entries(concerts).forEach(([id, c]) => {
                    const actorName = (actors[c.actorId] && actors[c.actorId].name) || 'Артист';
                    const title = `${actorName} — ${c.city} (${c.date})`;
                    concertsMetaMap[id] = {
                        title,
                        price: Number(c.price || 15000),
                        layout: c.layout || 'standard',
                        rows: Number(c.rows || 4),
                        cols: Number(c.cols || 8),
                        totalTickets: Number(c.totalTickets || 32)
                    };
                    const opt = document.createElement('option');
                    opt.value = id;
                    opt.textContent = title;
                    concertSelect.appendChild(opt);
                });
            } catch (e) {
                console.warn('Ошибка загрузки списка концертов:', e);
            }

            const preselectConcert = urlParams.get('concert');
            if (preselectConcert && concertsMetaMap[preselectConcert]) {
                concertSelect.value = preselectConcert;
            }
        }

        async function refreshRegisterHall() {
            if (!concertSelect || !regHallContainer) return;
            const cId = concertSelect.value;
            const meta = concertsMetaMap[cId] || DEFAULT_CONCERTS.default_ukg;

            hallController = await mountHallSelector({
                containerEl: regHallContainer,
                concertId: cId,
                concertMeta: meta,
                onSelectionChange: (selectedSeats) => {
                    if (!summaryTotal) return;
                    if (selectedSeats.length === 0) {
                        summaryCategory.textContent = 'не выбраны';
                        summaryCount.textContent = '0';
                        summaryTotal.textContent = '0';
                    } else {
                        summaryCategory.textContent = selectedSeats
                            .map(s => `Ряд ${s.computedRow}, №${s.seatNumber}`)
                            .join('; ');
                        summaryCount.textContent = String(selectedSeats.length);
                        const sum = selectedSeats.reduce((acc, s) => acc + s.price, 0);
                        summaryTotal.textContent = sum.toLocaleString();
                    }
                }
            });
        }

        if (urlParams.get('buy') === '1' && buyToggle && purchaseSection) {
            buyToggle.checked = true;
            purchaseSection.style.display = 'block';
            submitBtn.textContent = 'Зарегистрироваться и оплатить';
            await refreshRegisterHall();
        }

        buyToggle?.addEventListener('change', async () => {
            if (purchaseSection) {
                purchaseSection.style.display = buyToggle.checked ? 'block' : 'none';
            }
            if (submitBtn) {
                submitBtn.textContent = buyToggle.checked
                    ? 'Зарегистрироваться и оплатить'
                    : 'Зарегистрироваться';
            }
            if (buyToggle.checked) {
                await refreshRegisterHall();
            }
        });

        concertSelect?.addEventListener('change', refreshRegisterHall);

        const modal = document.getElementById('successModal');
        const closeModal = document.getElementById('closeModal');

        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            let isValid = true;
            const setErr = (id, msg) => {
                const el = document.getElementById(id);
                if (el) el.textContent = msg;
                if (msg) isValid = false;
            };

            ['nameError', 'emailError', 'phoneError', 'verifyPasswordError', 'verifyPasswordConfirmError', 'cardError', 'expiryError', 'cvcError']
                .forEach(id => setErr(id, ''));

            const fullname = document.getElementById('fullname').value.trim();
            const cleanEmail = document.getElementById('email').value.trim().toLowerCase();
            const phone = document.getElementById('phone').value.trim();
            const pass1 = document.getElementById('verifyPassword').value;
            const pass2 = document.getElementById('verifyPasswordConfirm').value;

            if (!fullname) setErr('nameError', 'Введите Имя и Фамилию');
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) setErr('emailError', 'Введите корректный email');
            if (!/^\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}$/.test(phone)) setErr('phoneError', 'Формат: +7 (XXX) XXX-XX-XX');
            if (!strongPasswordRegex.test(pass1)) {
                setErr('verifyPasswordError', 'Пароль: от 8 символов, заглавная и строчная буквы, цифра');
            }
            if (pass1 !== pass2) setErr('verifyPasswordConfirmError', 'Пароли не совпадают');

            const withTicket = Boolean(buyToggle && buyToggle.checked);
            const selectedSeats = (withTicket && hallController) ? hallController.getSelectedSeats() : [];
            let cardClean = '';

            if (withTicket) {
                if (selectedSeats.length === 0) {
                    setErr('cardError', 'Выберите хотя бы одно свободное место на схеме зала');
                }
                cardClean = document.getElementById('cardNumber').value.replace(/\s+/g, '');
                const expiry = document.getElementById('cardExpiry').value.trim();
                const cvc = document.getElementById('cardCvc').value.trim();
                if (!/^\d{16}$/.test(cardClean)) setErr('cardError', 'Введите 16 цифр номера карты');
                if (!/^\d{2}\/\d{2}$/.test(expiry)) setErr('expiryError', 'Формат: ММ/ГГ');
                if (!/^\d{3}$/.test(cvc)) setErr('cvcError', 'Введите 3 цифры CVC');
            }

            if (!isValid) return;

            try {
                const cred = await auth.createUserWithEmailAndPassword(cleanEmail, pass1);
                const uid = cred.user.uid;
                const userKey = emailToKey(cleanEmail);

                await db.ref(`user_profiles/${userKey}`).set({
                    uid,
                    name: fullname,
                    email: cleanEmail,
                    phone,
                    createdAt: new Date().toISOString()
                });

                await db.ref(`user_roles/${userKey}`).set({
                    uid,
                    isAdmin: false
                });

                if (withTicket && selectedSeats.length > 0) {
                    const encryptedCard = await encryptText(cardClean);
                    await db.ref(`user_cards/${userKey}`).set({
                        uid,
                        last4: cardClean.slice(-4),
                        masked: '•••• •••• •••• ' + cardClean.slice(-4),
                        encryptedCard: encryptedCard.cipher,
                        iv: encryptedCard.iv,
                        mode: encryptedCard.mode
                    });

                    // Помечаем выбранные места как купленные (sold)
                    const seatUpdates = {};
                    selectedSeats.forEach(s => {
                        seatUpdates[`${s.key}/status`] = 'sold';
                        seatUpdates[`${s.key}/ownerEmail`] = cleanEmail;
                    });
                    await db.ref('tickets').update(seatUpdates);

                    const concertTitle = concertSelect ? concertSelect.options[concertSelect.selectedIndex].text : 'Rick Astley Live';
                    const seatsLabels = selectedSeats.map(s => `Ряд ${s.computedRow}, Место №${s.seatNumber}`).join(', ');
                    const totalSum = selectedSeats.reduce((acc, s) => acc + s.price, 0);

                    await db.ref('orders').push().set({
                        userKey,
                        uid,
                        email: cleanEmail,
                        concertTitle,
                        ticketCategory: seatsLabels,
                        ticketCount: selectedSeats.length,
                        totalPrice: totalSum.toLocaleString(),
                        date: new Date().toLocaleDateString()
                    });
                }

                localStorage.setItem('activeUserEmail', cleanEmail);
                modal?.classList.add('active');
            } catch (err) {
                console.error(err);
                if (err.code === 'auth/email-already-in-use') {
                    setErr('emailError', 'Этот email уже зарегистрирован. Перейдите на страницу входа.');
                } else {
                    setErr('emailError', 'Ошибка регистрации: ' + err.message);
                }
            }
        });

        closeModal?.addEventListener('click', () => {
            modal?.classList.remove('active');
            window.location.href = 'account.html';
        });
    }

    // --- 3. ВХОД И СБРОС ПАРОЛЯ (login.html) ---
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        document.getElementById('toggleLoginPassBtn')?.addEventListener('click', () => {
            const input = document.getElementById('loginPassword');
            if (input) {
                input.type = input.type === 'password' ? 'text' : 'password';
            }
        });

        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const cleanEmail = document.getElementById('loginEmail').value.trim().toLowerCase();
            const passwordInput = document.getElementById('loginPassword').value;
            const loginError = document.getElementById('loginError');
            if (loginError) loginError.textContent = '';

            try {
                await auth.signInWithEmailAndPassword(cleanEmail, passwordInput);
                localStorage.setItem('activeUserEmail', cleanEmail);
                window.location.href = 'account.html';
            } catch (err) {
                if (loginError) loginError.textContent = 'Неверный email или пароль.';
            }
        });

        const forgotLink = document.getElementById('forgotPasswordLink');
        const resetBox = document.getElementById('resetBox');
        const sendResetCodeBtn = document.getElementById('sendResetCodeBtn');

        forgotLink?.addEventListener('click', (e) => {
            e.preventDefault();
            if (resetBox) {
                resetBox.style.display = resetBox.style.display === 'none' ? 'block' : 'none';
            }
        });

        sendResetCodeBtn?.addEventListener('click', async () => {
            const cleanEmail = document.getElementById('loginEmail').value.trim().toLowerCase();
            const statusEl = document.getElementById('resetStatus');
            if (!statusEl) return;

            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
                statusEl.style.color = '#dc2626';
                statusEl.textContent = 'Сначала введите корректный Email в поле входа выше.';
                return;
            }

            try {
                await auth.sendPasswordResetEmail(cleanEmail);
                statusEl.style.color = '#16a34a';
                statusEl.textContent = `Письмо отправлено на ${cleanEmail}. Проверьте «Входящие» и «Спам».`;
            } catch (err) {
                statusEl.style.color = '#dc2626';
                statusEl.textContent = err.code === 'auth/user-not-found'
                    ? 'Пользователь с таким Email не найден.'
                    : 'Ошибка отправки: ' + err.message;
            }
        });
    }

    // --- 4. ЛИЧНЫЙ КАБИНЕТ + ПОКУПКА/БРОНЬ МЕСТ (account.html) ---
    const accName = document.getElementById('accName');
    const accEmail = document.getElementById('accEmail');
    const ticketHistory = document.getElementById('ticketHistory');

    if (accName && accEmail && ticketHistory) {
        if (!isLoggedIn) {
            window.location.href = 'login.html';
            return;
        }

        const userKey = emailToKey(activeEmail);
        const [profileSnap, cardSnap, roleSnap, actorsSnap, concertsSnap] = await Promise.all([
            db.ref(`user_profiles/${userKey}`).once('value'),
            db.ref(`user_cards/${userKey}`).once('value'),
            db.ref(`user_roles/${userKey}`).once('value'),
            db.ref('actors').once('value'),
            db.ref('concerts').once('value')
        ]);

        const profile = profileSnap.val();
        const card = cardSnap.val();
        const role = roleSnap.val();
        const actors = actorsSnap.val() || {};
        const concerts = concertsSnap.val() || {};

        accName.textContent = (profile && profile.name) || '—';
        accEmail.textContent = (profile && profile.email) || activeEmail;
        const accPhone = document.getElementById('accPhone');
        if (accPhone) accPhone.textContent = (profile && profile.phone) || '—';

        const accCard = document.getElementById('accCard');
        if (accCard && card && card.masked) accCard.textContent = card.masked;

        const applyAdminUI = () => {
            const badge = document.getElementById('adminBadge');
            const linkBox = document.getElementById('adminConsoleLinkBox');
            const accessSection = document.getElementById('adminAccessSection');
            if (badge) badge.style.display = 'inline';
            if (linkBox) linkBox.style.display = 'block';
            if (accessSection) accessSection.style.display = 'none';
        };

        if (role && role.isAdmin === true) applyAdminUI();

        document.getElementById('activateAdminBtn')?.addEventListener('click', async () => {
            const codeVal = document.getElementById('adminCodeInput').value.trim();
            const msgEl = document.getElementById('adminCodeMsg');
            if (codeVal === ADMIN_ACTIVATION_CODE) {
                await db.ref(`user_roles/${userKey}`).set({
                    uid: currentUser ? currentUser.uid : null,
                    isAdmin: true
                });
                applyAdminUI();
            } else if (msgEl) {
                msgEl.textContent = 'Неверный код доступа.';
            }
        });

        async function renderUserOrders() {
            const ordersSnap = await db.ref('orders').orderByChild('userKey').equalTo(userKey).once('value');
            const orders = ordersSnap.val();
            if (orders) {
                ticketHistory.innerHTML = Object.entries(orders).map(([id, o]) => `
                    <div style="border-bottom: 1px solid #cbd5e1; padding-bottom: 10px; margin-bottom: 10px;">
                        <p>🎫 <strong>${o.concertTitle || 'Rick Astley Live'}</strong></p>
                        <p style="font-size: 0.85rem; color: #475569;">ID заказа: <code>${id}</code></p>
                        <p>Места: <strong>${o.ticketCategory}</strong> (${o.ticketCount} шт.)</p>
                        <p>Сумма: <strong>${o.totalPrice} ₸</strong> | Статус: ${o.status || 'Оплачено'} | Дата: ${o.date}</p>
                    </div>
                `).join('');
            } else {
                ticketHistory.innerHTML = `<p style="color: #475569;">Заказов пока нет. Нажмите «Выбрать места» выше или перейдите в <a href="prices.html" style="color: var(--accent-color); font-weight: 600;">расписание концертов</a>.</p>`;
            }
        }
        await renderUserOrders();

        // Интерактивная схема зала в личном кабинете
        const toggleBuyBtn = document.getElementById('toggleAccountBuyBtn');
        const hallBox = document.getElementById('accountHallBox');
        const accConcertSelect = document.getElementById('accConcertSelect');
        const accHallContainer = document.getElementById('accHallContainer');
        const accSelectedList = document.getElementById('accSelectedList');
        const accSelectedTags = document.getElementById('accSelectedTags');
        const accTotalPrice = document.getElementById('accTotalPrice');
        const accBuyError = document.getElementById('accBuyError');

        const accConcertsMeta = { ...DEFAULT_CONCERTS };
        if (accConcertSelect) {
            accConcertSelect.innerHTML = Object.entries(DEFAULT_CONCERTS)
                .map(([id, c]) => `<option value="${id}">${c.title} — ${c.price.toLocaleString()} ₸</option>`)
                .join('');

            Object.entries(concerts).forEach(([id, c]) => {
                const actorName = (actors[c.actorId] && actors[c.actorId].name) || 'Артист';
                const title = `${actorName} — ${c.city} (${c.date})`;
                accConcertsMeta[id] = {
                    title,
                    price: Number(c.price || 15000),
                    layout: c.layout || 'standard',
                    rows: Number(c.rows || 4),
                    cols: Number(c.cols || 8),
                    totalTickets: Number(c.totalTickets || 32)
                };
                const opt = document.createElement('option');
                opt.value = id;
                opt.textContent = `${title} — ${Number(c.price || 15000).toLocaleString()} ₸`;
                accConcertSelect.appendChild(opt);
            });

            const targetConcert = urlParams.get('concert');
            if (targetConcert && accConcertsMeta[targetConcert]) {
                accConcertSelect.value = targetConcert;
            }
        }

        let accHallController = null;

        async function loadAccountHall() {
            if (!accConcertSelect || !accHallContainer) return;
            const cId = accConcertSelect.value;
            const meta = accConcertsMeta[cId] || DEFAULT_CONCERTS.default_ukg;
            if (accBuyError) accBuyError.textContent = '';

            accHallController = await mountHallSelector({
                containerEl: accHallContainer,
                concertId: cId,
                concertMeta: meta,
                onSelectionChange: (selected) => {
                    if (selected.length === 0) {
                        accSelectedList.textContent = 'не выбраны';
                        accSelectedTags.innerHTML = '';
                        accTotalPrice.textContent = '0';
                    } else {
                        accSelectedList.textContent = `${selected.length} мест(а)`;
                        accSelectedTags.innerHTML = selected
                            .map(s => `<span class="seat-tag">Ряд ${s.computedRow}, Место №${s.seatNumber} (${s.price.toLocaleString()} ₸)</span>`)
                            .join('');
                        const total = selected.reduce((sum, s) => sum + s.price, 0);
                        accTotalPrice.textContent = total.toLocaleString();
                    }
                }
            });
        }

        toggleBuyBtn?.addEventListener('click', async () => {
            const isHidden = hallBox.style.display === 'none';
            hallBox.style.display = isHidden ? 'block' : 'none';
            toggleBuyBtn.textContent = isHidden ? 'Скрыть схему зала' : 'Выбрать места';
            if (isHidden) await loadAccountHall();
        });

        accConcertSelect?.addEventListener('change', loadAccountHall);

        if (urlParams.get('buy') === '1' && hallBox) {
            hallBox.style.display = 'block';
            if (toggleBuyBtn) toggleBuyBtn.textContent = 'Скрыть схему зала';
            await loadAccountHall();
        }

        async function processAccountSeats(mode) {
            if (!accHallController) return;
            const selected = accHallController.getSelectedSeats();
            if (accBuyError) accBuyError.textContent = '';

            if (selected.length === 0) {
                if (accBuyError) accBuyError.textContent = 'Кликните по свободным зелёным местам на схеме зала.';
                return;
            }

            const cId = accConcertSelect.value;
            const meta = accConcertsMeta[cId] || DEFAULT_CONCERTS.default_ukg;
            const updates = {};
            const reserveUntil = Date.now() + 15 * 60 * 1000;

            selected.forEach(s => {
                if (mode === 'sold') {
                    updates[`${s.key}/status`] = 'sold';
                    updates[`${s.key}/ownerEmail`] = activeEmail;
                } else {
                    updates[`${s.key}/status`] = 'reserved';
                    updates[`${s.key}/reservedBy`] = activeEmail;
                    updates[`${s.key}/reservedUntil`] = reserveUntil;
                }
            });

            await db.ref('tickets').update(updates);

            const seatsText = selected.map(s => `Ряд ${s.computedRow}, Место №${s.seatNumber}`).join(', ');
            const totalSum = selected.reduce((sum, s) => sum + s.price, 0);

            await db.ref('orders').push().set({
                userKey,
                uid: currentUser ? currentUser.uid : null,
                email: activeEmail,
                concertTitle: meta.title,
                ticketCategory: seatsText,
                ticketCount: selected.length,
                totalPrice: totalSum.toLocaleString(),
                status: mode === 'sold' ? 'Оплачено' : 'Бронь (15 мин)',
                date: new Date().toLocaleDateString()
            });

            await loadAccountHall();
            await renderUserOrders();
        }

        document.getElementById('accPaySeatsBtn')?.addEventListener('click', () => processAccountSeats('sold'));
        document.getElementById('accReserveSeatsBtn')?.addEventListener('click', () => processAccountSeats('reserved'));
    }

    // --- 5. АДМИН-КОНСОЛЬ + КОНСТРУКТОР ЗАЛА (admin-console.html) ---
    const adminConsolePanel = document.getElementById('adminConsolePanel');
    if (adminConsolePanel) {
        const userKey = activeEmail ? emailToKey(activeEmail) : null;
        const roleSnap = userKey ? await db.ref(`user_roles/${userKey}`).once('value') : null;
        const isAdmin = Boolean(roleSnap && roleSnap.val() && roleSnap.val().isAdmin === true);

        if (!isAdmin) {
            adminConsolePanel.innerHTML = '<p style="color:#dc2626;font-weight:700;">Доступ запрещён. Активируйте права администратора в личном кабинете.</p>';
        } else {
            const actorSelect = document.getElementById('concertActorSelect');
            const refreshActors = async () => {
                const snap = await db.ref('actors').once('value');
                const actors = snap.val() || {};
                actorSelect.innerHTML = Object.entries(actors)
                    .map(([id, a]) => `<option value="${id}">${a.name}</option>`).join('');
            };
            await refreshActors();

            // Живой предпросмотр схемы зала при настройке рядов / мест
            const layoutSelect = document.getElementById('hallLayoutSelect');
            const rowsInput = document.getElementById('hallRowsInput');
            const colsInput = document.getElementById('hallColsInput');
            const totalInput = document.getElementById('concertTicketsCountInput');
            const previewBox = document.getElementById('adminHallPreview');

            function syncTotalFromGrid() {
                const r = Math.max(1, Number(rowsInput?.value || 4));
                const c = Math.max(1, Number(colsInput?.value || 8));
                if (totalInput) totalInput.value = r * c;
                renderAdminPreview();
            }

            function renderAdminPreview() {
                if (!previewBox) return;
                const rows = Math.min(15, Math.max(1, Number(rowsInput?.value || 4)));
                const cols = Math.min(16, Math.max(1, Number(colsInput?.value || 8)));
                const total = Math.min(rows * cols, Math.max(1, Number(totalInput?.value || rows * cols)));
                const layout = layoutSelect?.value || 'standard';

                previewBox.innerHTML = '';
                let seatNum = 1;
                for (let r = 1; r <= rows; r++) {
                    if (seatNum > total) break;
                    const rowEl = document.createElement('div');
                    rowEl.className = 'hall-row';
                    rowEl.innerHTML = `<span class="hall-row-label">Ряд ${r}</span>`;

                    const seatsBox = document.createElement('div');
                    seatsBox.className = 'hall-seats';
                    const mid = Math.floor(cols / 2);

                    for (let c = 1; c <= cols; c++) {
                        if (seatNum > total) break;
                        if (layout === 'club' && c - 1 === mid) {
                            const aisle = document.createElement('span');
                            aisle.className = 'hall-aisle';
                            seatsBox.appendChild(aisle);
                        }
                        const btn = document.createElement('span');
                        btn.className = 'seat-btn seat-available';
                        btn.textContent = seatNum;
                        seatsBox.appendChild(btn);
                        seatNum++;
                    }
                    rowEl.appendChild(seatsBox);
                    previewBox.appendChild(rowEl);
                }
            }

            rowsInput?.addEventListener('input', syncTotalFromGrid);
            colsInput?.addEventListener('input', syncTotalFromGrid);
            totalInput?.addEventListener('input', renderAdminPreview);
            layoutSelect?.addEventListener('change', renderAdminPreview);
            renderAdminPreview();

            document.getElementById('addActorForm')?.addEventListener('submit', async (e) => {
                e.preventDefault();
                const name = document.getElementById('actorNameInput').value.trim();
                if (!name) return;
                await db.ref('actors').push({ name, createdAt: Date.now() });
                document.getElementById('actorNameInput').value = '';
                await refreshActors();
                alert('Артист добавлен.');
            });

            document.getElementById('createConcertForm')?.addEventListener('submit', async (e) => {
                e.preventDefault();
                const actorId = actorSelect.value;
                const city = document.getElementById('concertCityInput').value.trim();
                const date = document.getElementById('concertDateInput').value.trim();
                const price = Number(document.getElementById('concertPriceInput').value);
                const layout = layoutSelect ? layoutSelect.value : 'standard';
                const rows = Number(rowsInput?.value || 4);
                const cols = Number(colsInput?.value || 8);
                const count = Number(totalInput?.value || rows * cols);

                if (!actorId || !city || !date || !price || !count) return;

                const concertRef = await db.ref('concerts').push({
                    actorId,
                    city,
                    date,
                    price,
                    layout,
                    rows,
                    cols,
                    totalTickets: count
                });

                const ticketsUpdates = {};
                let num = 1;
                for (let r = 1; r <= rows; r++) {
                    for (let c = 1; c <= cols; c++) {
                        if (num > count) break;
                        const tKey = db.ref('tickets').push().key;
                        ticketsUpdates[tKey] = {
                            concertId: concertRef.key,
                            actorId,
                            row: r,
                            col: c,
                            seatNumber: num,
                            price,
                            status: 'available'
                        };
                        num++;
                    }
                }
                await db.ref('tickets').update(ticketsUpdates);
                alert(`Концерт создан! Сгенерировано ${num - 1} мест (${rows} рядов).`);
            });
        }
    }
    // --- ДИНАМИЧНОЕ ОКНО ВЫБОРА ДАТЫ КОНЦЕРТА ---
    const dateInput = document.getElementById('concertDateInput');
    const toggleDateBtn = document.getElementById('toggleDatePopoverBtn');
    const datePopover = document.getElementById('datePopover');
    const closeDateBtn = document.getElementById('closeDatePopoverBtn');
    const nativeDatePicker = document.getElementById('nativeDatePicker');
    const applyDateBtn = document.getElementById('applyDatePopoverBtn');
    const dateWrap = document.getElementById('concertDatePickerWrap');

    function formatRuDate(dateObj) {
        return dateObj.toLocaleDateString('ru-RU', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        }).replace(/\s*г\.$/, '');
    }

    function toIsoInputValue(dateObj) {
        const y = dateObj.getFullYear();
        const m = String(dateObj.getMonth() + 1).padStart(2, '0');
        const d = String(dateObj.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    if (dateInput && toggleDateBtn && datePopover) {
        const setPopoverState = (open) => {
            datePopover.classList.toggle('open', open);
            toggleDateBtn.classList.toggle('active', open);
            if (open && nativeDatePicker && !nativeDatePicker.value) {
                nativeDatePicker.value = toIsoInputValue(new Date());
            }
        };

        toggleDateBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            setPopoverState(!datePopover.classList.contains('open'));
        });

        closeDateBtn?.addEventListener('click', () => setPopoverState(false));

        nativeDatePicker?.addEventListener('change', () => {
            if (!nativeDatePicker.value) return;
            const [y, m, d] = nativeDatePicker.value.split('-').map(Number);
            dateInput.value = formatRuDate(new Date(y, m - 1, d));
        });

        datePopover.querySelectorAll('.date-preset-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const offset = Number(btn.getAttribute('data-offset') || 0);
                const target = new Date();
                target.setDate(target.getDate() + offset);
                if (nativeDatePicker) {
                    nativeDatePicker.value = toIsoInputValue(target);
                }
                dateInput.value = formatRuDate(target);
            });
        });

        applyDateBtn?.addEventListener('click', () => {
            if (nativeDatePicker && nativeDatePicker.value && !dateInput.value.trim()) {
                const [y, m, d] = nativeDatePicker.value.split('-').map(Number);
                dateInput.value = formatRuDate(new Date(y, m - 1, d));
            }
            setPopoverState(false);
        });

        document.addEventListener('click', (e) => {
            if (dateWrap && !dateWrap.contains(e.target)) {
                setPopoverState(false);
            }
        });
    }
    const createConcertForm = document.getElementById('createConcertForm');
    if (createConcertForm) {
        const formLoader = ensureLoader(createConcertForm, 'Сохранение концерта...');
        createConcertForm.addEventListener('submit', async () => {
            setLoadingState(formLoader, true, 'Отправка данных на сервер...');
            try {
                await restApiPost({
                    city: document.getElementById('concertCityInput')?.value.trim() || '',
                    date: document.getElementById('concertDateInput')?.value.trim() || '',
                    price: Number(document.getElementById('concertPriceInput')?.value || 0)
                });
                showToast('Концерт сохранён и синхронизирован', 'success');
            } catch (err) {
                showToast(`Ошибка сети при отправке: ${err.message}`, 'error');
            } finally {
                setLoadingState(formLoader, false);
            }
        });
    }
    // --- 6. ВЫХОД ---
    document.getElementById('logoutBtn')?.addEventListener('click', performLogout);
});
