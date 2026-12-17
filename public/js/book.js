document.addEventListener('DOMContentLoaded', async () => {
    const urlParams = new URLSearchParams(window.location.search);
    const carId = urlParams.get('carId');

    const loadingState = document.getElementById('loadingState');
    const bookingContent = document.getElementById('bookingContent');
    const bookingError = document.getElementById('bookingError');

    const carCategory = document.getElementById('carCategory');
    const carTransmission = document.getElementById('carTransmission');
    const carImage = document.getElementById('carImage');
    const carTitle = document.getElementById('carTitle');
    const dailyRate = document.getElementById('dailyRate');

    const carIdInput = document.getElementById('carIdInput');
    const pickupDateInput = document.getElementById('pickupDate');
    const returnDateInput = document.getElementById('returnDate');
    const pickupLocation = document.getElementById('pickupLocation');

    const durationPill = document.getElementById('durationPill');
    const durationPillText = document.getElementById('durationPillText');
    const summaryDays = document.getElementById('summaryDays');
    const summaryRate = document.getElementById('summaryRate');
    const summaryTotal = document.getElementById('summaryTotal');

    const bookingForm = document.getElementById('bookingForm');
    const submitBookingBtn = document.getElementById('submitBookingBtn');
    const successModal = document.getElementById('successModal');
    const successCarName = document.getElementById('successCarName');
    const bookingRefBadge = document.getElementById('bookingRefBadge');

    let currentCar = null;

    // 1. Check user authentication
    try {
        const authRes = await fetch('/api/auth/me');
        const authData = await authRes.json();
        if (!authData.user) {
            window.location.href = `/?login=required${carId ? '&carId=' + carId : ''}`;
            return;
        }
    } catch (err) {
        window.location.href = `/?login=required${carId ? '&carId=' + carId : ''}`;
        return;
    }

    if (!carId) {
        loadingState.innerHTML = `
            <i class="bx bx-error-circle" style="color: var(--main-color);"></i>
            <p>No vehicle selected for booking.</p>
            <a href="/" class="back-link" style="display: inline-flex; margin-top: 1rem;">View Our Fleet</a>
        `;
        return;
    }

    // 2. Fetch car details
    try {
        const carRes = await fetch(`/api/rentals/${carId}`);
        if (!carRes.ok) throw new Error('Car not found');
        currentCar = await carRes.json();

        // Populate car details
        carIdInput.value = currentCar.id;
        carTitle.textContent = currentCar.title;
        carCategory.textContent = currentCar.type || 'Sedan';
        carTransmission.innerHTML = `<i class="bx bx-cog"></i> ${currentCar.transmission || 'Automatic'}`;
        carImage.src = currentCar.image;
        carImage.alt = currentCar.title;
        dailyRate.textContent = `$${currentCar.price}`;
        summaryRate.textContent = `$${currentCar.price} / day`;

        // 3. Setup default dates
        const today = new Date();
        const tomorrow = new Date();
        tomorrow.setDate(today.getDate() + 2); // default 2 days booking

        const formatDate = (d) => d.toISOString().split('T')[0];

        pickupDateInput.min = formatDate(today);
        pickupDateInput.value = formatDate(today);

        returnDateInput.min = formatDate(today);
        returnDateInput.value = formatDate(tomorrow);

        calculateTotal();

        // Reveal content
        loadingState.style.display = 'none';
        bookingContent.style.display = 'grid';
    } catch (err) {
        loadingState.innerHTML = `
            <i class="bx bx-error-circle" style="color: var(--main-color);"></i>
            <p>Failed to load vehicle details.</p>
            <a href="/" class="back-link" style="display: inline-flex; margin-top: 1rem;">Back to Fleet</a>
        `;
        return;
    }

    // 4. Calculate Days & Total
    function calculateTotal() {
        if (!currentCar) return;

        const pickupVal = pickupDateInput.value;
        const returnVal = returnDateInput.value;

        if (!pickupVal || !returnVal) return;

        const pickup = new Date(pickupVal);
        const ret = new Date(returnVal);

        if (isNaN(pickup.getTime()) || isNaN(ret.getTime())) return;

        if (ret < pickup) {
            returnDateInput.value = pickupDateInput.value;
        }

        const validReturn = new Date(returnDateInput.value);
        const diffMs = validReturn - pickup;
        const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
        const days = diffDays <= 0 ? 1 : diffDays;

        const dayText = `${days} day${days > 1 ? 's' : ''}`;
        if (summaryDays) summaryDays.textContent = dayText;
        if (durationPillText) durationPillText.textContent = `Rental Duration: ${dayText}`;

        const total = days * Number(currentCar.price);
        if (summaryTotal) summaryTotal.textContent = `$${total}`;
    }

    pickupDateInput.addEventListener('change', () => {
        returnDateInput.min = pickupDateInput.value;
        if (returnDateInput.value < pickupDateInput.value) {
            returnDateInput.value = pickupDateInput.value;
        }
        calculateTotal();
        // Auto-advance focus to return date if pickup date changed
        returnDateInput.focus();
    });

    returnDateInput.addEventListener('change', calculateTotal);

    // 5. Submit Booking
    bookingForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        bookingError.style.display = 'none';

        submitBookingBtn.disabled = true;
        submitBookingBtn.innerHTML = `<i class="bx bx-loader-alt bx-spin"></i> Processing Reservation...`;

        try {
            const payload = {
                car_id: Number(carIdInput.value),
                pickup_date: pickupDateInput.value,
                return_date: returnDateInput.value,
                location: pickupLocation.value
            };

            const res = await fetch('/api/bookings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const data = await res.json();

            if (!res.ok) {
                bookingError.textContent = data.error || 'Failed to submit booking.';
                bookingError.style.display = 'flex';
                submitBookingBtn.disabled = false;
                submitBookingBtn.innerHTML = `<i class="bx bx-check-circle"></i> Confirm Booking`;
            } else {
                if (bookingRefBadge && data.booking) {
                    bookingRefBadge.textContent = `Booking Reference #${data.booking.id}`;
                }
                successCarName.textContent = currentCar.title;
                successModal.classList.add('active');
            }
        } catch (err) {
            bookingError.textContent = 'Network error while booking. Please try again.';
            bookingError.style.display = 'flex';
            submitBookingBtn.disabled = false;
            submitBookingBtn.innerHTML = `<i class="bx bx-check-circle"></i> Confirm Booking`;
        }
    });
});
