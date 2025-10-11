/**
 * Utility Functions for Cost Management Application
 * Contains helper functions for formatting, notifications, and date operations
 */

/**
 * Formats a number as currency in Euros (EUR)
 * @param {number} amount - The amount to format
 * @param {string} locale - The locale to use for formatting (default: 'de-DE')
 * @returns {string} Formatted currency string (e.g., "1.234,56 €")
 */
export function formatCurrency(amount, locale = 'de-DE') {
    if (typeof amount !== 'number' || isNaN(amount)) {
        return '0,00 €';
    }

    return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: 'EUR',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(amount);
}

/**
 * Formats a date string to a localized date format
 * @param {string|Date} date - The date to format
 * @param {string} locale - The locale to use for formatting (default: 'de-DE')
 * @returns {string} Formatted date string (e.g., "25. Sep. 2023")
 */
export function formatDate(date, locale = 'de-DE') {
    if (!date) {
        return '';
    }

    try {
        const dateObj = date instanceof Date ? date : new Date(date);

        if (isNaN(dateObj.getTime())) {
            return '';
        }

        return new Intl.DateTimeFormat(locale, {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        }).format(dateObj);
    } catch (error) {
        console.error('Error formatting date:', error);
        return '';
    }
}

/**
 * Formats a date string to show only month and year
 * @param {string|Date} date - The date to format
 * @param {string} locale - The locale to use for formatting (default: 'es-CO')
 * @returns {string} Formatted month-year string (e.g., "Septiembre 2023")
 */
export function formatMonthYear(date, locale = 'de-DE') {
    if (!date) {
        return '';
    }

    try {
        const dateObj = date instanceof Date ? date : new Date(date + '-01');

        if (isNaN(dateObj.getTime())) {
            return '';
        }

        return new Intl.DateTimeFormat(locale, {
            year: 'numeric',
            month: 'long'
        }).format(dateObj);
    } catch (error) {
        console.error('Error formatting month-year:', error);
        return '';
    }
}

/**
 * Displays a notification message to the user
 * @param {string} message - The message to display
 * @param {string} type - The notification type ('success', 'error', 'warning', 'info')
 * @param {number} duration - Duration in milliseconds (default: 3000)
 */
export function showNotification(message, type = 'success', duration = 3000) {
    const notification = document.getElementById('notification');
    const text = document.getElementById('notification-text');

    if (!notification || !text) {
        console.warn('Notification elements not found in DOM');
        return;
    }

    text.textContent = message;
    notification.className = `notification ${type} show`;

    setTimeout(() => {
        notification.classList.remove('show');
    }, duration);
}

/**
 * Gets the current month in YYYY-MM format
 * @returns {string} Current month (e.g., "2023-09")
 */
export function getCurrentMonth() {
    return new Date().toISOString().slice(0, 7);
}

/**
 * Gets the current date in YYYY-MM-DD format
 * @returns {string} Current date (e.g., "2023-09-25")
 */
export function getCurrentDate() {
    return new Date().toISOString().slice(0, 10);
}

/**
 * Generates a unique ID based on current timestamp
 * @param {boolean} asString - Whether to return the ID as a string (default: false)
 * @returns {number|string} Unique ID
 */
export function generateId(asString = false) {
    const id = Date.now();
    return asString ? id.toString() : id;
}

/**
 * Validates if a value is a valid number and greater than zero
 * @param {*} value - The value to validate
 * @returns {boolean} True if valid positive number
 */
export function isValidPositiveNumber(value) {
    const num = parseFloat(value);
    return !isNaN(num) && num > 0;
}

/**
 * Calculates percentage with safe division
 * @param {number} part - The part value
 * @param {number} total - The total value
 * @param {number} decimals - Number of decimal places (default: 1)
 * @returns {number} Percentage value
 */
export function calculatePercentage(part, total, decimals = 1) {
    if (total === 0 || isNaN(total) || isNaN(part)) {
        return 0;
    }
    return parseFloat(((part / total) * 100).toFixed(decimals));
}

/**
 * Formats a number with thousands separators
 * @param {number} value - The number to format
 * @param {string} locale - The locale to use (default: 'es-CO')
 * @returns {string} Formatted number string
 */
export function formatNumber(value, locale = 'es-CO') {
    if (typeof value !== 'number' || isNaN(value)) {
        return '0';
    }
    return new Intl.NumberFormat(locale).format(value);
}

/**
 * Debounce function to limit function call frequency
 * @param {Function} func - The function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} Debounced function
 */
export function debounce(func, wait = 300) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * Safely parses a JSON string with error handling
 * @param {string} jsonString - The JSON string to parse
 * @param {*} defaultValue - Default value if parsing fails (default: null)
 * @returns {*} Parsed object or default value
 */
export function safeJSONParse(jsonString, defaultValue = null) {
    try {
        return JSON.parse(jsonString);
    } catch (error) {
        console.error('Error parsing JSON:', error);
        return defaultValue;
    }
}

/**
 * Safely stringifies an object to JSON with error handling
 * @param {*} obj - The object to stringify
 * @param {number} indent - Number of spaces for indentation (default: 2)
 * @returns {string|null} JSON string or null if failed
 */
export function safeJSONStringify(obj, indent = 2) {
    try {
        return JSON.stringify(obj, null, indent);
    } catch (error) {
        console.error('Error stringifying JSON:', error);
        return null;
    }
}
