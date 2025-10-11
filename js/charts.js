/**
 * Chart Management Module
 * Handles all Chart.js visualizations for the Cost Management Application
 *
 * @module charts
 * @requires chart.js
 * @requires ./config.js
 */

import { CONFIG } from './config.js';

/**
 * ChartManager - Manages all chart instances and provides methods to create, update, and destroy charts
 * @class
 */
export class ChartManager {
    constructor() {
        this.charts = {};
        this.defaultOptions = this.getDefaultChartOptions();
    }

    /**
     * Get default Chart.js options for consistent styling
     * @returns {Object} Default chart configuration
     */
    getDefaultChartOptions() {
        return {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: {
                        color: '#d1d5db',
                        font: {
                            family: 'Inter, sans-serif',
                            size: 12
                        }
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(31, 41, 55, 0.9)',
                    titleColor: '#d1d5db',
                    bodyColor: '#d1d5db',
                    borderColor: CONFIG.CHART_COLORS.primary,
                    borderWidth: 1,
                    cornerRadius: 6,
                    padding: 12
                }
            }
        };
    }

    /**
     * Destroy a specific chart instance
     * @param {string} chartName - Name of the chart to destroy
     */
    destroyChart(chartName) {
        if (this.charts[chartName]) {
            this.charts[chartName].destroy();
            this.charts[chartName] = null;
        }
    }

    /**
     * Destroy all chart instances
     */
    destroyAllCharts() {
        Object.keys(this.charts).forEach(chartName => {
            this.destroyChart(chartName);
        });
    }

    /**
     * Update a specific chart with new data
     * @param {string} chartName - Name of the chart to update
     * @param {Object} newData - New data for the chart
     */
    updateChart(chartName, newData) {
        if (this.charts[chartName]) {
            this.charts[chartName].data = newData;
            this.charts[chartName].update();
        }
    }

    /**
     * Generate Cost Structure Chart (Doughnut)
     * Shows the distribution of direct vs indirect costs
     *
     * @param {Array} gastos - Array of expense objects
     * @param {Array} personal - Array of personnel objects
     * @returns {Chart|null} Chart instance or null if no data
     */
    generarGraficaEstructuraCostos(gastos, personal) {
        const container = document.getElementById('estructura-costos-container');
        if (!container) return null;

        // Clear loading and create canvas
        container.innerHTML = '<canvas id="estructura-costos-chart"></canvas>';
        const ctx = document.getElementById('estructura-costos-chart');
        if (!ctx) return null;

        const totalIndirectos = gastos.reduce((sum, g) => sum + g.monto, 0);
        const totalDirectos = personal.filter(p => p.tipo === 'tecnico').reduce((sum, p) => sum + p.salario, 0);

        // Early return if no data
        if (totalIndirectos === 0 && totalDirectos === 0) {
            container.innerHTML = '<div class="chart-loading">No hay datos de costos</div>';
            return null;
        }

        const data = [totalDirectos, totalIndirectos];
        const labels = ['Costos Directos', 'Costos Indirectos'];
        const total = totalDirectos + totalIndirectos;

        // Destroy existing chart
        this.destroyChart('estructuraCostos');

        this.charts.estructuraCostos = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: [CONFIG.CHART_COLORS.info, CONFIG.CHART_COLORS.orange],
                    borderColor: '#1f2937',
                    borderWidth: 2,
                    hoverBackgroundColor: ['#2563eb', '#ea580c'],
                    hoverBorderWidth: 3
                }]
            },
            options: {
                ...this.defaultOptions,
                animation: { duration: 600 },
                cutout: '60%',
                plugins: {
                    ...this.defaultOptions.plugins,
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: '#d1d5db',
                            padding: 15,
                            font: { size: 12 },
                            usePointStyle: true,
                            pointStyle: 'circle'
                        }
                    },
                    tooltip: {
                        ...this.defaultOptions.plugins.tooltip,
                        callbacks: {
                            label: function(context) {
                                const percentage = ((context.raw / total) * 100).toFixed(1);
                                return `${context.label}: $${context.raw.toLocaleString()} (${percentage}%)`;
                            },
                            afterLabel: function(context) {
                                if (context.dataIndex === 1 && totalDirectos > 0) {
                                    const ratio = (totalIndirectos / totalDirectos * 100).toFixed(1);
                                    return `Relación: ${ratio}% de los directos`;
                                }
                                return '';
                            }
                        }
                    }
                }
            }
        });

        return this.charts.estructuraCostos;
    }

    /**
     * Generate Expenses by Category Chart (Doughnut)
     * Shows the distribution of expenses across different categories
     *
     * @param {Array} gastos - Array of expense objects
     * @returns {Chart|null} Chart instance or null if no data
     */
    generarGraficaGastosPorCategoria(gastos) {
        const container = document.getElementById('gastos-container');
        if (!container) return null;

        // Clear loading and create canvas
        container.innerHTML = '<canvas id="gastos-chart"></canvas>';
        const ctx = document.getElementById('gastos-chart');
        if (!ctx) return null;

        // Early return if no data
        if (gastos.length === 0) {
            container.innerHTML = '<div class="chart-loading">No hay gastos para analizar</div>';
            return null;
        }

        const gastosPorCategoria = gastos.reduce((acc, gasto) => {
            acc[gasto.categoria] = (acc[gasto.categoria] || 0) + gasto.monto;
            return acc;
        }, {});

        const labels = Object.keys(gastosPorCategoria);
        const data = Object.values(gastosPorCategoria);
        const backgroundColors = CONFIG.CHART_PALETTES.expenses;

        // Destroy existing chart
        this.destroyChart('gastos');

        this.charts.gastos = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels,
                datasets: [{
                    label: 'Distribución de Gastos',
                    data,
                    backgroundColor: backgroundColors.slice(0, labels.length),
                    borderColor: '#1f2937',
                    borderWidth: 2,
                    hoverBackgroundColor: backgroundColors.slice(0, labels.length).map(color => color + 'dd'),
                    hoverBorderWidth: 3
                }]
            },
            options: {
                ...this.defaultOptions,
                animation: { duration: 500 },
                cutout: '50%',
                plugins: {
                    ...this.defaultOptions.plugins,
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: '#d1d5db',
                            padding: 10,
                            font: { size: 10 },
                            boxWidth: 10,
                            usePointStyle: true
                        }
                    },
                    tooltip: {
                        ...this.defaultOptions.plugins.tooltip,
                        callbacks: {
                            label: function(context) {
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = Math.round((context.raw / total) * 100);
                                return `${context.label}: $${context.raw.toFixed(2)} (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });

        return this.charts.gastos;
    }

    /**
     * Generate Productivity Chart (Scatter)
     * Shows the relationship between hours worked and cost per hour for each technician
     *
     * @param {Array} personal - Array of personnel objects
     * @param {Object} horas - Object containing hour records
     * @param {Object} reportData - Report data with cost calculations
     * @returns {Chart|null} Chart instance or null if no data
     */
    generarGraficaProductividad(personal, horas, reportData) {
        const container = document.getElementById('productividad-container');
        if (!container) return null;

        // Clear loading and create canvas
        container.innerHTML = '<canvas id="productividad-chart"></canvas>';
        const ctx = document.getElementById('productividad-chart');
        if (!ctx) return null;

        const tecnicos = personal.filter(p => p.tipo === 'tecnico');

        // Early return if no data
        if (tecnicos.length === 0) {
            container.innerHTML = '<div class="chart-loading">No hay técnicos para analizar</div>';
            return null;
        }

        const data = tecnicos.map(tecnico => {
            const horasRegistradas = Object.values(horas)
                .filter(h => h.tecnicoId == tecnico.id)
                .reduce((sum, h) => sum + h.horas, 0);
            const costoHora = reportData.costosTecnicos[tecnico.id]?.costoTotalHora || 0;
            return { x: horasRegistradas, y: costoHora, label: tecnico.nombre };
        });

        // Destroy existing chart
        this.destroyChart('productividad');

        this.charts.productividad = new Chart(ctx, {
            type: 'scatter',
            data: {
                datasets: [{
                    label: 'Costo vs Productividad',
                    data: data,
                    backgroundColor: CONFIG.CHART_COLORS.primary,
                    borderColor: '#4f46e5',
                    pointRadius: 6,
                    pointHoverRadius: 8,
                    pointHoverBackgroundColor: '#4338ca',
                    pointHoverBorderColor: '#ffffff',
                    pointHoverBorderWidth: 2
                }]
            },
            options: {
                ...this.defaultOptions,
                animation: { duration: 600 },
                plugins: {
                    ...this.defaultOptions.plugins,
                    legend: { display: false },
                    tooltip: {
                        ...this.defaultOptions.plugins.tooltip,
                        callbacks: {
                            title: function(context) {
                                return context[0].raw.label;
                            },
                            label: function(context) {
                                return `Horas: ${context.raw.x} | Costo/h: $${context.raw.y.toFixed(2)}`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        title: {
                            display: true,
                            text: 'Horas Productivas',
                            color: '#9ca3af',
                            font: { size: 11 }
                        },
                        grid: {
                            color: '#374151',
                            drawBorder: false
                        },
                        ticks: {
                            color: '#9ca3af',
                            font: { size: 10 }
                        }
                    },
                    y: {
                        title: {
                            display: true,
                            text: 'Costo por Hora ($)',
                            color: '#9ca3af',
                            font: { size: 11 }
                        },
                        grid: {
                            color: '#374151',
                            drawBorder: false
                        },
                        ticks: {
                            color: '#9ca3af',
                            font: { size: 10 },
                            callback: function(value) {
                                return '$' + value.toFixed(0);
                            }
                        }
                    }
                }
            }
        });

        return this.charts.productividad;
    }

    /**
     * Generate Cost Trend Chart (Bar)
     * Shows monthly cost trends over time
     *
     * @param {Array} gastos - Array of expense objects
     * @returns {Chart|null} Chart instance or null if no data
     */
    generarGraficaTendenciaCostos(gastos) {
        const container = document.getElementById('tendencia-container');
        if (!container) return null;

        // Clear loading and create canvas
        container.innerHTML = '<canvas id="tendencia-costos-chart"></canvas>';
        const ctx = document.getElementById('tendencia-costos-chart');
        if (!ctx) return null;

        // Early return if no data
        if (gastos.length === 0) {
            container.innerHTML = '<div class="chart-loading">No hay datos para mostrar tendencia</div>';
            return null;
        }

        const gastosPorMes = gastos.reduce((acc, gasto) => {
            const mes = gasto.fecha || new Date().toISOString().slice(0, 7);
            acc[mes] = (acc[mes] || 0) + gasto.monto;
            return acc;
        }, {});

        const labels = Object.keys(gastosPorMes).sort().slice(-12); // Last 12 months max
        const data = labels.map(mes => gastosPorMes[mes]);

        // Destroy existing chart
        this.destroyChart('tendencia');

        this.charts.tendencia = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels.map(mes => new Date(mes + '-01').toLocaleDateString('es-ES', { month: 'short', year: '2-digit' })),
                datasets: [{
                    label: 'Costos Mensuales',
                    data: data,
                    backgroundColor: 'rgba(99, 102, 241, 0.8)',
                    borderColor: CONFIG.CHART_COLORS.primary,
                    borderWidth: 1,
                    borderRadius: 4,
                    borderSkipped: false,
                    hoverBackgroundColor: 'rgba(99, 102, 241, 0.9)',
                    hoverBorderColor: '#4f46e5'
                }]
            },
            options: {
                ...this.defaultOptions,
                animation: { duration: 700 },
                plugins: {
                    ...this.defaultOptions.plugins,
                    legend: { display: false },
                    tooltip: {
                        ...this.defaultOptions.plugins.tooltip,
                        callbacks: {
                            label: function(context) {
                                return `Costos: $${context.raw.toFixed(2)}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: '#374151',
                            drawBorder: false
                        },
                        ticks: {
                            color: '#9ca3af',
                            font: { size: 10 },
                            callback: function(value) {
                                return '$' + value.toLocaleString();
                            }
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        },
                        ticks: {
                            color: '#9ca3af',
                            font: { size: 10 }
                        }
                    }
                }
            }
        });

        return this.charts.tendencia;
    }

    /**
     * Generate Technician Efficiency Chart (Bar or Radar)
     * Shows efficiency metrics for each technician
     *
     * @param {Array} personal - Array of personnel objects
     * @param {Object} horas - Object containing hour records
     * @returns {Chart|null} Chart instance or null if no data
     */
    generarGraficaEficienciaTecnicos(personal, horas) {
        const container = document.getElementById('eficiencia-container');
        if (!container) return null;

        // Clear loading and create canvas
        container.innerHTML = '<canvas id="eficiencia-tecnicos-chart"></canvas>';
        const ctx = document.getElementById('eficiencia-tecnicos-chart');
        if (!ctx) return null;

        const tecnicos = personal.filter(p => p.tipo === 'tecnico');

        // Early return if no data
        if (tecnicos.length === 0) {
            container.innerHTML = '<div class="chart-loading">No hay técnicos para analizar</div>';
            return null;
        }

        const data = tecnicos.map(tecnico => {
            const eficiencias = Object.values(horas)
                .filter(h => h.tecnicoId == tecnico.id)
                .map(h => h.eficiencia);
            const promedio = eficiencias.length > 0 ?
                eficiencias.reduce((sum, e) => sum + e, 0) / eficiencias.length : 0;
            return promedio;
        });

        const labels = tecnicos.map(t => t.nombre.split(' ')[0]); // Only first name for space

        // Destroy existing chart
        this.destroyChart('eficiencia');

        // Use bar chart if more than 5 technicians for better readability
        const chartType = tecnicos.length > 5 ? 'bar' : 'radar';

        if (chartType === 'bar') {
            this.charts.eficiencia = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: labels,
                    datasets: [{
                        label: 'Eficiencia Promedio (%)',
                        data: data,
                        backgroundColor: 'rgba(99, 102, 241, 0.8)',
                        borderColor: CONFIG.CHART_COLORS.primary,
                        borderWidth: 1,
                        borderRadius: 4,
                        hoverBackgroundColor: 'rgba(99, 102, 241, 0.9)'
                    }]
                },
                options: {
                    ...this.defaultOptions,
                    animation: { duration: 800 },
                    plugins: {
                        ...this.defaultOptions.plugins,
                        legend: { display: false },
                        tooltip: {
                            ...this.defaultOptions.plugins.tooltip,
                            callbacks: {
                                label: function(context) {
                                    return `Eficiencia: ${context.raw.toFixed(1)}%`;
                                }
                            }
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            max: 100,
                            grid: {
                                color: '#374151',
                                drawBorder: false
                            },
                            ticks: {
                                color: '#9ca3af',
                                font: { size: 10 },
                                callback: function(value) {
                                    return value + '%';
                                }
                            }
                        },
                        x: {
                            grid: { display: false },
                            ticks: {
                                color: '#9ca3af',
                                font: { size: 10 }
                            }
                        }
                    }
                }
            });
        } else {
            this.charts.eficiencia = new Chart(ctx, {
                type: 'radar',
                data: {
                    labels: labels,
                    datasets: [{
                        label: 'Eficiencia Promedio',
                        data: data,
                        backgroundColor: 'rgba(99, 102, 241, 0.2)',
                        borderColor: CONFIG.CHART_COLORS.primary,
                        borderWidth: 2,
                        pointBackgroundColor: CONFIG.CHART_COLORS.primary,
                        pointBorderColor: '#ffffff',
                        pointHoverBackgroundColor: '#ffffff',
                        pointHoverBorderColor: CONFIG.CHART_COLORS.primary,
                        pointRadius: 4,
                        pointHoverRadius: 6
                    }]
                },
                options: {
                    ...this.defaultOptions,
                    animation: { duration: 800 },
                    plugins: {
                        ...this.defaultOptions.plugins,
                        legend: { display: false },
                        tooltip: {
                            ...this.defaultOptions.plugins.tooltip,
                            callbacks: {
                                label: function(context) {
                                    return `${context.label}: ${context.raw.toFixed(1)}%`;
                                }
                            }
                        }
                    },
                    scales: {
                        r: {
                            beginAtZero: true,
                            max: 100,
                            grid: {
                                color: '#374151',
                                circular: true
                            },
                            pointLabels: {
                                color: '#d1d5db',
                                font: { size: 10 }
                            },
                            ticks: {
                                color: '#6b7280',
                                font: { size: 8 },
                                backdropColor: 'transparent',
                                callback: function(value) {
                                    return value + '%';
                                }
                            }
                        }
                    }
                }
            });
        }

        return this.charts.eficiencia;
    }

    /**
     * Generate Profitability Chart (Grouped Bar)
     * Shows cost, revenue, and margin for each technician
     *
     * @param {Array} personal - Array of personnel objects
     * @param {Object} reportData - Report data with cost calculations
     * @param {number} currentMargin - Current margin percentage
     * @returns {Chart|null} Chart instance or null if no data
     */
    generarGraficaRentabilidad(personal, reportData, currentMargin) {
        const container = document.getElementById('rentabilidad-container');
        if (!container) return null;

        // Clear loading and create canvas
        container.innerHTML = '<canvas id="rentabilidad-chart"></canvas>';
        const ctx = document.getElementById('rentabilidad-chart');
        if (!ctx) return null;

        const tecnicos = personal.filter(p => p.tipo === 'tecnico');

        // Early return if no data
        if (tecnicos.length === 0) {
            container.innerHTML = '<div class="chart-loading">No hay técnicos para analizar rentabilidad</div>';
            return null;
        }

        // Calculate profitability data for each technician
        const labels = [];
        const costData = [];
        const revenueData = [];
        const marginData = [];

        tecnicos.forEach(tecnico => {
            const costoHora = reportData.costosTecnicos[tecnico.id]?.costoTotalHora || 0;
            const precioVenta = costoHora * (1 + currentMargin / 100); // Dynamic margin
            const margen = precioVenta - costoHora;

            labels.push(tecnico.nombre.split(' ')[0]); // First name only
            costData.push(costoHora);
            revenueData.push(precioVenta);
            marginData.push(margen);
        });

        // Destroy existing chart
        this.destroyChart('rentabilidad');

        this.charts.rentabilidad = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Costo por Hora',
                        data: costData,
                        backgroundColor: 'rgba(239, 68, 68, 0.7)',
                        borderColor: CONFIG.CHART_COLORS.danger,
                        borderWidth: 1
                    },
                    {
                        label: `Precio de Venta (${currentMargin}%)`,
                        data: revenueData,
                        backgroundColor: 'rgba(34, 197, 94, 0.7)',
                        borderColor: CONFIG.CHART_COLORS.success,
                        borderWidth: 1
                    },
                    {
                        label: 'Ganancia por Hora',
                        data: marginData,
                        backgroundColor: 'rgba(99, 102, 241, 0.7)',
                        borderColor: CONFIG.CHART_COLORS.primary,
                        borderWidth: 1
                    }
                ]
            },
            options: {
                ...this.defaultOptions,
                animation: { duration: 800 },
                plugins: {
                    ...this.defaultOptions.plugins,
                    legend: {
                        position: 'top',
                        labels: {
                            color: '#d1d5db',
                            font: { size: 10 },
                            boxWidth: 12
                        }
                    },
                    tooltip: {
                        ...this.defaultOptions.plugins.tooltip,
                        callbacks: {
                            label: function(context) {
                                return `${context.dataset.label}: $${context.raw.toFixed(2)}`;
                            },
                            afterBody: function(tooltipItems) {
                                if (tooltipItems.length > 0) {
                                    const index = tooltipItems[0].dataIndex;
                                    const cost = costData[index];
                                    const revenue = revenueData[index];
                                    const margin = revenue > 0 ? ((revenue - cost) / revenue * 100).toFixed(1) : 0;
                                    return [`Margen: ${margin}%`];
                                }
                                return [];
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: '#374151',
                            drawBorder: false
                        },
                        ticks: {
                            color: '#9ca3af',
                            font: { size: 10 },
                            callback: function(value) {
                                return '$' + value.toFixed(0);
                            }
                        }
                    },
                    x: {
                        grid: { display: false },
                        ticks: {
                            color: '#9ca3af',
                            font: { size: 10 }
                        }
                    }
                }
            }
        });

        return this.charts.rentabilidad;
    }

    /**
     * Generate Personnel by Type Chart (Pie)
     * Shows the distribution of personnel across different types
     *
     * @param {Array} personal - Array of personnel objects
     * @returns {Chart|null} Chart instance or null if no data
     */
    generarGraficaPersonal(personal) {
        const container = document.getElementById('personal-container');
        if (!container) return null;

        // Clear loading and create canvas
        container.innerHTML = '<canvas id="personal-chart"></canvas>';
        const ctx = document.getElementById('personal-chart');
        if (!ctx) return null;

        // Early return if no data
        if (personal.length === 0) {
            container.innerHTML = '<div class="chart-loading">No hay personal para analizar</div>';
            return null;
        }

        const personalPorTipo = personal.reduce((acc, p) => {
            const tipoLabel = p.tipo === 'tecnico' ? 'Técnicos' :
                            p.tipo === 'admin' ? 'Administrativos' : 'Supervisores';
            acc[tipoLabel] = (acc[tipoLabel] || 0) + 1;
            return acc;
        }, {});

        const labels = Object.keys(personalPorTipo);
        const data = Object.values(personalPorTipo);

        // Destroy existing chart
        this.destroyChart('personal');

        this.charts.personal = new Chart(ctx, {
            type: 'pie',
            data: {
                labels,
                datasets: [{
                    data,
                    backgroundColor: [
                        CONFIG.CHART_COLORS.primary,
                        CONFIG.CHART_COLORS.warning,
                        CONFIG.CHART_COLORS.purple
                    ],
                    borderColor: '#1f2937',
                    borderWidth: 2
                }]
            },
            options: {
                ...this.defaultOptions,
                animation: { duration: 600 },
                plugins: {
                    ...this.defaultOptions.plugins,
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: '#d1d5db',
                            padding: 10,
                            font: { size: 11 }
                        }
                    },
                    tooltip: {
                        ...this.defaultOptions.plugins.tooltip,
                        callbacks: {
                            label: function(context) {
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = Math.round((context.raw / total) * 100);
                                return `${context.label}: ${context.raw} (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });

        return this.charts.personal;
    }

    /**
     * Generate Expenses Over Time Chart (Line)
     * Shows how expenses have changed over time
     *
     * @param {Array} gastos - Array of expense objects
     * @returns {Chart|null} Chart instance or null if no data
     */
    generarGraficaGastosPorTiempo(gastos) {
        const container = document.getElementById('gastos-tiempo-container');
        if (!container) return null;

        // Clear loading and create canvas
        container.innerHTML = '<canvas id="gastos-tiempo-chart"></canvas>';
        const ctx = document.getElementById('gastos-tiempo-chart');
        if (!ctx) return null;

        // Early return if no data
        if (gastos.length === 0) {
            container.innerHTML = '<div class="chart-loading">No hay gastos para mostrar en el tiempo</div>';
            return null;
        }

        const gastosPorMes = gastos.reduce((acc, gasto) => {
            const mes = gasto.fecha || new Date().toISOString().slice(0, 7);
            acc[mes] = (acc[mes] || 0) + gasto.monto;
            return acc;
        }, {});

        const labels = Object.keys(gastosPorMes).sort().slice(-12); // Last 12 months max
        const data = labels.map(mes => gastosPorMes[mes]);

        // Destroy existing chart
        this.destroyChart('gastosTiempo');

        this.charts.gastosTiempo = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels.map(mes => new Date(mes + '-01').toLocaleDateString('es-ES', { month: 'short', year: '2-digit' })),
                datasets: [{
                    label: 'Gastos Mensuales',
                    data: data,
                    backgroundColor: 'rgba(99, 102, 241, 0.1)',
                    borderColor: CONFIG.CHART_COLORS.primary,
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: CONFIG.CHART_COLORS.primary,
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 4,
                    pointHoverRadius: 6
                }]
            },
            options: {
                ...this.defaultOptions,
                animation: { duration: 700 },
                plugins: {
                    ...this.defaultOptions.plugins,
                    legend: { display: false },
                    tooltip: {
                        ...this.defaultOptions.plugins.tooltip,
                        callbacks: {
                            label: function(context) {
                                return `Gastos: $${context.raw.toFixed(2)}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: '#374151',
                            drawBorder: false
                        },
                        ticks: {
                            color: '#9ca3af',
                            font: { size: 10 },
                            callback: function(value) {
                                return '$' + value.toLocaleString();
                            }
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        },
                        ticks: {
                            color: '#9ca3af',
                            font: { size: 10 }
                        }
                    }
                }
            }
        });

        return this.charts.gastosTiempo;
    }

    /**
     * Generate Efficiency Chart (Horizontal Bar)
     * Shows efficiency comparison across technicians
     *
     * @param {Array} personal - Array of personnel objects
     * @param {Object} horas - Object containing hour records
     * @returns {Chart|null} Chart instance or null if no data
     */
    generarGraficaEficiencia(personal, horas) {
        const container = document.getElementById('eficiencia-horizontal-container');
        if (!container) return null;

        // Clear loading and create canvas
        container.innerHTML = '<canvas id="eficiencia-horizontal-chart"></canvas>';
        const ctx = document.getElementById('eficiencia-horizontal-chart');
        if (!ctx) return null;

        const tecnicos = personal.filter(p => p.tipo === 'tecnico');

        // Early return if no data
        if (tecnicos.length === 0) {
            container.innerHTML = '<div class="chart-loading">No hay técnicos para analizar eficiencia</div>';
            return null;
        }

        const data = tecnicos.map(tecnico => {
            const eficiencias = Object.values(horas)
                .filter(h => h.tecnicoId == tecnico.id)
                .map(h => h.eficiencia);
            const promedio = eficiencias.length > 0 ?
                eficiencias.reduce((sum, e) => sum + e, 0) / eficiencias.length : 0;
            return promedio;
        });

        const labels = tecnicos.map(t => t.nombre);

        // Destroy existing chart
        this.destroyChart('eficienciaHorizontal');

        this.charts.eficienciaHorizontal = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Eficiencia (%)',
                    data: data,
                    backgroundColor: data.map(val =>
                        val >= 90 ? 'rgba(34, 197, 94, 0.8)' :
                        val >= 75 ? 'rgba(99, 102, 241, 0.8)' :
                        'rgba(239, 68, 68, 0.8)'
                    ),
                    borderColor: data.map(val =>
                        val >= 90 ? CONFIG.CHART_COLORS.success :
                        val >= 75 ? CONFIG.CHART_COLORS.primary :
                        CONFIG.CHART_COLORS.danger
                    ),
                    borderWidth: 1,
                    borderRadius: 4
                }]
            },
            options: {
                ...this.defaultOptions,
                indexAxis: 'y',
                animation: { duration: 800 },
                plugins: {
                    ...this.defaultOptions.plugins,
                    legend: { display: false },
                    tooltip: {
                        ...this.defaultOptions.plugins.tooltip,
                        callbacks: {
                            label: function(context) {
                                return `Eficiencia: ${context.raw.toFixed(1)}%`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        beginAtZero: true,
                        max: 100,
                        grid: {
                            color: '#374151',
                            drawBorder: false
                        },
                        ticks: {
                            color: '#9ca3af',
                            font: { size: 10 },
                            callback: function(value) {
                                return value + '%';
                            }
                        }
                    },
                    y: {
                        grid: { display: false },
                        ticks: {
                            color: '#9ca3af',
                            font: { size: 10 }
                        }
                    }
                }
            }
        });

        return this.charts.eficienciaHorizontal;
    }
}

// Export a singleton instance for easy use
export const chartManager = new ChartManager();

// Export individual chart generation functions for backward compatibility
export const generarGraficaEstructuraCostos = (gastos, personal) =>
    chartManager.generarGraficaEstructuraCostos(gastos, personal);

export const generarGraficaGastosPorCategoria = (gastos) =>
    chartManager.generarGraficaGastosPorCategoria(gastos);

export const generarGraficaProductividad = (personal, horas, reportData) =>
    chartManager.generarGraficaProductividad(personal, horas, reportData);

export const generarGraficaTendenciaCostos = (gastos) =>
    chartManager.generarGraficaTendenciaCostos(gastos);

export const generarGraficaEficienciaTecnicos = (personal, horas) =>
    chartManager.generarGraficaEficienciaTecnicos(personal, horas);

export const generarGraficaRentabilidad = (personal, reportData, currentMargin) =>
    chartManager.generarGraficaRentabilidad(personal, reportData, currentMargin);

export const generarGraficaPersonal = (personal) =>
    chartManager.generarGraficaPersonal(personal);

export const generarGraficaGastosPorTiempo = (gastos) =>
    chartManager.generarGraficaGastosPorTiempo(gastos);

export const generarGraficaEficiencia = (personal, horas) =>
    chartManager.generarGraficaEficiencia(personal, horas);
