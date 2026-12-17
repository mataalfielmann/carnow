// Apply saved theme immediately to prevent white flash
(function () {
    const savedTheme = localStorage.getItem('carnow-theme') || 'light';
    if (savedTheme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
    }
})();

document.addEventListener('DOMContentLoaded', () => {
    const toggleBtn = document.getElementById('themeToggleBtn');
    if (!toggleBtn) return;

    function updateToggleUI(theme) {
        const icon = toggleBtn.querySelector('i');
        const label = toggleBtn.querySelector('.theme-label');
        if (theme === 'dark') {
            if (icon) icon.className = 'bx bx-sun';
            if (label) label.textContent = 'Light';
            toggleBtn.setAttribute('title', 'Switch to Light Mode');
            toggleBtn.classList.add('is-dark');
        } else {
            if (icon) icon.className = 'bx bx-moon';
            if (label) label.textContent = 'Night';
            toggleBtn.setAttribute('title', 'Switch to Sport Night Mode');
            toggleBtn.classList.remove('is-dark');
        }
    }

    const currentTheme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    updateToggleUI(currentTheme);

    toggleBtn.addEventListener('click', () => {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        const nextTheme = isDark ? 'light' : 'dark';
        if (nextTheme === 'dark') {
            document.documentElement.setAttribute('data-theme', 'dark');
        } else {
            document.documentElement.removeAttribute('data-theme');
        }
        localStorage.setItem('carnow-theme', nextTheme);
        updateToggleUI(nextTheme);
    });
});
