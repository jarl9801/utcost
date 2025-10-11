// Configuration constants for Cost Management Application
export const CONFIG = {
    // Default margin percentage
    DEFAULT_MARGIN: 25,

    // Expense categories
    EXPENSE_CATEGORIES: [
        'Vivienda / Renta',
        'Herramientas',
        'Transporte / Combustible',
        'Servicios Públicos',
        'Marketing',
        'Seguros',
        'Mantenimiento',
        'Capacitación',
        'Otros'
    ],

    // Personnel types
    PERSONNEL_TYPES: {
        TECNICO: { value: 'tecnico', label: 'Técnico (Costo Directo)', badge: 'badge-tecnico' },
        ADMIN: { value: 'admin', label: 'Administrativo (Costo Indirecto)', badge: 'badge-admin' },
        SUPERVISOR: { value: 'supervisor', label: 'Supervisor', badge: 'badge-supervisor' }
    },

    // Storage keys
    STORAGE_KEYS: {
        APP_DATA: 'costosApp_data'
    },

    // Chart colors
    CHART_COLORS: {
        primary: '#6366f1',
        success: '#22c55e',
        warning: '#eab308',
        danger: '#ef4444',
        info: '#3b82f6',
        purple: '#a855f7',
        orange: '#f97316',
        cyan: '#22d3ee',
        pink: '#db2777'
    },

    // Chart color palettes
    CHART_PALETTES: {
        main: ['#6366f1', '#22c55e', '#eab308', '#ef4444', '#3b82f6', '#a855f7', '#f97316', '#22d3ee'],
        expenses: ['#6366f1', '#22c55e', '#eab308', '#ef4444', '#3b82f6', '#a855f7', '#f97316', '#22d3ee', '#db2777'],
        gradient: [
            'rgba(99, 102, 241, 0.8)',
            'rgba(34, 197, 94, 0.8)',
            'rgba(234, 179, 8, 0.8)',
            'rgba(239, 68, 68, 0.8)'
        ]
    },

    // Form validation
    VALIDATION: {
        MIN_HOURS: 1,
        MAX_HOURS_PER_MONTH: 744,
        MIN_EFFICIENCY: 0,
        MAX_EFFICIENCY: 100,
        DEFAULT_EFFICIENCY: 85,
        MIN_MARGIN: 10,
        MAX_MARGIN: 100
    },

    // Notification durations (in milliseconds)
    NOTIFICATION_DURATION: 3000,

    // Chart default options
    CHART_DEFAULTS: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                labels: {
                    color: '#d1d5db',
                    font: { family: 'Inter, sans-serif' }
                }
            }
        }
    }
};
