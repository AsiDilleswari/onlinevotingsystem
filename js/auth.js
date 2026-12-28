const apiHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const showToast = (message, type = 'info') => {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = `alert alert-${type} toast`;
  toast.textContent = message;
  document.body.prepend(toast);

  setTimeout(() => toast.remove(), 3000);
};

const redirectIfLoggedIn = (role) => {
  const token = localStorage.getItem('token');
  if (!token) return;
  try {
    const payload = JSON.parse(atob(token.split('.')[1] || ''));
    if (payload.role === role) {
      window.location.href = role === 'ADMIN' ? '/admin-dashboard' : '/voter-dashboard';
    }
  } catch (error) {
    localStorage.removeItem('token');
  }
};

const handleLogout = async () => {
  try {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    await fetch('/api/auth/logout', { method: 'POST' });
  } catch (error) {
    console.error(error);
  } finally {
    window.location.href = '/';
  }
};

document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const adminLoginForm = document.getElementById('adminLoginForm');
  const adminRegisterForm = document.getElementById('adminRegisterForm');
  const logoutBtn = document.getElementById('logoutBtn');

  if (logoutBtn) {
    logoutBtn.addEventListener('click', handleLogout);
  }

  if (loginForm) {
    redirectIfLoggedIn('VOTER');
    loginForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;

      try {
        const response = await fetch('/api/auth/login', {
          method: 'POST',
          headers: apiHeaders(),
          body: JSON.stringify({ email, password }),
        });
        const data = await response.json();
        if (!response.ok) {
          showToast(data.message || 'Login failed.', 'error');
          return;
        }

        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        showToast('Login successful.', 'success');
        setTimeout(() => window.location.href = '/voter-dashboard', 600);
      } catch (error) {
        showToast('Something went wrong. Please try again.', 'error');
      }
    });
  }

  if (registerForm) {
    registerForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const payload = {
        fullName: document.getElementById('fullName').value.trim(),
        voterId: document.getElementById('voterId').value.trim(),
        dateOfBirth: document.getElementById('dateOfBirth').value,
        gender: document.getElementById('gender').value,
        email: document.getElementById('email').value.trim(),
        mobileNumber: document.getElementById('mobileNumber').value.trim(),
        address: document.getElementById('address').value.trim(),
        password: document.getElementById('password').value,
        confirmPassword: document.getElementById('confirmPassword').value,
      };

      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        showToast(data.message || 'Registration failed.', 'error');
        return;
      }

      showToast('Registration successful! Please log in.', 'success');
      setTimeout(() => window.location.href = '/login', 700);
    });
  }

  if (adminRegisterForm) {
    adminRegisterForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const submitButton = adminRegisterForm.querySelector('button[type="submit"]');
      const originalButtonText = submitButton.textContent;
      const payload = {
        fullName: document.getElementById('adminFullName').value.trim(),
        adminId: document.getElementById('adminId').value.trim(),
        email: document.getElementById('adminEmail').value.trim(),
        password: document.getElementById('adminPassword').value,
        confirmPassword: document.getElementById('adminConfirmPassword').value,
      };

      submitButton.disabled = true;
      submitButton.textContent = 'Creating account...';

      try {
        const response = await fetch('/api/auth/admin-register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          showToast(data.message || 'Admin registration failed.', 'error');
          return;
        }

        showToast('Admin account created successfully.', 'success');
        setTimeout(() => window.location.href = '/admin-login', 900);
      } catch (error) {
        showToast('Unable to create the admin account. Please try again.', 'error');
      } finally {
        submitButton.disabled = false;
        submitButton.textContent = originalButtonText;
      }
    });
  }

  if (adminLoginForm) {
    redirectIfLoggedIn('ADMIN');
    adminLoginForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const email = document.getElementById('adminEmail').value.trim();
      const password = document.getElementById('adminPassword').value;

      const response = await fetch('/api/auth/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        showToast(data.message || 'Admin login failed.', 'error');
        return;
      }

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      showToast('Admin login successful.', 'success');
      setTimeout(() => window.location.href = '/admin-dashboard', 600);
    });
  }
});
