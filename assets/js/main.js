/**
 * Turf Booking System - Interactive Frontend Controller
 */

document.addEventListener('DOMContentLoaded', () => {
    initNavbar();
    initAlerts();
    initAdminSidebar();
    initFormValidation();
    initTurfDetailsSlotPreview();
    initBookingEngine();
    initPaymentTabs();
    initImagePreview();
});

function initNavbar() {
    const toggle = document.getElementById('navToggle');
    const menu = document.getElementById('navMenu');
    if (!toggle || !menu) return;

    toggle.addEventListener('click', () => {
        const isOpen = menu.classList.toggle('open');
        toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
}

function initAlerts() {
    document.querySelectorAll('.alert-close').forEach((btn) => {
        btn.addEventListener('click', () => {
            const alert = btn.closest('.alert');
            if (alert) alert.remove();
        });
    });
}

function initAdminSidebar() {
    const sidebar = document.getElementById('adminSidebar');
    const toggle = document.getElementById('sidebarToggle');
    const closeBtn = document.getElementById('sidebarClose');
    if (!sidebar) return;

    if (toggle) {
        toggle.addEventListener('click', () => sidebar.classList.add('open'));
    }
    if (closeBtn) {
        closeBtn.addEventListener('click', () => sidebar.classList.remove('open'));
    }
}

function initFormValidation() {
    document.querySelectorAll('form.validated-form').forEach((form) => {
        form.addEventListener('submit', (e) => {
            form.querySelectorAll('.field-error').forEach((el) => el.remove());
            let hasError = false;

            form.querySelectorAll('[required]').forEach((input) => {
                if (!input.checkValidity()) {
                    hasError = true;
                    showFieldError(input, input.validationMessage || 'This field is required.');
                }
            });

            const pass = form.querySelector('#password');
            const confirmPass = form.querySelector('#confirm_password');
            if (pass && confirmPass && pass.value !== confirmPass.value) {
                hasError = true;
                showFieldError(confirmPass, 'Passwords do not match.');
            }

            if (hasError) {
                e.preventDefault();
            }
        });
    });
}

function showFieldError(input, msg) {
    const err = document.createElement('span');
    err.className = 'field-error';
    err.textContent = msg;
    input.parentNode.appendChild(err);
}

/**
 * Live slot preview widget on turf-details.php
 */
function initTurfDetailsSlotPreview() {
    const dateInput = document.querySelector('.js-live-slot-preview');
    const container = document.getElementById('previewSlotContainer');
    if (!dateInput || !container) return;

    dateInput.addEventListener('change', async () => {
        const turfId = dateInput.dataset.turfId;
        const apiUrl = dateInput.dataset.apiUrl;
        const bookUrl = dateInput.dataset.bookUrl;
        const dateVal = dateInput.value;

        container.innerHTML = '<div class="muted-text">Refreshing live slots...</div>';

        try {
            const resp = await fetch(`${apiUrl}?turf_id=${encodeURIComponent(turfId)}&date=${encodeURIComponent(dateVal)}&duration=1`);
            const data = await resp.json();

            if (!data.ok) {
                container.innerHTML = `<div class="alert alert-danger">${escapeHtml(data.error || 'Could not load slots.')}</div>`;
                return;
            }
            if (data.maintenance) {
                container.innerHTML = '<div class="alert alert-danger">This turf is currently under maintenance.</div>';
                return;
            }
            if (!data.slots || data.slots.length === 0) {
                container.innerHTML = '<div class="alert alert-warning">No slots configured for this date.</div>';
                return;
            }

            container.innerHTML = data.slots.map((slot) => {
                if (slot.is_bookable) {
                    const href = `${bookUrl}?turf_id=${encodeURIComponent(turfId)}&date=${encodeURIComponent(dateVal)}&slot_id=${encodeURIComponent(slot.id)}`;
                    return `<a class="slot-chip slot-available" href="${href}"><span>${escapeHtml(slot.slot_label)}</span><small>Available</small></a>`;
                }
                const label = slot.availability === 'booked' ? 'Booked' : (slot.availability === 'past' ? 'Passed' : 'Closed');
                return `<span class="slot-chip slot-${escapeHtml(slot.availability)}" title="${escapeHtml(slot.reason)}"><span>${escapeHtml(slot.slot_label)}</span><small>${label}</small></span>`;
            }).join('');
        } catch (err) {
            container.innerHTML = '<div class="alert alert-danger">Unable to refresh slots right now.</div>';
        }
    });
}

/**
 * Interactive real-time booking & automatic price calculation on booking.php
 */
function initBookingEngine() {
    const form = document.getElementById('bookingForm');
    if (!form) return;

    const apiUrl = form.dataset.slotsApi;
    const turfSelect = document.getElementById('booking_turf_id');
    const dateInput = document.getElementById('booking_date');
    const durationSelect = document.getElementById('duration_hours');
    const slotHidden = document.getElementById('selected_slot_id');
    const slotGrid = document.getElementById('slotSelectorGrid');
    const syncBadge = document.getElementById('slotSyncStatus');

    const summaryImg = document.getElementById('summaryTurfImage');
    const summaryName = document.getElementById('summaryTurfName');
    const summaryLoc = document.getElementById('summaryTurfLocation');
    const summaryDate = document.getElementById('summaryDate');
    const summarySlot = document.getElementById('summarySlotLabel');
    const summaryDur = document.getElementById('summaryDuration');
    const summaryRate = document.getElementById('summaryHourlyPrice');
    const summaryTotal = document.getElementById('summaryTotalAmount');

    function updateSummaryBasics() {
        const opt = turfSelect.options[turfSelect.selectedIndex];
        const price = parseFloat(opt.dataset.price || '0');
        const hours = parseInt(durationSelect.value || '1', 10);
        const total = price * hours;

        if (summaryImg && opt.dataset.image) summaryImg.src = opt.dataset.image;
        if (summaryName && opt.dataset.name) summaryName.textContent = opt.dataset.name;
        if (summaryLoc && opt.dataset.location) summaryLoc.textContent = opt.dataset.location;
        if (summaryDate && dateInput.value) {
            const dt = new Date(`${dateInput.value}T00:00:00`);
            summaryDate.textContent = isNaN(dt) ? dateInput.value : dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
        }
        if (summaryDur) summaryDur.textContent = `${hours} Hour${hours > 1 ? 's' : ''}`;
        if (summaryRate) summaryRate.textContent = formatInr(price);
        if (summaryTotal) summaryTotal.textContent = formatInr(total);
    }

    function bindSlotButtons() {
        const buttons = slotGrid.querySelectorAll('.slot-btn.slot-available');
        buttons.forEach((btn) => {
            btn.addEventListener('click', () => {
                slotGrid.querySelectorAll('.slot-btn').forEach((b) => b.classList.remove('is-selected'));
                btn.classList.add('is-selected');
                slotHidden.value = btn.dataset.slotId;
                if (summarySlot) summarySlot.textContent = btn.dataset.rangeLabel || 'Selected';
            });
        });

        const preselected = slotGrid.querySelector('.slot-btn.is-selected');
        if (preselected && summarySlot) {
            summarySlot.textContent = preselected.dataset.rangeLabel || 'Selected';
        }
    }

    async function refreshSlots() {
        updateSummaryBasics();
        const turfId = turfSelect.value;
        const dateVal = dateInput.value;
        const duration = durationSelect.value;

        slotHidden.value = '';
        if (summarySlot) summarySlot.textContent = 'Select a slot';
        if (syncBadge) syncBadge.textContent = 'Checking MySQL...';

        try {
            const resp = await fetch(`${apiUrl}?turf_id=${encodeURIComponent(turfId)}&date=${encodeURIComponent(dateVal)}&duration=${encodeURIComponent(duration)}`);
            const data = await resp.json();

            if (!data.ok) {
                slotGrid.innerHTML = `<div class="alert alert-danger">${escapeHtml(data.error || 'Failed to load slots')}</div>`;
                return;
            }
            if (data.past_date) {
                slotGrid.innerHTML = `<div class="alert alert-warning">${escapeHtml(data.message)}</div>`;
                return;
            }
            if (data.maintenance) {
                slotGrid.innerHTML = '<div class="alert alert-danger">Selected turf is under maintenance.</div>';
                return;
            }
            if (!data.slots || data.slots.length === 0) {
                slotGrid.innerHTML = '<div class="alert alert-warning">No active slots configured for this turf.</div>';
                return;
            }

            slotGrid.innerHTML = data.slots.map((slot) => {
                let statusText = 'Disabled';
                if (slot.availability === 'available') statusText = `Open (${slot.range_label})`;
                else if (slot.availability === 'booked') statusText = 'Booked';
                else if (slot.availability === 'past') statusText = 'Passed';
                else if (slot.availability === 'insufficient') statusText = 'Overlap / Closes';

                return `
                    <button type="button"
                            class="slot-btn slot-${escapeHtml(slot.availability)}"
                            data-slot-id="${escapeHtml(String(slot.id))}"
                            data-range-label="${escapeHtml(slot.range_label)}"
                            ${slot.is_bookable ? '' : 'disabled'}
                            title="${escapeHtml(slot.reason)}">
                        <strong>${escapeHtml(slot.slot_label)}</strong>
                        <span>${escapeHtml(statusText)}</span>
                    </button>
                `;
            }).join('');

            bindSlotButtons();
            if (syncBadge) syncBadge.textContent = 'Live Synced';
        } catch (err) {
            slotGrid.innerHTML = '<div class="alert alert-danger">Could not fetch live slots. Please try again.</div>';
            if (syncBadge) syncBadge.textContent = 'Sync Error';
        }
    }

    turfSelect.addEventListener('change', refreshSlots);
    dateInput.addEventListener('change', refreshSlots);
    durationSelect.addEventListener('change', refreshSlots);

    bindSlotButtons();
    updateSummaryBasics();

    form.addEventListener('submit', (e) => {
        if (!slotHidden.value || parseInt(slotHidden.value, 10) <= 0) {
            e.preventDefault();
            alert('Please select an available green time slot before confirming your booking.');
            slotGrid.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    });
}

/**
 * Payment method tabs on payment.php
 */
function initPaymentTabs() {
    const form = document.getElementById('paymentForm');
    if (!form) return;

    const tabs = form.querySelectorAll('.pay-tab');
    const panels = form.querySelectorAll('.pay-panel');

    function syncActiveMethod() {
        const checked = form.querySelector('input[name="payment_method"]:checked');
        const activeVal = checked ? checked.value : 'UPI';

        tabs.forEach((tab) => {
            const radio = tab.querySelector('input[type="radio"]');
            tab.classList.toggle('active', radio && radio.value === activeVal);
        });

        panels.forEach((panel) => {
            panel.classList.toggle('active', panel.dataset.method === activeVal);
        });
    }

    tabs.forEach((tab) => {
        tab.addEventListener('click', () => {
            const radio = tab.querySelector('input[type="radio"]');
            if (radio) radio.checked = true;
            syncActiveMethod();
        });
    });

    form.querySelectorAll('.js-upi-preset').forEach((btn) => {
        btn.addEventListener('click', () => {
            const upiInput = document.getElementById('upi_id');
            if (upiInput) upiInput.value = btn.dataset.upi;
        });
    });

    syncActiveMethod();
}

/**
 * Admin turf image upload live preview
 */
function initImagePreview() {
    document.querySelectorAll('.js-image-preview').forEach((input) => {
        input.addEventListener('change', () => {
            const previewId = input.dataset.preview;
            const img = document.getElementById(previewId);
            if (!img || !input.files || !input.files[0]) return;

            const reader = new FileReader();
            reader.onload = (ev) => {
                img.src = ev.target.result;
            };
            reader.readAsDataURL(input.files[0]);
        });
    });
}

function formatInr(amount) {
    return '₹' + Number(amount || 0).toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}
