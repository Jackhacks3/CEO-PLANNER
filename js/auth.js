/**
 * CEO Personal OS - Authentication Guard
 * Include this script on all protected pages
 */

(function() {
  'use strict';

  const AUTH_STORAGE_KEY = 'ceo_os_session';
  const EXPIRES_STORAGE_KEY = 'ceo_os_expires';
  const ACCESS_PAGE = '/access.html';

  // Don't run auth check on access page
  if (window.location.pathname.endsWith('access.html')) {
    return;
  }

  // Check for session token
  const sessionToken = localStorage.getItem(AUTH_STORAGE_KEY);
  const expiresAt = localStorage.getItem(EXPIRES_STORAGE_KEY);

  // No session - redirect to access page
  if (!sessionToken) {
    redirectToAccess();
    return;
  }

  // Check if session expired (client-side check)
  if (expiresAt && new Date(expiresAt) < new Date()) {
    clearSession();
    redirectToAccess();
    return;
  }

  // Verify session with server (async, don't block page load)
  verifySessionAsync(sessionToken);

  function redirectToAccess() {
    // Store intended destination
    sessionStorage.setItem('ceo_os_redirect', window.location.href);
    window.location.href = ACCESS_PAGE;
  }

  function clearSession() {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    localStorage.removeItem(EXPIRES_STORAGE_KEY);
  }

  async function verifySessionAsync(token) {
    try {
      const response = await fetch('/api/verify-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionToken: token })
      });

      const data = await response.json();

      if (!data.valid) {
        clearSession();
        redirectToAccess();
      }
    } catch (error) {
      // On network error, allow offline access if session hasn't expired
      // This provides a better UX for intermittent connectivity
      console.warn('Session verification failed, allowing cached access');
    }
  }

  // Expose logout function globally
  window.ceoOsLogout = function() {
    clearSession();
    window.location.href = ACCESS_PAGE;
  };

  // Add logout link to page if it exists
  document.addEventListener('DOMContentLoaded', function() {
    const logoutLink = document.getElementById('logout-link');
    if (logoutLink) {
      logoutLink.addEventListener('click', function(e) {
        e.preventDefault();
        window.ceoOsLogout();
      });
    }
  });
})();
