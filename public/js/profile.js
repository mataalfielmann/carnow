document.addEventListener('DOMContentLoaded', async () => {
    const userNameDisplay = document.getElementById('userNameDisplay');
    const userEmailDisplay = document.getElementById('userEmailDisplay');
    const userAvatar = document.getElementById('userAvatar');
    const profileLogoutBtn = document.getElementById('profileLogoutBtn');

    const statTotalBookings = document.getElementById('statTotalBookings');
    const statConfirmedBookings = document.getElementById('statConfirmedBookings');
    const statPendingBookings = document.getElementById('statPendingBookings');

    const bookingsLoading = document.getElementById('bookingsLoading');
    const bookingsList = document.getElementById('bookingsList');
    const filterBtns = document.querySelectorAll('.b-filter-btn');

    let allBookings = [];
    let currentFilter = 'all';

    // 1. Check user authentication
    try {
        const authRes = await fetch('/api/auth/me');
        const authData = await authRes.json();

        if (!authData.user) {
            window.location.href = '/?login=required';
            return;
        }

        const user = authData.user;
        userNameDisplay.textContent = user.name;
        userEmailDisplay.innerHTML = `<i class="bx bx-envelope"></i> ${user.email}`;
        userAvatar.textContent = user.name ? user.name.charAt(0).toUpperCase() : 'U';
    } catch (err) {
        window.location.href = '/?login=required';
        return;
    }

    // 2. Logout handler
    profileLogoutBtn.addEventListener('click', async () => {
        try {
            await fetch('/api/auth/logout', { method: 'POST' });
            window.location.href = '/';
        } catch (err) {
            console.error('Logout error:', err);
        }
    });

    // 3. Filter tabs handler
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.getAttribute('data-status');
            renderBookings();
        });
    });

    // 4. Fetch user bookings
    async function loadBookings() {
        try {
            const res = await fetch('/api/bookings/my');
            allBookings = await res.json();
            updateStats();
            renderBookings();
        } catch (err) {
            bookingsLoading.innerHTML = `
                <i class="bx bx-error-circle" style="color: var(--main-color);"></i>
                <p>Failed to load your reservations. Please try refreshing the page.</p>
            `;
        }
    }

    // Animate counter numbers
    function animateValue(obj, start, end, duration) {
        if (!obj) return;
        let startTimestamp = null;
        const step = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            obj.innerHTML = Math.floor(progress * (end - start) + start);
            if (progress < 1) {
                window.requestAnimationFrame(step);
            }
        };
        window.requestAnimationFrame(step);
    }

    // 5. Update stats counter
    function updateStats() {
        const total = allBookings.length;
        const confirmedCount = allBookings.filter(b => b.status === 'confirmed').length;
        const pendingCount = allBookings.filter(b => b.status === 'pending').length;

        animateValue(statTotalBookings, 0, total, 400);
        animateValue(statConfirmedBookings, 0, confirmedCount, 400);
        animateValue(statPendingBookings, 0, pendingCount, 400);
    }

    // 6. Render bookings list
    function renderBookings() {
        bookingsLoading.style.display = 'none';

        const filtered = currentFilter === 'all'
            ? allBookings
            : allBookings.filter(b => b.status === currentFilter);

        if (!filtered.length) {
            bookingsList.innerHTML = `
                <div class="empty-bookings-box">
                    <i class="bx bx-calendar-x"></i>
                    <h4>No reservations found</h4>
                    <p>${currentFilter === 'all' ? "You haven't booked any cars yet. Choose a vehicle from our fleet to get started!" : `No ${currentFilter} bookings found in your history.`}</p>
                    <a href="/#rentals" class="rent-new-btn"><i class="bx bx-car"></i> Explore Fleet</a>
                </div>
            `;
            return;
        }

        bookingsList.innerHTML = filtered.map(booking => {
            let statusIcon = 'bx-time-five';
            let statusText = 'Pending Approval';
            let noticeClass = 'notice-pending';
            let noticeContent = `
                <i class="bx bx-time"></i>
                <div>
                    <strong>Status: Under Review</strong> — Your booking request is awaiting confirmation from our operations team.
                </div>
            `;

            if (booking.status === 'confirmed') {
                statusIcon = 'bx-check-circle';
                statusText = 'Confirmed';
                noticeClass = 'notice-confirmed';
                noticeContent = `
                    <i class="bx bx-check-shield"></i>
                    <div>
                        <strong>Reservation Confirmed!</strong> — Your car is reserved. Please bring your driver's license and payment method upon pick-up.
                    </div>
                `;
            } else if (booking.status === 'cancelled') {
                statusIcon = 'bx-x-circle';
                statusText = 'Cancelled';
                noticeClass = 'notice-cancelled';
                noticeContent = `
                    <i class="bx bx-error-circle"></i>
                    <div>
                        <strong>Reservation Cancelled:</strong> ${escapeHtml(booking.admin_reason || 'Cancelled by administration or upon customer request.')}
                    </div>
                `;
            }

            const formattedPickup = new Date(booking.pickup_date).toLocaleDateString(undefined, {
                month: 'short', day: 'numeric', year: 'numeric'
            });
            const formattedReturn = new Date(booking.return_date).toLocaleDateString(undefined, {
                month: 'short', day: 'numeric', year: 'numeric'
            });

            return `
                <div class="booking-card status-${booking.status}">
                    <div class="b-car-img-box">
                        <img src="${booking.car_image}" alt="${escapeHtml(booking.car_title)}" onerror="this.src='images/rental-1.png'">
                    </div>
                    <div class="b-details-box">
                        <div class="b-header-line">
                            <span class="b-id-pill">#${booking.id}</span>
                            <h4>${escapeHtml(booking.car_title)}</h4>
                        </div>
                        <div class="b-tags-row">
                            <span class="b-tag">${escapeHtml(booking.car_type || 'Car')}</span>
                            <span class="b-tag">${escapeHtml(booking.car_transmission || 'Automatic')}</span>
                            <span class="b-tag">$${booking.daily_price}/day</span>
                        </div>
                        <div class="b-dates-row">
                            <div class="b-date-item">
                                <i class="bx bx-log-in-circle"></i>
                                <span>Pick-up: <strong>${formattedPickup}</strong></span>
                            </div>
                            <div class="b-date-item">
                                <i class="bx bx-log-out-circle"></i>
                                <span>Return: <strong>${formattedReturn}</strong></span>
                            </div>
                        </div>
                        <div class="b-location-row">
                            <i class="bx bx-map-pin"></i>
                            <span>${escapeHtml(booking.location || 'Main Office')}</span>
                        </div>
                    </div>
                    <div class="b-status-price-box">
                        <span class="b-status-badge ${booking.status}">
                            <i class="bx ${statusIcon}"></i> ${statusText}
                        </span>
                        <div class="b-price-display">
                            $${booking.total_price}
                            <span class="b-days-count">${booking.total_days} day${booking.total_days > 1 ? 's' : ''} total</span>
                        </div>
                    </div>
                    <div class="b-status-notice ${noticeClass}">
                        ${noticeContent}
                    </div>
                </div>
            `;
        }).join('');
    }

    function escapeHtml(text) {
        if (!text) return '';
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return text.toString().replace(/[&<>"']/g, m => map[m]);
    }

    // Load on init
    loadBookings();
});
