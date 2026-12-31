(function () {
  'use strict';

  var ESTIMATE_KEY = 'pcbc_selected_estimate';

  var DEFAULT_ESTIMATE = {
    vehicleId: 'commuter-bike',
    vehicleLabel: 'Commuter Bike (100–160cc)',
    vehicleCategory: 'motorcycle',
    serviceId: 'general-service',
    serviceTitle: 'General Service',
    duration: '2 – 3 hrs',
    minPrice: 800,
    maxPrice: 1000,
  };

  function apiFetch(url, options) {
    var opts = Object.assign(
      {
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      },
      options || {}
    );
    return fetch(url, opts).then(function (res) {
      return res
        .json()
        .catch(function () {
          return {};
        })
        .then(function (data) {
          if (!res.ok) {
            throw new Error(
              (data && data.error) || 'Request failed (' + res.status + ')'
            );
          }
          return data;
        });
    });
  }

  function getStoredEstimate() {
    try {
      var raw = window.sessionStorage.getItem(ESTIMATE_KEY);
      if (!raw) return DEFAULT_ESTIMATE;
      var parsed = JSON.parse(raw);
      if (parsed && parsed.serviceTitle && parsed.vehicleLabel) {
        return parsed;
      }
      return DEFAULT_ESTIMATE;
    } catch (_err) {
      return DEFAULT_ESTIMATE;
    }
  }

  function formatRupees(amount) {
    try {
      return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      }).format(Number(amount) || 0);
    } catch (_err) {
      return '₹' + String(amount || 0);
    }
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
  }

  function isValidIndianMobile(phone) {
    var digits = String(phone || '').replace(/\D/g, '').replace(/^91/, '');
    return /^[6-9]\d{9}$/.test(digits);
  }

  function setFieldError(inputEl, errorEl, message) {
    if (!inputEl || !errorEl) return;
    if (message) {
      inputEl.classList.add('is-error');
      inputEl.setAttribute('aria-invalid', 'true');
      errorEl.textContent = message;
    } else {
      inputEl.classList.remove('is-error');
      inputEl.removeAttribute('aria-invalid');
      errorEl.textContent = '';
    }
  }

  function initMobileNav() {
    var menuBtn = document.getElementById('mobile-menu-toggle');
    var mobileMenu = document.getElementById('mobile-nav-drawer');
    if (!menuBtn || !mobileMenu) return;

    menuBtn.addEventListener('click', function () {
      var isOpen = mobileMenu.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
  }

  function initPasswordToggles() {
    var buttons = document.querySelectorAll('[data-toggle-target]');
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var targetId = btn.getAttribute('data-toggle-target');
        var input = document.getElementById(targetId);
        if (!input) return;

        var show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.textContent = show ? 'Hide' : 'Show';
        btn.setAttribute('aria-pressed', show ? 'true' : 'false');
        btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      });
    });
  }

  /* =========================================================
     1. SIGN IN PAGE (signin.html)
  ========================================================= */
  function initSignInPage() {
    var form = document.getElementById('signin-form');
    if (!form) return;

    var estimateBox = document.getElementById('signin-estimate-preview');
    var rawEstimate = null;
    try {
      rawEstimate = window.sessionStorage.getItem(ESTIMATE_KEY);
    } catch (_err) {
      rawEstimate = null;
    }
    if (rawEstimate && estimateBox) {
      var est = getStoredEstimate();
      document.getElementById('preview-bike-type').textContent = est.vehicleLabel;
      document.getElementById('preview-service').textContent = est.serviceTitle;
      document.getElementById('preview-price').textContent =
        formatRupees(est.minPrice) + ' – ' + formatRupees(est.maxPrice);
      estimateBox.classList.remove('hidden');
    }

    var emailInput = document.getElementById('signin-email');
    var passwordInput = document.getElementById('signin-password');
    var emailError = document.getElementById('signin-email-error');
    var passwordError = document.getElementById('signin-password-error');
    var submitBtn = form.querySelector('button[type="submit"]');
    var existingSessionBanner = document.getElementById(
      'existing-session-banner'
    );
    var existingSessionEmail = document.getElementById('existing-session-email');
    var logoutExistingBtn = document.getElementById('existing-logout-btn');

    apiFetch('/api/auth/me')
      .then(function (data) {
        if (data && data.user && data.user.email && existingSessionBanner) {
          existingSessionBanner.classList.remove('hidden');
          if (existingSessionEmail) {
            existingSessionEmail.textContent = data.user.email;
          }
        }
      })
      .catch(function () {});

    if (logoutExistingBtn) {
      logoutExistingBtn.addEventListener('click', function () {
        apiFetch('/api/auth/logout', { method: 'POST' })
          .then(function () {
            if (existingSessionBanner) {
              existingSessionBanner.classList.add('hidden');
            }
          })
          .catch(function () {});
      });
    }

    emailInput.addEventListener('input', function () {
      setFieldError(emailInput, emailError, '');
    });
    passwordInput.addEventListener('input', function () {
      setFieldError(passwordInput, passwordError, '');
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      var email = emailInput.value.trim();
      var password = passwordInput.value;
      var valid = true;

      if (!isValidEmail(email)) {
        setFieldError(
          emailInput,
          emailError,
          'Please enter a valid email address.'
        );
        valid = false;
      } else {
        setFieldError(emailInput, emailError, '');
      }

      if (!password || password.length < 6) {
        setFieldError(
          passwordInput,
          passwordError,
          'Password must be at least 6 characters.'
        );
        valid = false;
      } else {
        setFieldError(passwordInput, passwordError, '');
      }

      if (!valid) return;

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Signing In...';
      }

      apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email, password: password }),
      })
        .then(function () {
          window.location.href = '/booking.html';
        })
        .catch(function (err) {
          setFieldError(
            passwordInput,
            passwordError,
            err.message || 'Sign in failed. Please check your credentials.'
          );
        })
        .finally(function () {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Sign In';
          }
        });
    });
  }

  /* =========================================================
     2. CREATE ACCOUNT PAGE (create-account.html)
  ========================================================= */
  function initCreateAccountPage() {
    var form = document.getElementById('create-account-form');
    if (!form) return;

    var nameInput = document.getElementById('signup-name');
    var mobileInput = document.getElementById('signup-mobile');
    var emailInput = document.getElementById('signup-email');
    var passwordInput = document.getElementById('signup-password');
    var confirmInput = document.getElementById('signup-confirm');
    var submitBtn = form.querySelector('button[type="submit"]');

    var nameError = document.getElementById('signup-name-error');
    var mobileError = document.getElementById('signup-mobile-error');
    var emailError = document.getElementById('signup-email-error');
    var passwordError = document.getElementById('signup-password-error');
    var confirmError = document.getElementById('signup-confirm-error');
    var successBox = document.getElementById('signup-success');

    [
      [nameInput, nameError],
      [mobileInput, mobileError],
      [emailInput, emailError],
      [passwordInput, passwordError],
      [confirmInput, confirmError],
    ].forEach(function (pair) {
      pair[0].addEventListener('input', function () {
        setFieldError(pair[0], pair[1], '');
      });
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var valid = true;

      var fullName = nameInput.value.trim();
      var mobile = mobileInput.value.trim();
      var email = emailInput.value.trim();
      var password = passwordInput.value;
      var confirmPassword = confirmInput.value;

      if (fullName.length < 2) {
        setFieldError(nameInput, nameError, 'Please enter your full name.');
        valid = false;
      }
      if (!isValidIndianMobile(mobile)) {
        setFieldError(
          mobileInput,
          mobileError,
          'Enter a valid 10-digit mobile number.'
        );
        valid = false;
      }
      if (!isValidEmail(email)) {
        setFieldError(
          emailInput,
          emailError,
          'Please enter a valid email address.'
        );
        valid = false;
      }
      if (!password || password.length < 6) {
        setFieldError(
          passwordInput,
          passwordError,
          'Password must be at least 6 characters.'
        );
        valid = false;
      }
      if (confirmPassword !== password) {
        setFieldError(confirmInput, confirmError, 'Passwords do not match.');
        valid = false;
      }

      if (!valid) return;

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Creating Account...';
      }

      apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          fullName: fullName,
          mobile: mobile,
          email: email,
          password: password,
        }),
      })
        .then(function () {
          form.classList.add('hidden');
          if (successBox) {
            successBox.classList.remove('hidden');
          }
        })
        .catch(function (err) {
          setFieldError(
            emailInput,
            emailError,
            err.message || 'Could not create account.'
          );
        })
        .finally(function () {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Create Account';
          }
        });
    });
  }

  /* =========================================================
     3. FORGOT PASSWORD PAGE (forgot-password.html)
  ========================================================= */
  function initForgotPasswordPage() {
    var form = document.getElementById('forgot-password-form');
    if (!form) return;

    var emailInput = document.getElementById('forgot-email');
    var newPasswordInput = document.getElementById('forgot-new-password');
    var confirmPasswordInput = document.getElementById('forgot-confirm-password');
    var submitBtn = form.querySelector('button[type="submit"]');

    var emailError = document.getElementById('forgot-email-error');
    var newPasswordError = document.getElementById('forgot-new-password-error');
    var confirmPasswordError = document.getElementById(
      'forgot-confirm-password-error'
    );
    var successBox = document.getElementById('forgot-success');
    var successEmailText = document.getElementById('forgot-success-email');

    [
      [emailInput, emailError],
      [newPasswordInput, newPasswordError],
      [confirmPasswordInput, confirmPasswordError],
    ].forEach(function (pair) {
      pair[0].addEventListener('input', function () {
        setFieldError(pair[0], pair[1], '');
      });
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var valid = true;

      var email = emailInput.value.trim();
      var newPassword = newPasswordInput.value;
      var confirmPassword = confirmPasswordInput.value;

      if (!isValidEmail(email)) {
        setFieldError(
          emailInput,
          emailError,
          'Please enter a valid email address.'
        );
        valid = false;
      }
      if (!newPassword || newPassword.length < 6) {
        setFieldError(
          newPasswordInput,
          newPasswordError,
          'New password must be at least 6 characters.'
        );
        valid = false;
      }
      if (confirmPassword !== newPassword) {
        setFieldError(
          confirmPasswordInput,
          confirmPasswordError,
          'Passwords do not match.'
        );
        valid = false;
      }

      if (!valid) return;

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Updating Password...';
      }

      apiFetch('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email: email, newPassword: newPassword }),
      })
        .then(function () {
          form.classList.add('hidden');
          if (successEmailText) {
            successEmailText.textContent = email;
          }
          if (successBox) {
            successBox.classList.remove('hidden');
          }
        })
        .catch(function (err) {
          setFieldError(
            emailInput,
            emailError,
            err.message || 'Unable to reset password.'
          );
        })
        .finally(function () {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Reset Password';
          }
        });
    });
  }

  /* =========================================================
     4. BOOKING PAGE (booking.html)
  ========================================================= */
  function initBookingPage() {
    var form = document.getElementById('booking-flow-form');
    if (!form) return;

    var authGuardNotice = document.getElementById('auth-guard-notice');
    var bookingContent = document.getElementById('booking-page-content');
    var sessionUserLabel = document.getElementById('session-user-label');
    var logoutBtn = document.getElementById('logout-btn');

    var estimate = getStoredEstimate();
    var priceRangeText =
      formatRupees(estimate.minPrice) + ' – ' + formatRupees(estimate.maxPrice);

    document.getElementById('summary-bike-type').textContent =
      estimate.vehicleLabel;
    document.getElementById('summary-service').textContent =
      estimate.serviceTitle;
    document.getElementById('summary-duration').textContent =
      estimate.duration || '2 – 3 hrs';
    document.getElementById('summary-price-range').textContent = priceRangeText;

    var nameInput = document.getElementById('book-name');
    var phoneInput = document.getElementById('book-phone');
    var emailInput = document.getElementById('book-email');
    var plateInput = document.getElementById('book-plate');
    var modelInput = document.getElementById('book-model');
    var dateInput = document.getElementById('book-date');
    var timeInput = document.getElementById('book-time');
    var messageInput = document.getElementById('book-message');
    var submitBtn = document.getElementById('book-submit-btn');

    var nameError = document.getElementById('book-name-error');
    var phoneError = document.getElementById('book-phone-error');
    var emailError = document.getElementById('book-email-error');
    var plateError = document.getElementById('book-plate-error');
    var modelError = document.getElementById('book-model-error');
    var dateError = document.getElementById('book-date-error');
    var timeError = document.getElementById('book-time-error');
    var serverErrorBox = document.getElementById('book-server-error');

    var confirmationPanel = document.getElementById('booking-confirmation');
    var trackLinkEl = document.getElementById('conf-track-link');
    var printBtn = document.getElementById('print-booking-btn');
    var bookAnotherBtn = document.getElementById('book-another-btn');
    var stepBooking = document.getElementById('step-booking');
    var stepConfirmed = document.getElementById('step-confirmed');

    apiFetch('/api/auth/me')
      .then(function (data) {
        var user = data && data.user;
        if (!user || !user.email) {
          if (authGuardNotice) authGuardNotice.classList.remove('hidden');
          if (bookingContent) bookingContent.classList.add('hidden');
          window.setTimeout(function () {
            window.location.href = '/signin.html';
          }, 1200);
          return;
        }

        if (sessionUserLabel) {
          sessionUserLabel.textContent =
            user.fullName && user.fullName !== user.email
              ? user.fullName + ' (' + user.email + ')'
              : user.email;
        }

        if (user.fullName && !nameInput.value) nameInput.value = user.fullName;
        if (user.mobile && !phoneInput.value) phoneInput.value = user.mobile;
        if (user.email && !emailInput.value) emailInput.value = user.email;
      })
      .catch(function () {
        if (authGuardNotice) authGuardNotice.classList.remove('hidden');
        if (bookingContent) bookingContent.classList.add('hidden');
      });

    if (logoutBtn) {
      logoutBtn.addEventListener('click', function () {
        apiFetch('/api/auth/logout', { method: 'POST' })
          .catch(function () {})
          .finally(function () {
            window.location.href = '/signin.html';
          });
      });
    }

    var today = new Date();
    var todayIso = today.toISOString().split('T')[0];
    var tomorrow = new Date(today.getTime() + 86400000);
    var tomorrowIso = tomorrow.toISOString().split('T')[0];

    dateInput.setAttribute('min', todayIso);
    dateInput.value = tomorrowIso;

    [
      [nameInput, nameError],
      [phoneInput, phoneError],
      [emailInput, emailError],
      [plateInput, plateError],
      [modelInput, modelError],
      [dateInput, dateError],
      [timeInput, timeError],
    ].forEach(function (pair) {
      if (!pair[0]) return;
      pair[0].addEventListener('input', function () {
        setFieldError(pair[0], pair[1], '');
        if (serverErrorBox) serverErrorBox.classList.add('hidden');
      });
    });

    if (plateInput) {
      plateInput.addEventListener('input', function () {
        plateInput.value = plateInput.value.toUpperCase();
      });
    }

    var isSubmitting = false;

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (isSubmitting) return;

      var valid = true;
      var customerName = nameInput.value.trim();
      var phone = phoneInput.value.trim();
      var email = emailInput.value.trim();
      var vehicleNumber = plateInput ? plateInput.value.trim().toUpperCase() : '';
      var bikeModel = modelInput.value.trim();
      var preferredDate = dateInput.value;
      var preferredTime = timeInput.value;
      var additionalMessage = messageInput.value.trim();

      if (customerName.length < 2) {
        setFieldError(nameInput, nameError, 'Please enter your full name.');
        valid = false;
      }
      if (!isValidIndianMobile(phone)) {
        setFieldError(
          phoneInput,
          phoneError,
          'Enter a valid 10-digit mobile number (e.g. 98765 43210).'
        );
        valid = false;
      }
      if (!isValidEmail(email)) {
        setFieldError(
          emailInput,
          emailError,
          'Please enter a valid email address.'
        );
        valid = false;
      }
      if (vehicleNumber) {
        var cleanPlate = vehicleNumber.replace(/[^A-Z0-9]/g, '');
        if (cleanPlate.length < 6 || cleanPlate.length > 12) {
          setFieldError(
            plateInput,
            plateError,
            'Enter a valid registration number (e.g. TN-69-AB-1234).'
          );
          valid = false;
        }
      }
      if (bikeModel.length < 1) {
        setFieldError(
          modelInput,
          modelError,
          'Please enter your bike or scooter model.'
        );
        valid = false;
      }
      if (!preferredDate || preferredDate < todayIso) {
        setFieldError(
          dateInput,
          dateError,
          'Please select today or a future service date.'
        );
        valid = false;
      }
      if (!preferredTime) {
        setFieldError(
          timeInput,
          timeError,
          'Please choose a preferred time slot.'
        );
        valid = false;
      }

      if (!valid) return;

      isSubmitting = true;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Confirming Booking...';
      }

      apiFetch('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          customerName: customerName,
          phone: phone,
          email: email,
          vehicleNumber: vehicleNumber,
          bikeType: estimate.vehicleLabel,
          bikeCategory: estimate.vehicleCategory || 'motorcycle',
          bikeModel: bikeModel,
          serviceId: estimate.serviceId || 'general-service',
          estimatedMinPrice: estimate.minPrice,
          estimatedMaxPrice: estimate.maxPrice,
          bookingDate: preferredDate,
          preferredTime: preferredTime,
          notes: additionalMessage,
        }),
      })
        .then(function (data) {
          var booking = data.booking;
          document.getElementById('conf-booking-id').textContent =
            booking.bookingCode;
          document.getElementById('conf-service').textContent =
            booking.serviceTitle;
          document.getElementById('conf-bike-type').textContent =
            booking.bikeType;
          document.getElementById('conf-price-range').textContent =
            formatRupees(booking.estimatedMinPrice) +
            ' – ' +
            formatRupees(booking.estimatedMaxPrice);
          document.getElementById('conf-customer-name').textContent =
            booking.customerName;
          document.getElementById('conf-email').textContent = booking.email;
          document.getElementById('conf-phone').textContent = booking.phone;
          document.getElementById('conf-bike-model').textContent =
            booking.vehicleNumber
              ? booking.bikeModel + ' (' + booking.vehicleNumber + ')'
              : booking.bikeModel;
          document.getElementById('conf-datetime').textContent =
            booking.bookingDate + ' · ' + booking.preferredTime;
          document.getElementById('conf-message').textContent =
            booking.notes || 'None provided';

          if (trackLinkEl) {
            trackLinkEl.href =
              '/track?q=' +
              encodeURIComponent(booking.vehicleNumber || booking.bookingCode);
          }

          form.classList.add('hidden');
          confirmationPanel.classList.remove('hidden');

          if (stepBooking) {
            stepBooking.classList.remove('is-active');
            stepBooking.classList.add('is-done');
          }
          if (stepConfirmed) {
            stepConfirmed.classList.add('is-active');
          }
        })
        .catch(function (err) {
          if (serverErrorBox) {
            serverErrorBox.textContent =
              err.message || 'Could not confirm booking. Please try again.';
            serverErrorBox.classList.remove('hidden');
          }
        })
        .finally(function () {
          isSubmitting = false;
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Confirm Booking';
          }
        });
    });

    if (printBtn) {
      printBtn.addEventListener('click', function () {
        window.print();
      });
    }

    if (bookAnotherBtn) {
      bookAnotherBtn.addEventListener('click', function () {
        confirmationPanel.classList.add('hidden');
        form.classList.remove('hidden');
        messageInput.value = '';
        if (stepBooking) {
          stepBooking.classList.add('is-active');
          stepBooking.classList.remove('is-done');
        }
        if (stepConfirmed) {
          stepConfirmed.classList.remove('is-active');
        }
      });
    }
  }

  function bootstrap() {
    initMobileNav();
    initPasswordToggles();
    initSignInPage();
    initCreateAccountPage();
    initForgotPasswordPage();
    initBookingPage();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
