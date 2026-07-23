/* --- Scroll-Driven Frame Sequence Background ---
   Reads a sequence of frames (path/count/extension configurable per-page via
   data-attributes on the canvas element, defaulting to the homepage's 173
   frames), drawn to a fixed full-screen canvas. A continuous
   requestAnimationFrame loop polls scroll position every frame (rather than
   reacting only to 'scroll' events) so the scrub stays smooth even during
   fast or momentum scrolling. */
(function () {
    const canvas = document.getElementById('scroll-bg-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const TOTAL_FRAMES_DEFAULT = parseInt(canvas.dataset.frameCount, 10) || 173; // frame_000 through frame_(N-1)
    const FRAME_DIR = canvas.dataset.framePath || 'images';
    const FRAME_EXT = canvas.dataset.frameExt || 'webp';

    // Some pages (e.g. privacy.html) supply their exact, non-sequential
    // filenames via window.SCROLLBG_FRAME_LIST (set in an inline <script>
    // before this file loads) instead of the frame_000/frame_001... pattern.
    const explicitList = window.SCROLLBG_FRAME_LIST;
    const TOTAL_FRAMES = explicitList ? explicitList.length : TOTAL_FRAMES_DEFAULT;
    const FRAME_PATH = (i) => explicitList
        ? `${FRAME_DIR}/${explicitList[i]}`
        : `${FRAME_DIR}/frame_${String(i).padStart(3, '0')}.${FRAME_EXT}`;

    const frames = [];
    for (let i = 0; i < TOTAL_FRAMES; i++) {
        const img = new Image();
        img.decoding = 'async';
        img.src = FRAME_PATH(i);
        frames.push(img);
    }

    let currentFrameIndex = -1; // -1 forces the very first draw
    let resizeTimeout;
    let cachedScrollableHeight = 0;

    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        currentFrameIndex = -1; // force a redraw at the new size
        recalcScrollableHeight();
    }

    // Recompute the scrollable range on demand instead of only at resize time.
    // Content that grows after load (images finishing, fonts swapping in,
    // sections expanding) changes document.documentElement.scrollHeight — if we
    // only measured this once, the frame mapping would drift and the
    // background would appear to "stick" partway through the scroll.
    function recalcScrollableHeight() {
        cachedScrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
    }

    // Draws the image to fully cover the canvas (like CSS background-size: cover)
    function drawFrame(img) {
        const canvasRatio = canvas.width / canvas.height;
        const imgRatio = img.naturalWidth / img.naturalHeight;
        let drawWidth, drawHeight, offsetX, offsetY;

        if (imgRatio > canvasRatio) {
            drawHeight = canvas.height;
            drawWidth = drawHeight * imgRatio;
            offsetX = (canvas.width - drawWidth) / 2;
            offsetY = 0;
        } else {
            drawWidth = canvas.width;
            drawHeight = drawWidth / imgRatio;
            offsetX = 0;
            offsetY = (canvas.height - drawHeight) / 2;
        }

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
    }

    function getTargetFrameIndex() {
        const scrollFraction = cachedScrollableHeight > 0 ? window.scrollY / cachedScrollableHeight : 0;
        const clamped = Math.min(Math.max(scrollFraction, 0), 1);
        return Math.min(TOTAL_FRAMES - 1, Math.round(clamped * (TOTAL_FRAMES - 1)));
    }

    // Continuous render loop: keeps checking scroll position every animation
    // frame instead of only inside 'scroll' event callbacks. This is what
    // keeps the scrub perfectly smooth during fast or inertial scrolling.
    function renderLoop() {
        const targetIndex = getTargetFrameIndex();
        if (targetIndex !== currentFrameIndex) {
            const img = frames[targetIndex];
            if (img && img.complete && img.naturalWidth > 0) {
                drawFrame(img);
                currentFrameIndex = targetIndex;
            }
        }
        requestAnimationFrame(renderLoop);
    }

    // Recalculate the scrollable height whenever layout is likely to have
    // shifted (images finishing decode, window resizing), so the last
    // frame lands exactly at the bottom of the page instead of stalling early.
    window.addEventListener('load', recalcScrollableHeight);
    frames.forEach((img) => img.addEventListener('load', recalcScrollableHeight, { once: true }));
    if ('ResizeObserver' in window) {
        const ro = new ResizeObserver(() => recalcScrollableHeight());
        ro.observe(document.body);
    }

    window.addEventListener('resize', () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(resizeCanvas, 150);
    });

    resizeCanvas();
    requestAnimationFrame(renderLoop);
})();

// Get DOM element references
const card = document.getElementById('card-trigger');
const text = document.getElementById('track-text');

// Ensure elements exist before adding listeners to avoid errors
if (card && text) {
    // Track cursor movement across the left glass card
    card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        
        // Calculate cursor coordinates relative to the center of the card
        const x = e.clientX - rect.left - (rect.width / 2);
        const y = e.clientY - rect.top - (rect.height / 2);
        
        // Convert coordinates to subtle degrees of rotational tilt (Max 15deg)
        const tiltX = (y / (rect.height / 2)) * 15; 
        const tiltY = -(x / (rect.width / 2)) * 15;

        // Temporarily clear transitions during tracking for raw, uninterrupted response
        text.style.transition = 'none';

        // Translate and tilt the text dynamically while keeping its core structural landscape rotation (-90deg)
        text.style.transform = `translate(-50%, -50%) rotate(-90deg) translate3d(${x * 0.15}px, ${y * 0.15}px, 0) rotateX(${tiltX}deg) rotateY(${tiltY}deg)`;
    });

    // Reset element positioning cleanly when mouse exits the boundary
    card.addEventListener('mouseleave', () => {
        // Apply an inline smooth ease transition exclusively for the snap-back effect
        text.style.transition = 'transform 0.5s ease-out';
        
        // Return text to its perfect default state
        text.style.transform = `translate(-50%, -50%) rotate(-90deg) translate3d(0, 0, 0) rotateX(0deg) rotateY(0deg)`;
    });
}

/* --- Modal Handling: Subscribe & Buy Me a Coffee --- */
function openModal(modal) {
    if (!modal) return;
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeModal(modal) {
    if (!modal) return;
    modal.classList.remove('active');
    document.body.style.overflow = '';
    if (modal.id === 'payment-modal') {
        const methodsList = document.getElementById('payment-methods-list');
        const detail = document.getElementById('payment-detail');
        if (methodsList) methodsList.hidden = false;
        if (detail) detail.hidden = true;
    }
}

const subscribeBtn = document.getElementById('nav-subscribe-btn');
const subscribeModal = document.getElementById('subscribe-modal');
const coffeeBtn = document.getElementById('nav-coffee-btn');
const paymentModal = document.getElementById('payment-modal');

if (subscribeBtn && subscribeModal) {
    subscribeBtn.addEventListener('click', (e) => {
        e.preventDefault();
        openModal(subscribeModal);
    });
}

/* --- Subscribe Modal Form: on submit, close the modal and take the
   visitor to the subscription/plans page (#plans) --- */
const subscribeForm = document.getElementById('subscribe-form');
const subscribePlansTarget = document.getElementById('plans');

if (subscribeForm) {
    subscribeForm.addEventListener('submit', (e) => {
        e.preventDefault();
        closeModal(subscribeModal);
        if (subscribePlansTarget) {
            // Wait for the modal's own closing transition to finish before
            // scrolling, so the two animations don't fight each other
            setTimeout(() => {
                subscribePlansTarget.scrollIntoView({ behavior: 'smooth' });
            }, 300);
        }
        subscribeForm.reset();
    });
}

/* --- Payment Methods Modal (shared by Coffee icon + Choose Plan buttons) --- */
const paymentTitle = document.getElementById('payment-modal-title');
const paymentSubtitle = document.getElementById('payment-modal-subtitle');
const paymentIcon = document.getElementById('payment-modal-icon');
const paymentMethodsList = document.getElementById('payment-methods-list');
const paymentDetail = document.getElementById('payment-detail');
const paymentDetailContent = document.getElementById('payment-detail-content');
const paymentBackBtn = document.getElementById('payment-back');

const paymentMethodInfo = {
    paypal: {
        label: 'PayPal',
        icon: '🅿️',
        html: `<p><strong>Send via PayPal</strong></p>
               <p class="payment-value">https://paypal.me/brukbrand</p>
               <p class="payment-note">Replace this with your real PayPal.me link or email address.</p>`
    },
    cbe: {
        label: 'Commercial Bank of Ethiopia',
        icon: '🏦',
        html: `<p><strong>Commercial Bank of Ethiopia</strong></p>
               <p class="payment-value">Account Name: .</p>
               <p class="payment-value">Account Number: 1000115395851</p>
               <p class="payment-note">Replace this with your real CBE account details.</p>`
    },
    telebirr: {
        label: 'TeleBirr',
        icon: '📱',
        html: `<p><strong>TeleBirr</strong></p>
               <p class="payment-value">0932573843</p>
               <p class="payment-note">Replace this with your real TeleBirr number.</p>`
    }
};

function resetPaymentModalView() {
    if (paymentMethodsList) paymentMethodsList.hidden = false;
    if (paymentDetail) paymentDetail.hidden = true;
}

function openPaymentModal(planName) {
    if (!paymentModal) return;
    resetPaymentModalView();
    if (planName) {
        paymentTitle.textContent = `Pay for the ${planName} Plan`;
        paymentSubtitle.textContent = `You selected the ${planName} plan — choose how you'd like to pay.`;
        paymentIcon.textContent = '📦';
    } else {
        paymentTitle.textContent = 'Buy Me a Coffee';
        paymentSubtitle.textContent = 'If my work has helped you out, support it with any of these payment methods.';
        paymentIcon.textContent = '☕';
    }
    openModal(paymentModal);
}

if (coffeeBtn) {
    coffeeBtn.addEventListener('click', () => openPaymentModal(null));
}

document.querySelectorAll('.btn-plan').forEach((btn) => {
    btn.addEventListener('click', () => openPaymentModal(btn.dataset.plan));
});

document.querySelectorAll('.payment-method-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
        const method = paymentMethodInfo[btn.dataset.method];
        if (!method || !paymentDetailContent) return;
        paymentDetailContent.innerHTML = method.html;
        paymentMethodsList.hidden = true;
        paymentDetail.hidden = false;
    });
});

if (paymentBackBtn) {
    paymentBackBtn.addEventListener('click', resetPaymentModalView);
}

// Close modal via close button or overlay click
document.querySelectorAll('.modal-overlay').forEach((overlay) => {
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeModal(overlay);
    });
    const closeBtn = overlay.querySelector('[data-close-modal]');
    if (closeBtn) {
        closeBtn.addEventListener('click', () => closeModal(overlay));
    }
});

// Close active modal on Escape key
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay.active').forEach(closeModal);
    }
});

/* --- Contact Form: actually sends the message to brukjone4@gmail.com ---
   Uses FormSubmit.co's AJAX endpoint, so no backend server is needed.
   IMPORTANT (one-time step): the very first message sent will trigger an
   activation email from FormSubmit to brukjone4@gmail.com — click the link
   in that email once. After that, every future submission is delivered
   straight to the inbox automatically. */
const contactForm = document.getElementById('contact-form');
const contactStatus = document.getElementById('contact-form-status');
const contactSubmitBtn = document.getElementById('contact-submit-btn');
const FORM_SUBMIT_ENDPOINT = 'https://formsubmit.co/ajax/brukjone4@gmail.com';

if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const formData = new FormData(contactForm);
        const payload = {
            name: formData.get('name'),
            email: formData.get('email'),
            'Phone Number': formData.get('phone') || 'Not provided',
            'Project Vision': formData.get('vision'),
            _subject: 'New message from your portfolio site!'
        };

        contactSubmitBtn.disabled = true;
        contactSubmitBtn.textContent = 'Sending...';
        contactStatus.textContent = '';
        contactStatus.className = 'form-status-msg';

        fetch(FORM_SUBMIT_ENDPOINT, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify(payload)
        })
            .then((response) => {
                if (!response.ok) throw new Error('Request failed');
                return response.json();
            })
            .then(() => {
                contactStatus.textContent = '✅ Message sent! I\'ll get back to you soon.';
                contactStatus.className = 'form-status-msg success';
                contactForm.reset();
            })
            .catch(() => {
                contactStatus.textContent = '❌ Something went wrong. Please try again.';
                contactStatus.className = 'form-status-msg error';
            })
            .finally(() => {
                contactSubmitBtn.disabled = false;
                contactSubmitBtn.textContent = 'Send Message';
            });
    });
}

/* =======================================================================
   NEW: Custom red-dot cursor
   Follows the mouse with a small lag-free translate (top/left set directly,
   no CSS transition on position -> zero drag), grows over clickable
   elements, and shrinks briefly on click for tactile feedback.
   ======================================================================= */
(function () {
    const cursor = document.getElementById('custom-cursor');
    if (!cursor) return;

    const HOVER_SELECTOR = 'a, button, input, textarea, [role="button"], .portfolio-card, li[data-target]';

    document.addEventListener('mousemove', (e) => {
        cursor.style.left = `${e.clientX}px`;
        cursor.style.top = `${e.clientY}px`;
        cursor.classList.add('visible');
    });

    document.addEventListener('mouseleave', () => cursor.classList.remove('visible'));
    document.addEventListener('mouseenter', () => cursor.classList.add('visible'));

    document.addEventListener('mousedown', () => cursor.classList.add('clicking'));
    document.addEventListener('mouseup', () => cursor.classList.remove('clicking'));

    document.addEventListener('mouseover', (e) => {
        if (e.target.closest(HOVER_SELECTOR)) cursor.classList.add('hovering');
    });
    document.addEventListener('mouseout', (e) => {
        if (e.target.closest(HOVER_SELECTOR)) cursor.classList.remove('hovering');
    });
})();

/* =======================================================================
   NEW: Disable the browser's default right-click menu and show a custom
   one instead, with Home / About / Work / Projects / Contact / Subscribe.

   Honest note on limits: this (and the devtools-shortcut blocking below)
   only deters casual right-click "view source" attempts. It does NOT make
   the HTML/CSS/JS private — anyone's browser downloads that code to render
   the page, so it can always be read via the Network tab, "view-source:",
   or by disabling JavaScript. Treat this as a light speed bump, not real
   protection for anything sensitive.
   ======================================================================= */
(function () {
    const menu = document.getElementById('custom-context-menu');
    if (!menu) return;

    function positionMenu(x, y) {
        // Keep the menu on-screen even if the click happens near an edge
        const menuRect = menu.getBoundingClientRect();
        const maxX = window.innerWidth - menuRect.width - 8;
        const maxY = window.innerHeight - menuRect.height - 8;
        menu.style.left = `${Math.min(x, Math.max(8, maxX))}px`;
        menu.style.top = `${Math.min(y, Math.max(8, maxY))}px`;
    }

    function openMenu(x, y) {
        menu.classList.add('active');
        // Re-trigger the per-item stagger animation on every open
        menu.querySelectorAll('li').forEach((li) => {
            li.style.animation = 'none';
            // Force reflow so the animation can restart
            void li.offsetWidth;
            li.style.animation = '';
        });
        positionMenu(x, y);
    }

    function closeMenu() {
        menu.classList.remove('active');
    }

    document.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        openMenu(e.clientX, e.clientY);
    });

    document.addEventListener('click', (e) => {
        if (!menu.contains(e.target)) closeMenu();
    });
    document.addEventListener('scroll', closeMenu, { passive: true });
    window.addEventListener('resize', closeMenu);
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeMenu();
    });

    menu.querySelectorAll('li[data-target]').forEach((item) => {
        item.addEventListener('click', () => {
            closeMenu();
            if (item.dataset.modal === 'subscribe' && subscribeModal) {
                openModal(subscribeModal);
                return;
            }
            const target = item.dataset.target;
            if (target.startsWith('#')) {
                const targetEl = document.querySelector(target);
                if (targetEl) targetEl.scrollIntoView({ behavior: 'smooth' });
            } else {
                window.location.href = target;
            }
        });
    });
})();

/* =======================================================================
   NEW: Best-effort devtools-shortcut blocking (F12, Ctrl+Shift+I/J/C, Ctrl+U).
   As noted above, this is a deterrent only — it cannot stop someone who
   opens devtools via the browser menu, uses a different browser, or simply
   views the page source over the network.
   ======================================================================= */
document.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    const blockCombo =
        key === 'f12' ||
        (e.ctrlKey && e.shiftKey && ['i', 'j', 'c'].includes(key)) ||
        (e.ctrlKey && key === 'u');
    if (blockCombo) e.preventDefault();
});

/* =======================================================================
   Cookie Consent Banner
   Shows the banner on first visit and remembers the visitor's choice
   (accept/decline) in localStorage so it stays hidden on future visits.
   ======================================================================= */
(function () {
    const STORAGE_KEY = 'b2kproedit_cookie_consent';
    const banner = document.getElementById('cookie-consent-banner');
    if (!banner) return;

    const acceptBtn = document.getElementById('cookie-accept-btn');
    const declineBtn = document.getElementById('cookie-decline-btn');

    function hasStoredConsent() {
        try {
            return localStorage.getItem(STORAGE_KEY) !== null;
        } catch (err) {
            // localStorage can throw in privacy-locked browsers/private modes —
            // fail safe by treating it as "no stored choice yet".
            return false;
        }
    }

    function storeConsent(value) {
        try {
            localStorage.setItem(STORAGE_KEY, value);
        } catch (err) {
            // Ignore write failures; the banner will simply reappear next visit.
        }
    }

    function hideBanner() {
        banner.classList.remove('visible');
    }

    function showBanner() {
        banner.classList.add('visible');
    }

    if (!hasStoredConsent()) {
        // Small delay so the banner slides in after the page has settled,
        // rather than popping in during initial load.
        setTimeout(showBanner, 600);
    }

    // Pushes the visitor's choice into Google Consent Mode so AdSense/
    // Analytics tags only activate storage/personalization when allowed.
    // Safe to call even before gtag.js/adsbygoogle.js are added later —
    // dataLayer just queues the command until those scripts load.
    function updateGoogleConsent(granted) {
        if (typeof window.gtag !== 'function') return;
        const state = granted ? 'granted' : 'denied';
        window.gtag('consent', 'update', {
            'ad_storage': state,
            'ad_user_data': state,
            'ad_personalization': state,
            'analytics_storage': state
        });
    }

    // Re-apply a previously stored choice on every page load (index.html
    // and privacy.html both reset Consent Mode to "denied" by default).
    (function reapplyStoredConsent() {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored === 'accepted') updateGoogleConsent(true);
            else if (stored === 'declined') updateGoogleConsent(false);
        } catch (err) {
            // ignore — banner will just show again
        }
    })();

    if (acceptBtn) {
        acceptBtn.addEventListener('click', () => {
            storeConsent('accepted');
            updateGoogleConsent(true);
            hideBanner();
        });
    }

    if (declineBtn) {
        declineBtn.addEventListener('click', () => {
            storeConsent('declined');
            updateGoogleConsent(false);
            hideBanner();
        });
    }
})();