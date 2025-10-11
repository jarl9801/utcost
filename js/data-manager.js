/**
 * Data Manager Module for Cost Management Application
 * Handles all data CRUD operations and localStorage management
 */

import { CONFIG } from './config.js';
import { safeJSONParse, safeJSONStringify, showNotification, getCurrentDate } from './utils.js';

/**
 * Data structure interface for the application
 * @typedef {Object} AppData
 * @property {Array} gastos - List of expenses
 * @property {Array} personal - List of personnel
 * @property {Object} horas - Hours worked by personnel
 * @property {Array} proyectosGuardados - Saved projects
 * @property {string} timestamp - Last save timestamp
 */

/**
 * Saves application data to localStorage
 * @param {AppData} data - The application data to save
 * @returns {boolean} True if save was successful, false otherwise
 */
export function saveToLocalStorage(data) {
    try {
        if (!data || typeof data !== 'object') {
            console.error('Invalid data provided for saving');
            return false;
        }

        const dataToSave = {
            gastos: data.gastos || [],
            personal: data.personal || [],
            horas: data.horas || {},
            proyectosGuardados: data.proyectosGuardados || [],
            timestamp: new Date().toISOString()
        };

        const jsonString = safeJSONStringify(dataToSave);

        if (jsonString === null) {
            console.error('Failed to stringify data');
            return false;
        }

        localStorage.setItem(CONFIG.STORAGE_KEYS.APP_DATA, jsonString);

        // Verify the save was successful
        const savedData = localStorage.getItem(CONFIG.STORAGE_KEYS.APP_DATA);
        if (!savedData) {
            console.error('Data was not saved to localStorage');
            return false;
        }

        return true;
    } catch (error) {
        console.error('Error saving to localStorage:', error);
        return false;
    }
}

/**
 * Loads application data from localStorage
 * @returns {AppData|null} The loaded data or null if not found/error
 */
export function loadFromLocalStorage() {
    try {
        const savedData = localStorage.getItem(CONFIG.STORAGE_KEYS.APP_DATA);

        if (!savedData) {
            console.info('No saved data found in localStorage');
            return null;
        }

        const data = safeJSONParse(savedData);

        if (!data) {
            console.error('Failed to parse saved data');
            return null;
        }

        // Ensure all required properties exist
        return {
            gastos: Array.isArray(data.gastos) ? data.gastos : [],
            personal: Array.isArray(data.personal) ? data.personal : [],
            horas: typeof data.horas === 'object' && data.horas !== null ? data.horas : {},
            proyectosGuardados: Array.isArray(data.proyectosGuardados) ? data.proyectosGuardados : [],
            timestamp: data.timestamp || null
        };
    } catch (error) {
        console.error('Error loading from localStorage:', error);
        return null;
    }
}

/**
 * Exports application data to a JSON file
 * @param {AppData} data - The application data to export
 * @param {Object} reportData - Optional report data to include
 * @param {string} filename - Optional custom filename
 * @returns {boolean} True if export was successful, false otherwise
 */
export function exportToJSON(data, reportData = null, filename = null) {
    try {
        if (!data || typeof data !== 'object') {
            showNotification('No hay datos para exportar', 'error');
            return false;
        }

        const exportData = {
            gastos: data.gastos || [],
            personal: data.personal || [],
            horas: data.horas || {},
            proyectosGuardados: data.proyectosGuardados || [],
            generatedAt: new Date().toISOString(),
            summary: {
                totalGastos: (data.gastos || []).reduce((sum, g) => sum + (g.monto || 0), 0),
                totalPersonal: (data.personal || []).length,
                totalHoras: Object.values(data.horas || {}).reduce((sum, h) => sum + (h.horas || 0), 0),
                totalProyectos: (data.proyectosGuardados || []).length
            }
        };

        // Include report data if provided
        if (reportData && typeof reportData === 'object') {
            exportData.reportData = reportData;
        }

        const jsonString = safeJSONStringify(exportData);

        if (jsonString === null) {
            showNotification('Error al generar el archivo de exportación', 'error');
            return false;
        }

        // Create and download the file
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');

        a.href = url;
        a.download = filename || `reporte_costos_${getCurrentDate()}.json`;

        // Trigger download
        document.body.appendChild(a);
        a.click();

        // Cleanup
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        showNotification('Reporte exportado correctamente', 'success');
        return true;
    } catch (error) {
        console.error('Error exporting data:', error);
        showNotification('Error al exportar los datos', 'error');
        return false;
    }
}

/**
 * Imports application data from a JSON file
 * @param {File} file - The file object to import
 * @param {Function} onSuccess - Callback function on successful import
 * @param {Function} onError - Callback function on error
 */
export function importFromJSON(file, onSuccess, onError) {
    if (!file) {
        const error = 'No se proporcionó ningún archivo';
        console.error(error);
        if (onError) onError(error);
        showNotification('No se seleccionó ningún archivo', 'error');
        return;
    }

    // Validate file type
    if (!file.type.includes('json') && !file.name.endsWith('.json')) {
        const error = 'El archivo debe ser de tipo JSON';
        console.error(error);
        if (onError) onError(error);
        showNotification('Por favor, seleccione un archivo JSON válido', 'error');
        return;
    }

    const reader = new FileReader();

    reader.onload = (e) => {
        try {
            const content = e.target.result;
            const data = safeJSONParse(content);

            if (!data) {
                throw new Error('El archivo JSON no es válido');
            }

            // Validate data structure
            const importedData = {
                gastos: Array.isArray(data.gastos) ? data.gastos : [],
                personal: Array.isArray(data.personal) ? data.personal : [],
                horas: typeof data.horas === 'object' && data.horas !== null ? data.horas : {},
                proyectosGuardados: Array.isArray(data.proyectosGuardados) ? data.proyectosGuardados : []
            };

            // Call success callback with imported data
            if (onSuccess) {
                onSuccess(importedData);
            }

            showNotification('Datos cargados correctamente', 'success');
        } catch (error) {
            console.error('Error importing data:', error);
            if (onError) onError(error.message);
            showNotification('Error al cargar el archivo', 'error');
        }
    };

    reader.onerror = () => {
        const error = 'Error al leer el archivo';
        console.error(error, reader.error);
        if (onError) onError(error);
        showNotification('Error al leer el archivo', 'error');
    };

    reader.readAsText(file);
}

/**
 * Clears all application data from localStorage
 * @returns {boolean} True if clear was successful, false otherwise
 */
export function clearLocalStorage() {
    try {
        localStorage.removeItem(CONFIG.STORAGE_KEYS.APP_DATA);
        return true;
    } catch (error) {
        console.error('Error clearing localStorage:', error);
        return false;
    }
}

/**
 * Gets the size of data stored in localStorage
 * @returns {number} Size in bytes
 */
export function getStorageSize() {
    try {
        const data = localStorage.getItem(CONFIG.STORAGE_KEYS.APP_DATA);
        if (!data) return 0;

        // Calculate size in bytes (each character in UTF-16 is 2 bytes)
        return new Blob([data]).size;
    } catch (error) {
        console.error('Error calculating storage size:', error);
        return 0;
    }
}

/**
 * Creates a backup of current data
 * @param {AppData} data - The application data to backup
 * @returns {string|null} JSON string backup or null if failed
 */
export function createBackup(data) {
    try {
        if (!data || typeof data !== 'object') {
            console.error('Invalid data provided for backup');
            return null;
        }

        const backupData = {
            ...data,
            backupDate: new Date().toISOString(),
            version: '1.0'
        };

        return safeJSONStringify(backupData);
    } catch (error) {
        console.error('Error creating backup:', error);
        return null;
    }
}

/**
 * Restores data from a backup string
 * @param {string} backupString - The backup JSON string
 * @returns {AppData|null} Restored data or null if failed
 */
export function restoreFromBackup(backupString) {
    try {
        if (!backupString || typeof backupString !== 'string') {
            console.error('Invalid backup string provided');
            return null;
        }

        const data = safeJSONParse(backupString);

        if (!data) {
            console.error('Failed to parse backup data');
            return null;
        }

        return {
            gastos: Array.isArray(data.gastos) ? data.gastos : [],
            personal: Array.isArray(data.personal) ? data.personal : [],
            horas: typeof data.horas === 'object' && data.horas !== null ? data.horas : {},
            proyectosGuardados: Array.isArray(data.proyectosGuardados) ? data.proyectosGuardados : []
        };
    } catch (error) {
        console.error('Error restoring from backup:', error);
        return null;
    }
}

/**
 * Validates the structure of application data
 * @param {*} data - Data to validate
 * @returns {Object} Validation result with isValid flag and errors array
 */
export function validateDataStructure(data) {
    const result = {
        isValid: true,
        errors: []
    };

    if (!data || typeof data !== 'object') {
        result.isValid = false;
        result.errors.push('Data must be an object');
        return result;
    }

    // Validate gastos
    if (data.gastos !== undefined && !Array.isArray(data.gastos)) {
        result.isValid = false;
        result.errors.push('gastos must be an array');
    }

    // Validate personal
    if (data.personal !== undefined && !Array.isArray(data.personal)) {
        result.isValid = false;
        result.errors.push('personal must be an array');
    }

    // Validate horas
    if (data.horas !== undefined && (typeof data.horas !== 'object' || data.horas === null)) {
        result.isValid = false;
        result.errors.push('horas must be an object');
    }

    // Validate proyectosGuardados
    if (data.proyectosGuardados !== undefined && !Array.isArray(data.proyectosGuardados)) {
        result.isValid = false;
        result.errors.push('proyectosGuardados must be an array');
    }

    return result;
}

/**
 * Automatically saves data with debouncing to prevent excessive saves
 */
let autoSaveTimeout = null;

export function autoSave(data, delay = 1000) {
    if (autoSaveTimeout) {
        clearTimeout(autoSaveTimeout);
    }

    autoSaveTimeout = setTimeout(() => {
        const success = saveToLocalStorage(data);
        if (success) {
            console.info('Data auto-saved successfully');
        }
    }, delay);
}
