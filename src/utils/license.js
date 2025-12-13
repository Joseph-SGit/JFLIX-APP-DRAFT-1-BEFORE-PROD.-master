import axios from 'axios';

const VALIDATION_ENDPOINT = "https://script.google.com/macros/s/AKfycbzyww8kP31Y0lN2SL_-4ZgOpa8bieDt25DzEM2Gsu9W2pIdlJnK-3iH8TmIj3lkeL-5VQ/exec";
const STORAGE_KEY_VERIFIED = "jflix_status_verified";
const STORAGE_KEY_LICENSE = "jflix_license_key";

/**
 * Validates a license key against the backend (Activation).
 * @param {string} key - The license key to validate.
 * @returns {Promise<{success: boolean, message: string}>}
 */
export const validateLicenseKey = async (key) => {
    try {
        const response = await axios.post(VALIDATION_ENDPOINT, JSON.stringify({
            license_key: key,
            action: 'activate'
        }), {
            headers: { 'Content-Type': 'text/plain' }
        });

        const data = response.data;

        if (data.status === 'valid') {
            localStorage.setItem(STORAGE_KEY_VERIFIED, 'true');
            localStorage.setItem(STORAGE_KEY_LICENSE, key);
            return { success: true, message: data.message };
        } else {
            return { success: false, message: data.message || "Invalid license key." };
        }
    } catch (error) {
        return handleLicenseError(error);
    }
};

/**
 * Checks the status of the current license key (Verification).
 * If revoked, it clears the activation status.
 * @returns {Promise<{isValid: boolean, isRevoked: boolean}>}
 */
export const verifyLicenseStatus = async () => {
    const key = localStorage.getItem(STORAGE_KEY_LICENSE);
    if (!key) return { isValid: false, isRevoked: false };

    try {
        const response = await axios.post(VALIDATION_ENDPOINT, JSON.stringify({
            license_key: key,
            action: 'check'
        }), {
            headers: { 'Content-Type': 'text/plain' }
        });

        const data = response.data;

        if (data.status === 'revoked') {
            // REVOKED!
            localStorage.removeItem(STORAGE_KEY_VERIFIED);
            localStorage.removeItem(STORAGE_KEY_LICENSE);
            return { isValid: false, isRevoked: true };
        }

        if (data.status === 'valid') {
            return { isValid: true, isRevoked: false };
        }

        // If unknown status, assume valid to avoid blocking users on glitch, 
        // unless it explicitly says invalid (which shouldn't happen for a saved active key)
        return { isValid: true, isRevoked: false };

    } catch (error) {
        // network error etc, fail open (allow access) to prevent locking out offline users
        console.warn("License check failed (network), skipping revocation check.");
        return { isValid: true, isRevoked: false };
    }
};

/**
 * Checks if the app is already locally activated.
 * @returns {boolean}
 */
export const isAppActivated = () => {
    return localStorage.getItem(STORAGE_KEY_VERIFIED) === 'true';
};

const handleLicenseError = (error) => {
    console.error("License validation error:", error);
    let message = "Connection error. Please check your internet.";

    if (error.response) {
        const data = error.response.data;
        if (typeof data === 'string' && (data.includes('<html>') || data.includes('__test'))) {
            message = "Backend Error: The hosting provider is blocking the API request.";
        } else if (data?.message) {
            message = data.message;
        } else {
            message = `Server Error (${error.response.status})`;
        }
    } else if (error.request) {
        message = "Network Error: Unable to reach the validation server.";
    }

    return { success: false, message: message };
};
