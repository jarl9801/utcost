/**
 * Cost Management Application
 * Main application class that handles all business logic for cost tracking,
 * personnel management, hours tracking, and project estimation.
 *
 * This module orchestrates:
 * - Data management (gastos, personal, horas, proyectos)
 * - UI updates and event handling
 * - Report generation and analysis
 * - Chart visualizations
 * - Project calculations and profitability analysis
 */

import { CONFIG } from './config.js';
import {
    formatCurrency,
    formatDate,
    showNotification,
    getCurrentMonth,
    getCurrentDate,
    generateId
} from './utils.js';
import {
    saveToLocalStorage,
    loadFromLocalStorage,
    exportToJSON,
    importFromJSON
} from './data-manager.js';
import { chartManager } from './charts.js';

/**
 * Main application class
 * Manages all aspects of the cost management system
 */
class CostManagementApp {
    constructor() {
        this.initializeData();
        this.initializeElements();
        this.initializeEventListeners();
        this.setDefaultDates();
        this.loadDataFromStorage();
        this.updateDashboard();
    }

    /**
     * Initialize application data structures
     */
    initializeData() {
        this.gastos = [];
        this.personal = [];
        this.horas = {};
        this.reportData = { tasaIndirecta: 0, costosTecnicos: {} };
        this.proyectosGuardados = [];
        this.charts = {};
        this.currentMargin = 25; // Default 25% margin
    }

    /**
     * Initialize DOM element references
     */
    initializeElements() {
        // Tabs
        this.tabButtons = document.querySelectorAll('.tab-button');
        this.tabContents = document.querySelectorAll('.tab-content');

        // Forms
        this.formGasto = document.getElementById('form-gasto');
        this.formPersonal = document.getElementById('form-personal');
        this.formHoras = document.getElementById('form-horas');
        this.formProyecto = document.getElementById('form-proyecto');
        this.formProyectoInfo = document.getElementById('form-proyecto-info');

        // Lists and displays
        this.listaGastos = document.getElementById('lista-gastos');
        this.listaPersonal = document.getElementById('lista-personal');
        this.listaHoras = document.getElementById('lista-horas');
        this.listaTecnicosProyecto = document.getElementById('lista-tecnicos-proyecto');
        this.listaProyectosGuardados = document.getElementById('lista-proyectos-guardados');

        // Totals and summaries
        this.totalGastosEl = document.getElementById('total-gastos');
        this.totalHorasEl = document.getElementById('total-horas');
        this.horasTecnicoSelect = document.getElementById('horas-tecnico');

        // Dashboard elements
        this.dashElements = {
            totalGastos: document.getElementById('dash-total-gastos'),
            totalPersonal: document.getElementById('dash-total-personal'),
            totalHoras: document.getElementById('dash-total-horas'),
            costoPromedio: document.getElementById('dash-costo-promedio')
        };

        // Data management buttons
        this.btnGuardar = document.getElementById('btn-guardar');
        this.btnCargar = document.getElementById('btn-cargar');
        this.btnExportar = document.getElementById('btn-exportar');
        this.fileInput = document.getElementById('file-input');

        // Report elements
        this.btnGenerarReporte = document.getElementById('btn-generar-reporte');
        this.reporteResultados = document.getElementById('reporte-resultados');
        this.proyectoResultados = document.getElementById('proyecto-resultados');

        // Margin control elements
        this.marginControl = document.getElementById('margin-control');
        this.marginSlider = document.getElementById('margin-slider');
        this.marginDisplay = document.getElementById('margin-display');
        this.btnActualizarMargen = document.getElementById('btn-actualizar-margen');
    }

    /**
     * Initialize event listeners for all interactive elements
     */
    initializeEventListeners() {
        // Tab navigation
        this.tabButtons.forEach(button => {
            button.addEventListener('click', () => this.switchTab(button));
        });

        // Quick actions
        document.querySelectorAll('.quick-action').forEach(button => {
            button.addEventListener('click', () => {
                const tab = document.querySelector(`[data-tab="${button.dataset.tab}"]`);
                if (tab) this.switchTab(tab);
            });
        });

        // Form submissions
        this.formGasto.addEventListener('submit', (e) => this.handleGastoSubmit(e));
        this.formPersonal.addEventListener('submit', (e) => this.handlePersonalSubmit(e));
        this.formHoras.addEventListener('submit', (e) => this.handleHorasSubmit(e));
        this.formProyecto.addEventListener('submit', (e) => this.handleProyectoSubmit(e));

        // Data management
        this.btnGuardar.addEventListener('click', () => this.guardarDatos());
        this.btnCargar.addEventListener('click', () => this.fileInput.click());
        this.btnExportar.addEventListener('click', () => this.exportarReporte());
        this.fileInput.addEventListener('change', (e) => this.cargarDatos(e));

        // Report generation
        this.btnGenerarReporte.addEventListener('click', () => this.calcularYRenderizarReporteGeneral());

        // Margin control
        this.marginSlider.addEventListener('input', (e) => this.updateMarginDisplay(e.target.value));
        this.btnActualizarMargen.addEventListener('click', () => this.updateAnalysisWithNewMargin());

        // Project saving
        const btnGuardarProyecto = document.getElementById('btn-guardar-proyecto');
        if (btnGuardarProyecto) {
            btnGuardarProyecto.addEventListener('click', () => this.guardarProyecto());
        }
    }

    /**
     * Set default dates for forms
     */
    setDefaultDates() {
        const currentMonth = new Date().toISOString().slice(0, 7);
        const gastoFecha = document.getElementById('gasto-fecha');
        const horasMes = document.getElementById('horas-mes');
        const personalFecha = document.getElementById('personal-fecha-ingreso');

        if (gastoFecha) gastoFecha.value = currentMonth;
        if (horasMes) horasMes.value = currentMonth;
        if (personalFecha) personalFecha.value = new Date().toISOString().slice(0, 10);
    }

    /**
     * Switch between application tabs
     * @param {HTMLElement} button - The tab button that was clicked
     */
    switchTab(button) {
        this.tabButtons.forEach(btn => btn.classList.remove('active'));
        button.classList.add('active');
        this.tabContents.forEach(content => content.classList.remove('active'));
        document.getElementById(button.dataset.tab).classList.add('active');
    }

    /**
     * Show notification message to user
     * @param {string} message - The message to display
     * @param {string} type - Notification type (success, error, info)
     */
    showNotification(message, type = 'success') {
        const notification = document.getElementById('notification');
        const text = document.getElementById('notification-text');

        text.textContent = message;
        notification.className = `notification ${type} show`;

        setTimeout(() => {
            notification.classList.remove('show');
        }, 3000);
    }

    /**
     * Update margin display value
     * @param {number} value - The margin percentage value
     */
    updateMarginDisplay(value) {
        this.marginDisplay.textContent = `${value}%`;
    }

    /**
     * Update analysis with new margin percentage
     */
    updateAnalysisWithNewMargin() {
        this.currentMargin = parseInt(this.marginSlider.value);
        this.showNotification(`Margen actualizado a ${this.currentMargin}%`, 'success');

        // Update margin label in the KPI card
        const margenLabel = document.querySelector('[id="reporte-roi"]').parentElement.querySelector('.stat-label');
        margenLabel.textContent = `Margen de Ganancia (${this.currentMargin}%)`;

        // Recalculate and update all margin-dependent displays
        this.recalculateMarginDependentData();
    }

    /**
     * Recalculate all margin-dependent data and update displays
     */
    recalculateMarginDependentData() {
        // Recalculate ROI with new margin
        const totalIndirectos = this.gastos.reduce((sum, g) => sum + g.monto, 0);
        const totalHorasValue = Object.values(this.horas).reduce((sum, h) => sum + (h.horas || 0), 0);
        const tasaIndirecta = totalHorasValue > 0 ? totalIndirectos / totalHorasValue : 0;

        const tecnicos = this.personal.filter(p => p.tipo === 'tecnico');
        let costoTotalPromedioHora = 0;

        if (tecnicos.length > 0 && totalHorasValue > 0) {
            let totalCostoDirecto = 0;
            let totalHorasTecnicos = 0;

            tecnicos.forEach(tecnico => {
                const horasTecnico = Object.values(this.horas)
                    .filter(h => h.tecnicoId == tecnico.id)
                    .reduce((sum, h) => sum + h.horas, 0);

                if (horasTecnico > 0) {
                    totalCostoDirecto += tecnico.salario;
                    totalHorasTecnicos += horasTecnico;
                }
            });

            const costoDirectoPromedio = totalHorasTecnicos > 0 ? totalCostoDirecto / totalHorasTecnicos : 0;
            costoTotalPromedioHora = costoDirectoPromedio + tasaIndirecta;
        }

        // Recalculate margin with new percentage
        const precioConMargen = costoTotalPromedioHora * (1 + this.currentMargin / 100);
        const ganancia = precioConMargen - costoTotalPromedioHora;
        const margenReal = costoTotalPromedioHora > 0 ? (ganancia / precioConMargen * 100) : 0;

        // Update display
        document.getElementById('reporte-roi').textContent = `${margenReal.toFixed(1)}%`;

        // Regenerate charts that depend on margin
        setTimeout(() => this.generarGraficaRentabilidad(), 100);
    }

    // ==================== DATA MANAGEMENT METHODS ====================

    /**
     * Save all application data to localStorage
     */
    guardarDatos() {
        const data = {
            gastos: this.gastos,
            personal: this.personal,
            horas: this.horas,
            proyectosGuardados: this.proyectosGuardados,
            timestamp: new Date().toISOString()
        };

        localStorage.setItem('costosApp_data', JSON.stringify(data));
        this.showNotification('Datos guardados correctamente');
    }

    /**
     * Load data from localStorage
     */
    loadDataFromStorage() {
        const savedData = localStorage.getItem('costosApp_data');
        if (savedData) {
            try {
                const data = JSON.parse(savedData);
                this.gastos = data.gastos || [];
                this.personal = data.personal || [];
                this.horas = data.horas || {};
                this.proyectosGuardados = data.proyectosGuardados || [];

                this.renderAll();
                this.showNotification('Datos cargados automáticamente', 'success');
            } catch (error) {
                console.error('Error loading data:', error);
            }
        }
    }

    /**
     * Load data from uploaded file
     * @param {Event} event - File input change event
     */
    cargarDatos(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                this.gastos = data.gastos || [];
                this.personal = data.personal || [];
                this.horas = data.horas || {};
                this.proyectosGuardados = data.proyectosGuardados || [];

                this.renderAll();
                this.showNotification('Datos cargados correctamente');
            } catch (error) {
                this.showNotification('Error al cargar el archivo', 'error');
            }
        };
        reader.readAsText(file);
    }

    /**
     * Export report data to JSON file
     */
    exportarReporte() {
        const data = {
            gastos: this.gastos,
            personal: this.personal,
            horas: this.horas,
            reportData: this.reportData,
            proyectosGuardados: this.proyectosGuardados,
            generatedAt: new Date().toISOString(),
            summary: {
                totalGastos: this.gastos.reduce((sum, g) => sum + g.monto, 0),
                totalPersonal: this.personal.length,
                totalHoras: Object.values(this.horas).reduce((sum, h) => sum + (h.horas || 0), 0)
            }
        };

        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `reporte_costos_${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);

        this.showNotification('Reporte exportado correctamente');
    }

    // ==================== FORM HANDLERS ====================

    /**
     * Handle expense form submission
     * @param {Event} e - Form submit event
     */
    handleGastoSubmit(e) {
        e.preventDefault();
        const descripcion = document.getElementById('gasto-descripcion').value;
        const categoria = document.getElementById('gasto-categoria').value;
        const monto = parseFloat(document.getElementById('gasto-monto').value);
        const fecha = document.getElementById('gasto-fecha').value;

        if (descripcion && monto > 0) {
            this.gastos.push({
                id: Date.now(),
                descripcion,
                categoria,
                monto,
                fecha: fecha || new Date().toISOString().slice(0, 7)
            });
            this.renderGastos();
            this.updateDashboard();
            this.formGasto.reset();
            this.setDefaultDates();
            this.guardarDatos();
        }
    }

    /**
     * Handle personnel form submission
     * @param {Event} e - Form submit event
     */
    handlePersonalSubmit(e) {
        e.preventDefault();
        const nombre = document.getElementById('personal-nombre').value;
        const tipo = document.getElementById('personal-tipo').value;
        const salario = parseFloat(document.getElementById('personal-salario').value);
        const fechaIngreso = document.getElementById('personal-fecha-ingreso').value;

        if (nombre && salario > 0) {
            const newPerson = {
                id: Date.now(),
                nombre,
                tipo,
                salario,
                fechaIngreso: fechaIngreso || new Date().toISOString().slice(0, 10)
            };
            this.personal.push(newPerson);

            if (tipo === 'admin') {
                this.gastos.push({
                    id: `admin_${newPerson.id}`,
                    descripcion: `Salario - ${nombre}`,
                    categoria: 'Salarios Administrativos',
                    monto: salario,
                    fecha: new Date().toISOString().slice(0, 7)
                });
                this.renderGastos();
            }

            this.renderPersonal();
            this.updateDashboard();
            this.formPersonal.reset();
            this.setDefaultDates();
            this.guardarDatos();
        }
    }

    /**
     * Handle hours tracking form submission
     * @param {Event} e - Form submit event
     */
    handleHorasSubmit(e) {
        e.preventDefault();
        const tecnicoId = document.getElementById('horas-tecnico').value;
        const cantidad = parseInt(document.getElementById('horas-cantidad').value);
        const mes = document.getElementById('horas-mes').value;
        const eficiencia = parseInt(document.getElementById('horas-eficiencia').value) || 85;

        if (tecnicoId && cantidad > 0) {
            const key = `${tecnicoId}_${mes}`;
            this.horas[key] = {
                tecnicoId,
                horas: cantidad,
                mes,
                eficiencia
            };
            this.renderHoras();
            this.updateDashboard();
            this.formHoras.reset();
            this.setDefaultDates();
            this.guardarDatos();
        }
    }

    /**
     * Handle project calculation form submission
     * @param {Event} e - Form submit event
     */
    handleProyectoSubmit(e) {
        e.preventDefault();
        this.calcularProyecto();
    }

    // ==================== RENDER METHODS ====================

    /**
     * Render all application data
     */
    renderAll() {
        this.renderGastos();
        this.renderPersonal();
        this.renderHoras();
        this.renderProyectosGuardados();
        this.updateDashboard();
    }

    /**
     * Render expenses list
     */
    renderGastos() {
        this.listaGastos.innerHTML = '';
        let total = 0;

        this.gastos.forEach(gasto => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>
                    <div class="font-bold">${gasto.descripcion}</div>
                    <div class="text-xs text-gray-400">${gasto.categoria}</div>
                </td>
                <td class="text-sm text-gray-300">${gasto.fecha || 'N/A'}</td>
                <td class="font-mono text-green-400 font-bold">${formatCurrency(gasto.monto)}</td>
                <td>
                    <button class="btn btn-danger btn-sm" data-id="${gasto.id}">
                        Eliminar
                    </button>
                </td>
            `;
            tr.querySelector('button').addEventListener('click', () => this.eliminarGasto(gasto.id));
            this.listaGastos.appendChild(tr);
            total += gasto.monto;
        });

        this.totalGastosEl.textContent = formatCurrency(total);
    }

    /**
     * Render personnel list
     */
    renderPersonal() {
        this.listaPersonal.innerHTML = '';
        this.horasTecnicoSelect.innerHTML = '<option value="">-- Seleccione un técnico --</option>';

        let counts = { tecnico: 0, admin: 0, supervisor: 0 };

        this.personal.forEach(p => {
            counts[p.tipo]++;

            const tr = document.createElement('tr');

            const badgeClass = p.tipo === 'tecnico' ? 'badge-tecnico' :
                             p.tipo === 'admin' ? 'badge-admin' : 'badge-supervisor';

            tr.innerHTML = `
                <td>
                    <div class="font-bold">${p.nombre}</div>
                    <div class="text-xs text-gray-400">Desde: ${p.fechaIngreso || 'N/A'}</div>
                </td>
                <td>
                    <span class="badge ${badgeClass}">
                        ${p.tipo.charAt(0).toUpperCase() + p.tipo.slice(1)}
                    </span>
                </td>
                <td class="font-mono font-bold">${formatCurrency(p.salario)}</td>
                <td>
                    <button class="btn btn-danger btn-sm" data-id="${p.id}">
                        Eliminar
                    </button>
                </td>
            `;
            tr.querySelector('button').addEventListener('click', () => this.eliminarPersonal(p.id));
            this.listaPersonal.appendChild(tr);

            if (p.tipo === 'tecnico') {
                const option = document.createElement('option');
                option.value = p.id;
                option.textContent = p.nombre;
                this.horasTecnicoSelect.appendChild(option);
            }
        });

        // Update counts
        document.getElementById('count-tecnicos').textContent = counts.tecnico;
        document.getElementById('count-admin').textContent = counts.admin;
        document.getElementById('count-supervisores').textContent = counts.supervisor;
    }

    /**
     * Render hours tracking list
     */
    renderHoras() {
        this.listaHoras.innerHTML = '';
        let totalHoras = 0;
        let totalEficiencia = 0;
        let count = 0;

        Object.values(this.horas).forEach(registro => {
            const tecnico = this.personal.find(p => p.id == registro.tecnicoId);
            if (!tecnico) return;

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td class="font-bold">${tecnico.nombre}</td>
                <td class="text-gray-300">${registro.mes}</td>
                <td class="font-mono text-yellow-400 font-bold">${registro.horas}</td>
                <td>
                    <div style="display: flex; align-items: center; gap: 0.5rem;">
                        <div class="progress-bar" style="width: 60px;">
                            <div class="progress-fill" style="width: ${registro.eficiencia}%"></div>
                        </div>
                        <span class="text-sm text-green-400">${registro.eficiencia}%</span>
                    </div>
                </td>
            `;
            this.listaHoras.appendChild(tr);
            totalHoras += registro.horas;
            totalEficiencia += registro.eficiencia;
            count++;
        });

        this.totalHorasEl.textContent = totalHoras;
        document.getElementById('eficiencia-promedio').textContent =
            count > 0 ? `${Math.round(totalEficiencia / count)}%` : '0%';
    }

    /**
     * Render saved projects list
     */
    renderProyectosGuardados() {
        if (this.proyectosGuardados.length === 0) {
            this.listaProyectosGuardados.innerHTML = '<p class="text-gray-400 text-center">No hay proyectos guardados</p>';
            return;
        }

        this.listaProyectosGuardados.innerHTML = '';
        this.proyectosGuardados.forEach(proyecto => {
            const div = document.createElement('div');
            div.className = 'card card-hover';
            div.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1rem;">
                    <h4 class="text-lg font-bold text-primary-400">${proyecto.nombre}</h4>
                    <button class="btn btn-danger btn-sm" onclick="app.eliminarProyecto('${proyecto.id}')">
                        Eliminar
                    </button>
                </div>
                <p class="text-gray-400 mb-2">Cliente: ${proyecto.cliente}</p>
                <div class="grid grid-3 text-sm">
                    <div>
                        <span class="text-gray-400">Horas:</span>
                        <span class="font-bold text-yellow-400">${proyecto.totalHoras}</span>
                    </div>
                    <div>
                        <span class="text-gray-400">Costo:</span>
                        <span class="font-bold text-green-400">${formatCurrency(proyecto.costoTotal)}</span>
                    </div>
                    <div>
                        <span class="text-gray-400">Precio:</span>
                        <span class="font-bold text-blue-400">${formatCurrency(proyecto.precioConMargen)}</span>
                    </div>
                </div>
                <div class="text-xs text-gray-500 mt-2">Creado: ${new Date(proyecto.fecha).toLocaleDateString()}</div>
            `;
            this.listaProyectosGuardados.appendChild(div);
        });
    }

    // ==================== DELETE METHODS ====================

    /**
     * Delete expense
     * @param {number|string} id - Expense ID
     */
    eliminarGasto(id) {
        this.gastos = this.gastos.filter(g => g.id !== id);
        this.renderGastos();
        this.updateDashboard();
        this.guardarDatos();
    }

    /**
     * Delete personnel member
     * @param {number} id - Personnel ID
     */
    eliminarPersonal(id) {
        const persona = this.personal.find(p => p.id === id);
        if (persona && persona.tipo === 'admin') {
            this.eliminarGasto(`admin_${id}`);
        }
        this.personal = this.personal.filter(p => p.id !== id);

        // Remove associated hours
        Object.keys(this.horas).forEach(key => {
            if (this.horas[key].tecnicoId == id) {
                delete this.horas[key];
            }
        });

        this.renderPersonal();
        this.renderHoras();
        this.updateDashboard();
        this.guardarDatos();
    }

    /**
     * Delete saved project
     * @param {string} id - Project ID
     */
    eliminarProyecto(id) {
        this.proyectosGuardados = this.proyectosGuardados.filter(p => p.id !== id);
        this.renderProyectosGuardados();
        this.guardarDatos();
    }

    // ==================== DASHBOARD UPDATES ====================

    /**
     * Update dashboard metrics
     */
    updateDashboard() {
        const totalGastos = this.gastos.reduce((sum, g) => sum + g.monto, 0);
        const totalPersonal = this.personal.length;
        const totalHoras = Object.values(this.horas).reduce((sum, h) => sum + (h.horas || 0), 0);
        const costoPromedio = totalHoras > 0 ? totalGastos / totalHoras : 0;

        this.dashElements.totalGastos.textContent = formatCurrency(totalGastos);
        this.dashElements.totalPersonal.textContent = totalPersonal;
        this.dashElements.totalHoras.textContent = totalHoras;
        this.dashElements.costoPromedio.textContent = formatCurrency(costoPromedio);

        this.updateDashboardCharts();
    }

    /**
     * Update dashboard charts
     */
    updateDashboardCharts() {
        // Use requestAnimationFrame to optimize chart rendering
        requestAnimationFrame(() => {
            this.createGastosTimeChart();
        });
        requestAnimationFrame(() => {
            this.createPersonalDistributionChart();
        });
    }

    // ==================== CHART METHODS ====================

    /**
     * Create expenses over time chart
     */
    createGastosTimeChart() {
        const container = document.getElementById('gastos-time-container');
        if (!container) return;

        // Clear loading and create canvas
        container.innerHTML = '<canvas id="dashboard-gastos-time"></canvas>';
        const ctx = document.getElementById('dashboard-gastos-time');
        if (!ctx) return;

        // Early return if no data
        if (this.gastos.length === 0) {
            container.innerHTML = '<div class="chart-loading">No hay datos de gastos para mostrar</div>';
            return;
        }

        const gastosPorMes = this.gastos.reduce((acc, gasto) => {
            const mes = gasto.fecha || new Date().toISOString().slice(0, 7);
            acc[mes] = (acc[mes] || 0) + gasto.monto;
            return acc;
        }, {});

        const labels = Object.keys(gastosPorMes).sort().slice(-6); // Only last 6 months for performance
        const data = labels.map(mes => gastosPorMes[mes]);

        if (this.charts.gastosTime) {
            this.charts.gastosTime.destroy();
            this.charts.gastosTime = null;
        }

        this.charts.gastosTime = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels.map(mes => new Date(mes + '-01').toLocaleDateString('es-ES', { month: 'short', year: '2-digit' })),
                datasets: [{
                    label: 'Gastos Mensuales',
                    data: data,
                    borderColor: '#6366f1',
                    backgroundColor: 'rgba(99, 102, 241, 0.1)',
                    fill: true,
                    tension: 0.3,
                    borderWidth: 2,
                    pointRadius: 4,
                    pointHoverRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: {
                    duration: 300 // Faster animation
                },
                interaction: {
                    intersect: false,
                    mode: 'index'
                },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(31, 41, 55, 0.9)',
                        titleColor: '#d1d5db',
                        bodyColor: '#d1d5db',
                        borderColor: '#6366f1',
                        borderWidth: 1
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
                            font: { size: 11 },
                            maxTicksLimit: 5
                        }
                    },
                    x: {
                        grid: {
                            color: '#374151',
                            drawBorder: false
                        },
                        ticks: {
                            color: '#9ca3af',
                            font: { size: 11 }
                        }
                    }
                }
            }
        });
    }

    /**
     * Create personnel distribution chart
     */
    createPersonalDistributionChart() {
        const container = document.getElementById('personal-chart-container');
        if (!container) return;

        // Clear loading and create canvas
        container.innerHTML = '<canvas id="dashboard-personal-chart"></canvas>';
        const ctx = document.getElementById('dashboard-personal-chart');
        if (!ctx) return;

        // Early return if no data
        if (this.personal.length === 0) {
            container.innerHTML = '<div class="chart-loading">No hay personal registrado</div>';
            return;
        }

        const counts = this.personal.reduce((acc, p) => {
            acc[p.tipo] = (acc[p.tipo] || 0) + 1;
            return acc;
        }, {});

        const typeNames = {
            tecnico: 'Técnicos',
            admin: 'Administrativos',
            supervisor: 'Supervisores'
        };

        const labels = Object.keys(counts).map(tipo => typeNames[tipo] || tipo);
        const data = Object.values(counts);

        if (this.charts.personalDist) {
            this.charts.personalDist.destroy();
            this.charts.personalDist = null;
        }

        this.charts.personalDist = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: ['#6366f1', '#f59e0b', '#8b5cf6'],
                    borderColor: '#1f2937',
                    borderWidth: 2,
                    hoverBackgroundColor: ['#4f46e5', '#d97706', '#7c3aed'],
                    hoverBorderWidth: 3
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: {
                    duration: 400
                },
                cutout: '60%',
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: '#d1d5db',
                            padding: 10,
                            font: { size: 11 },
                            usePointStyle: true,
                            pointStyle: 'circle'
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(31, 41, 55, 0.9)',
                        titleColor: '#d1d5db',
                        bodyColor: '#d1d5db',
                        borderColor: '#6366f1',
                        borderWidth: 1,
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
    }

    // ==================== REPORT GENERATION ====================

    /**
     * Calculate and render general report
     */
    calcularYRenderizarReporteGeneral() {
        const totalIndirectos = this.gastos.reduce((sum, g) => sum + g.monto, 0);
        const totalHorasValue = Object.values(this.horas).reduce((sum, h) => sum + (h.horas || 0), 0);
        const tasaIndirecta = totalHorasValue > 0 ? totalIndirectos / totalHorasValue : 0;

        // Calculate total direct costs (technical salaries)
        const totalDirectos = this.personal.filter(p => p.tipo === 'tecnico').reduce((sum, p) => sum + p.salario, 0);

        this.reportData.tasaIndirecta = tasaIndirecta;
        this.reportData.costosTecnicos = {};

        this.reporteResultados.classList.remove('hidden');
        this.marginControl.classList.remove('hidden');
        document.getElementById('reporte-total-indirectos').textContent = formatCurrency(totalIndirectos);
        document.getElementById('reporte-total-directos').textContent = formatCurrency(totalDirectos);
        document.getElementById('reporte-total-horas').textContent = totalHorasValue;
        document.getElementById('reporte-tasa-indirecta').textContent = `${formatCurrency(tasaIndirecta)}/h`;

        // Calculate cost relationship
        const relacionCostos = totalDirectos > 0 ? (totalIndirectos / totalDirectos * 100) : 0;
        document.getElementById('reporte-relacion-costos').textContent = `${relacionCostos.toFixed(1)}%`;

        // Calculate operational margin with standard 25% markup
        // This shows the actual margin percentage achievable with current costs
        const tecnicos = this.personal.filter(p => p.tipo === 'tecnico');
        let costoTotalPromedioHora = 0;

        if (tecnicos.length > 0 && totalHorasValue > 0) {
            // Calculate average total cost per hour including direct + indirect costs
            let totalCostoDirecto = 0;
            let totalHorasTecnicos = 0;

            tecnicos.forEach(tecnico => {
                const horasTecnico = Object.values(this.horas)
                    .filter(h => h.tecnicoId == tecnico.id)
                    .reduce((sum, h) => sum + h.horas, 0);

                if (horasTecnico > 0) {
                    totalCostoDirecto += tecnico.salario;
                    totalHorasTecnicos += horasTecnico;
                }
            });

            const costoDirectoPromedio = totalHorasTecnicos > 0 ? totalCostoDirecto / totalHorasTecnicos : 0;
            costoTotalPromedioHora = costoDirectoPromedio + tasaIndirecta;
        }

        // Standard margin calculation: if we charge cost + current margin%, what's our actual margin?
        const precioConMargen = costoTotalPromedioHora * (1 + this.currentMargin / 100);
        const ganancia = precioConMargen - costoTotalPromedioHora;
        const margenReal = costoTotalPromedioHora > 0 ? (ganancia / precioConMargen * 100) : 0;

        document.getElementById('reporte-roi').textContent = `${margenReal.toFixed(1)}%`;
        document.getElementById('reporte-costo-total-hora').textContent = formatCurrency(costoTotalPromedioHora);

        // Update margin label in KPI card
        const margenLabel = document.querySelector('[id="reporte-roi"]').parentElement.querySelector('.stat-label');
        margenLabel.textContent = `Margen de Ganancia (${this.currentMargin}%)`;

        this.generateDetailedReport();
        this.generateAnalysisCharts();
        this.renderizarTabProyecto();
    }

    /**
     * Generate detailed technician report
     */
    generateDetailedReport() {
        const reporteTablaTecnicos = document.getElementById('reporte-tabla-tecnicos');
        reporteTablaTecnicos.innerHTML = '';

        const tecnicos = this.personal.filter(p => p.tipo === 'tecnico');
        tecnicos.forEach(tecnico => {
            const horasRegistradas = Object.values(this.horas)
                .filter(h => h.tecnicoId == tecnico.id)
                .reduce((sum, h) => sum + h.horas, 0);

            const eficienciaPromedio = Object.values(this.horas)
                .filter(h => h.tecnicoId == tecnico.id)
                .reduce((sum, h, _, arr) => sum + h.eficiencia / arr.length, 0);

            const costoDirectoHora = horasRegistradas > 0 ? tecnico.salario / horasRegistradas : 0;
            const costoTotalHora = costoDirectoHora + this.reportData.tasaIndirecta;
            const productividad = eficienciaPromedio * horasRegistradas / 100;

            this.reportData.costosTecnicos[tecnico.id] = { costoDirectoHora, costoTotalHora };

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td class="font-bold">${tecnico.nombre}</td>
                <td class="font-mono">${formatCurrency(costoDirectoHora)}</td>
                <td class="font-mono">${formatCurrency(this.reportData.tasaIndirecta)}</td>
                <td class="font-mono font-bold text-primary-400">${formatCurrency(costoTotalHora)}</td>
                <td>${eficienciaPromedio.toFixed(1)}%</td>
                <td class="font-bold text-green-400">${productividad.toFixed(1)}</td>
            `;
            reporteTablaTecnicos.appendChild(tr);
        });
    }

    /**
     * Generate all analysis charts
     */
    generateAnalysisCharts() {
        // Use setTimeout to spread chart creation across multiple frames
        setTimeout(() => this.generarGraficaEstructuraCostos(), 0);
        setTimeout(() => this.generarGraficaGastos(), 50);
        setTimeout(() => this.generarGraficaProductividad(), 100);
        setTimeout(() => this.generarGraficaTendenciaCostos(), 150);
        setTimeout(() => this.generarGraficaEficienciaTecnicos(), 200);
        setTimeout(() => this.generarGraficaRentabilidad(), 250);
    }

    /**
     * Generate cost structure chart
     */
    generarGraficaEstructuraCostos() {
        const container = document.getElementById('estructura-costos-container');
        if (!container) return;

        // Clear loading and create canvas
        container.innerHTML = '<canvas id="estructura-costos-chart"></canvas>';
        const ctx = document.getElementById('estructura-costos-chart');
        if (!ctx) return;

        const totalIndirectos = this.gastos.reduce((sum, g) => sum + g.monto, 0);
        const totalDirectos = this.personal.filter(p => p.tipo === 'tecnico').reduce((sum, p) => sum + p.salario, 0);

        // Early return if no data
        if (totalIndirectos === 0 && totalDirectos === 0) {
            container.innerHTML = '<div class="chart-loading">No hay datos de costos</div>';
            return;
        }

        const data = [totalDirectos, totalIndirectos];
        const labels = ['Costos Directos', 'Costos Indirectos'];
        const total = totalDirectos + totalIndirectos;

        if (this.charts.estructuraCostos) {
            this.charts.estructuraCostos.destroy();
            this.charts.estructuraCostos = null;
        }

        this.charts.estructuraCostos = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: ['#3b82f6', '#f97316'],
                    borderColor: '#1f2937',
                    borderWidth: 2,
                    hoverBackgroundColor: ['#2563eb', '#ea580c'],
                    hoverBorderWidth: 3
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: { duration: 600 },
                cutout: '60%',
                plugins: {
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
                        backgroundColor: 'rgba(31, 41, 55, 0.9)',
                        titleColor: '#d1d5db',
                        bodyColor: '#d1d5db',
                        borderColor: '#6366f1',
                        borderWidth: 1,
                        callbacks: {
                            label: function(context) {
                                const percentage = ((context.raw / total) * 100).toFixed(1);
                                return `${context.label}: ${formatCurrency(context.raw)} (${percentage}%)`;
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
    }

    /**
     * Generate expense distribution chart
     */
    generarGraficaGastos() {
        const container = document.getElementById('gastos-container');
        if (!container) return;

        // Clear loading and create canvas
        container.innerHTML = '<canvas id="gastos-chart"></canvas>';
        const ctx = document.getElementById('gastos-chart');
        if (!ctx) return;

        // Early return if no data
        if (this.gastos.length === 0) {
            container.innerHTML = '<div class="chart-loading">No hay gastos para analizar</div>';
            return;
        }

        const gastosPorCategoria = this.gastos.reduce((acc, gasto) => {
            acc[gasto.categoria] = (acc[gasto.categoria] || 0) + gasto.monto;
            return acc;
        }, {});

        const labels = Object.keys(gastosPorCategoria);
        const data = Object.values(gastosPorCategoria);
        const backgroundColors = ['#6366f1', '#8b5cf6', '#db2777', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#64748b'];

        if (this.charts.gastos) {
            this.charts.gastos.destroy();
            this.charts.gastos = null;
        }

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
                responsive: true,
                maintainAspectRatio: false,
                animation: {
                    duration: 500
                },
                cutout: '50%',
                plugins: {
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
                        backgroundColor: 'rgba(31, 41, 55, 0.9)',
                        titleColor: '#d1d5db',
                        bodyColor: '#d1d5db',
                        borderColor: '#6366f1',
                        borderWidth: 1,
                        callbacks: {
                            label: function(context) {
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = Math.round((context.raw / total) * 100);
                                return `${context.label}: ${formatCurrency(context.raw)} (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });
    }

    /**
     * Generate productivity scatter chart
     */
    generarGraficaProductividad() {
        const container = document.getElementById('productividad-container');
        if (!container) return;

        // Clear loading and create canvas
        container.innerHTML = '<canvas id="productividad-chart"></canvas>';
        const ctx = document.getElementById('productividad-chart');
        if (!ctx) return;

        const tecnicos = this.personal.filter(p => p.tipo === 'tecnico');

        // Early return if no data
        if (tecnicos.length === 0) {
            container.innerHTML = '<div class="chart-loading">No hay técnicos para analizar</div>';
            return;
        }

        const data = tecnicos.map(tecnico => {
            const horasRegistradas = Object.values(this.horas)
                .filter(h => h.tecnicoId == tecnico.id)
                .reduce((sum, h) => sum + h.horas, 0);
            const costoHora = this.reportData.costosTecnicos[tecnico.id]?.costoTotalHora || 0;
            return { x: horasRegistradas, y: costoHora, label: tecnico.nombre };
        });

        if (this.charts.productividad) {
            this.charts.productividad.destroy();
            this.charts.productividad = null;
        }

        this.charts.productividad = new Chart(ctx, {
            type: 'scatter',
            data: {
                datasets: [{
                    label: 'Costo vs Productividad',
                    data: data,
                    backgroundColor: '#6366f1',
                    borderColor: '#4f46e5',
                    pointRadius: 6,
                    pointHoverRadius: 8,
                    pointHoverBackgroundColor: '#4338ca',
                    pointHoverBorderColor: '#ffffff',
                    pointHoverBorderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: {
                    duration: 600
                },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(31, 41, 55, 0.9)',
                        titleColor: '#d1d5db',
                        bodyColor: '#d1d5db',
                        borderColor: '#6366f1',
                        borderWidth: 1,
                        callbacks: {
                            title: function(context) {
                                return context[0].raw.label;
                            },
                            label: function(context) {
                                return `Horas: ${context.raw.x} | Costo/h: ${formatCurrency(context.raw.y)}`;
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
                                return formatCurrency(value);
                            }
                        }
                    }
                }
            }
        });
    }

    /**
     * Generate cost trend chart
     */
    generarGraficaTendenciaCostos() {
        const container = document.getElementById('tendencia-container');
        if (!container) return;

        // Clear loading and create canvas
        container.innerHTML = '<canvas id="tendencia-costos-chart"></canvas>';
        const ctx = document.getElementById('tendencia-costos-chart');
        if (!ctx) return;

        // Early return if no data
        if (this.gastos.length === 0) {
            container.innerHTML = '<div class="chart-loading">No hay datos para mostrar tendencia</div>';
            return;
        }

        const gastosPorMes = this.gastos.reduce((acc, gasto) => {
            const mes = gasto.fecha || new Date().toISOString().slice(0, 7);
            acc[mes] = (acc[mes] || 0) + gasto.monto;
            return acc;
        }, {});

        const labels = Object.keys(gastosPorMes).sort().slice(-12); // Last 12 months max
        const data = labels.map(mes => gastosPorMes[mes]);

        if (this.charts.tendencia) {
            this.charts.tendencia.destroy();
            this.charts.tendencia = null;
        }

        this.charts.tendencia = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels.map(mes => new Date(mes + '-01').toLocaleDateString('es-ES', { month: 'short', year: '2-digit' })),
                datasets: [{
                    label: 'Costos Mensuales',
                    data: data,
                    backgroundColor: 'rgba(99, 102, 241, 0.8)',
                    borderColor: '#6366f1',
                    borderWidth: 1,
                    borderRadius: 4,
                    borderSkipped: false,
                    hoverBackgroundColor: 'rgba(99, 102, 241, 0.9)',
                    hoverBorderColor: '#4f46e5'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: {
                    duration: 700
                },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(31, 41, 55, 0.9)',
                        titleColor: '#d1d5db',
                        bodyColor: '#d1d5db',
                        borderColor: '#6366f1',
                        borderWidth: 1,
                        callbacks: {
                            label: function(context) {
                                return `Costos: ${formatCurrency(context.raw)}`;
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
                                return formatCurrency(value);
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
    }

    /**
     * Generate technician efficiency chart
     */
    generarGraficaEficienciaTecnicos() {
        const container = document.getElementById('eficiencia-container');
        if (!container) return;

        // Clear loading and create canvas
        container.innerHTML = '<canvas id="eficiencia-tecnicos-chart"></canvas>';
        const ctx = document.getElementById('eficiencia-tecnicos-chart');
        if (!ctx) return;

        const tecnicos = this.personal.filter(p => p.tipo === 'tecnico');

        // Early return if no data
        if (tecnicos.length === 0) {
            container.innerHTML = '<div class="chart-loading">No hay técnicos para analizar</div>';
            return;
        }

        const data = tecnicos.map(tecnico => {
            const eficiencias = Object.values(this.horas)
                .filter(h => h.tecnicoId == tecnico.id)
                .map(h => h.eficiencia);
            const promedio = eficiencias.length > 0 ?
                eficiencias.reduce((sum, e) => sum + e, 0) / eficiencias.length : 0;
            return promedio;
        });

        const labels = tecnicos.map(t => t.nombre.split(' ')[0]); // Only first name for space

        if (this.charts.eficiencia) {
            this.charts.eficiencia.destroy();
            this.charts.eficiencia = null;
        }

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
                        borderColor: '#6366f1',
                        borderWidth: 1,
                        borderRadius: 4,
                        hoverBackgroundColor: 'rgba(99, 102, 241, 0.9)'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    animation: { duration: 800 },
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            backgroundColor: 'rgba(31, 41, 55, 0.9)',
                            titleColor: '#d1d5db',
                            bodyColor: '#d1d5db',
                            borderColor: '#6366f1',
                            borderWidth: 1,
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
                        borderColor: '#6366f1',
                        borderWidth: 2,
                        pointBackgroundColor: '#6366f1',
                        pointBorderColor: '#ffffff',
                        pointHoverBackgroundColor: '#ffffff',
                        pointHoverBorderColor: '#6366f1',
                        pointRadius: 4,
                        pointHoverRadius: 6
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    animation: { duration: 800 },
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            backgroundColor: 'rgba(31, 41, 55, 0.9)',
                            titleColor: '#d1d5db',
                            bodyColor: '#d1d5db',
                            borderColor: '#6366f1',
                            borderWidth: 1,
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
    }

    /**
     * Generate profitability analysis chart
     */
    generarGraficaRentabilidad() {
        const container = document.getElementById('rentabilidad-container');
        if (!container) return;

        // Clear loading and create canvas
        container.innerHTML = '<canvas id="rentabilidad-chart"></canvas>';
        const ctx = document.getElementById('rentabilidad-chart');
        if (!ctx) return;

        const tecnicos = this.personal.filter(p => p.tipo === 'tecnico');

        // Early return if no data
        if (tecnicos.length === 0) {
            container.innerHTML = '<div class="chart-loading">No hay técnicos para analizar rentabilidad</div>';
            return;
        }

        // Calculate profitability data for each technician
        const labels = [];
        const costData = [];
        const revenueData = [];
        const marginData = [];

        tecnicos.forEach(tecnico => {
            const costoHora = this.reportData.costosTecnicos[tecnico.id]?.costoTotalHora || 0;
            const precioVenta = costoHora * (1 + this.currentMargin / 100); // Dynamic margin
            const margen = precioVenta - costoHora;

            labels.push(tecnico.nombre.split(' ')[0]); // First name only
            costData.push(costoHora);
            revenueData.push(precioVenta);
            marginData.push(margen);
        });

        if (this.charts.rentabilidad) {
            this.charts.rentabilidad.destroy();
            this.charts.rentabilidad = null;
        }

        this.charts.rentabilidad = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Costo por Hora',
                        data: costData,
                        backgroundColor: 'rgba(239, 68, 68, 0.7)',
                        borderColor: '#ef4444',
                        borderWidth: 1
                    },
                    {
                        label: `Precio de Venta (${this.currentMargin}%)`,
                        data: revenueData,
                        backgroundColor: 'rgba(34, 197, 94, 0.7)',
                        borderColor: '#22c55e',
                        borderWidth: 1
                    },
                    {
                        label: 'Ganancia por Hora',
                        data: marginData,
                        backgroundColor: 'rgba(99, 102, 241, 0.7)',
                        borderColor: '#6366f1',
                        borderWidth: 1
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: { duration: 800 },
                plugins: {
                    legend: {
                        position: 'top',
                        labels: {
                            color: '#d1d5db',
                            font: { size: 10 },
                            boxWidth: 12
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(31, 41, 55, 0.9)',
                        titleColor: '#d1d5db',
                        bodyColor: '#d1d5db',
                        borderColor: '#6366f1',
                        borderWidth: 1,
                        callbacks: {
                            label: function(context) {
                                return `${context.dataset.label}: ${formatCurrency(context.raw)}`;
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
                                return formatCurrency(value);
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
    }

    // ==================== PROJECT METHODS ====================

    /**
     * Render project tab with technician selection
     */
    renderizarTabProyecto() {
        this.listaTecnicosProyecto.innerHTML = '';
        const tecnicos = this.personal.filter(p => p.tipo === 'tecnico');

        // Update project margin field with current margin
        const proyectoMargenField = document.getElementById('proyecto-margen');
        if (proyectoMargenField && !proyectoMargenField.value) {
            proyectoMargenField.value = this.currentMargin;
        }

        if (tecnicos.length === 0) {
            this.listaTecnicosProyecto.innerHTML = `<p class="text-gray-400">No hay técnicos registrados. Agregue técnicos en la pestaña 'Personal'.</p>`;
            return;
        }

        tecnicos.forEach(tecnico => {
            const div = document.createElement('div');
            div.className = 'card hover-lift';
            div.style.padding = '1rem';
            div.style.display = 'flex';
            div.style.justifyContent = 'space-between';
            div.style.alignItems = 'center';
            div.innerHTML = `
                <div style="flex: 1;">
                    <label for="horas-proyecto-${tecnico.id}" class="form-label font-bold">${tecnico.nombre}</label>
                    <div class="text-sm text-gray-400">Costo/hora: ${formatCurrency(this.reportData.costosTecnicos[tecnico.id]?.costoTotalHora || 0)}</div>
                </div>
                <input type="number" id="horas-proyecto-${tecnico.id}" data-tecnico-id="${tecnico.id}"
                       class="form-input" style="width: 100px;" placeholder="0" min="0" step="0.5">
            `;
            this.listaTecnicosProyecto.appendChild(div);
        });
    }

    /**
     * Calculate project costs and profitability
     */
    calcularProyecto() {
        if (Object.keys(this.reportData.costosTecnicos).length === 0) {
            this.showNotification('Por favor, primero genere el análisis completo.', 'error');
            return;
        }

        const nombreProyecto = document.getElementById('proyecto-nombre').value || 'Proyecto sin nombre';
        const cliente = document.getElementById('proyecto-cliente').value || 'Cliente no especificado';
        const margen = parseFloat(document.getElementById('proyecto-margen').value) || this.currentMargin;
        const precioCliente = parseFloat(document.getElementById('proyecto-precio-cliente').value) || 0;

        let costoTotalProyecto = 0;
        let totalHorasProyecto = 0;

        const inputs = this.listaTecnicosProyecto.querySelectorAll('input[type="number"]');
        inputs.forEach(input => {
            const horasProyecto = parseFloat(input.value) || 0;
            if (horasProyecto > 0) {
                const tecnicoId = input.dataset.tecnicoId;
                const costoHoraTecnico = this.reportData.costosTecnicos[tecnicoId]?.costoTotalHora || 0;
                costoTotalProyecto += horasProyecto * costoHoraTecnico;
                totalHorasProyecto += horasProyecto;
            }
        });

        if (totalHorasProyecto === 0) {
            this.showNotification('Por favor, asigne horas a al menos un técnico.', 'error');
            return;
        }

        const costoPromedioHoraHombre = costoTotalProyecto / totalHorasProyecto;
        const precioConMargen = costoTotalProyecto * (1 + margen / 100);
        const ganancia = precioConMargen - costoTotalProyecto;

        // Store current project data
        this.currentProject = {
            nombre: nombreProyecto,
            cliente: cliente,
            margen: margen,
            costoTotal: costoTotalProyecto,
            totalHoras: totalHorasProyecto,
            precioConMargen: precioConMargen,
            ganancia: ganancia,
            costoPromedioHoraHombre: costoPromedioHoraHombre,
            precioCliente: precioCliente
        };

        this.proyectoResultados.classList.remove('hidden');
        document.getElementById('resultado-proyecto-nombre').textContent = nombreProyecto;
        document.getElementById('resultado-proyecto-cliente').textContent = cliente;
        document.getElementById('proyecto-costo-total').textContent = formatCurrency(costoTotalProyecto);
        document.getElementById('proyecto-total-horas').textContent = totalHorasProyecto;
        document.getElementById('proyecto-precio-margen').textContent = formatCurrency(precioConMargen);
        document.getElementById('proyecto-ganancia').textContent = formatCurrency(ganancia);
        document.getElementById('proyecto-costo-hora-hombre').textContent = formatCurrency(costoPromedioHoraHombre);

        // Mostrar comparación con precio del cliente si está ingresado
        if (precioCliente > 0) {
            this.mostrarComparacionPrecioCliente(costoTotalProyecto, precioCliente);
        } else {
            document.getElementById('proyecto-comparacion').classList.add('hidden');
        }
    }

    /**
     * Muestra la comparación entre el costo del proyecto y el precio que paga el cliente
     */
    mostrarComparacionPrecioCliente(costoTotal, precioCliente) {
        const comparacionDiv = document.getElementById('proyecto-comparacion');
        comparacionDiv.classList.remove('hidden');

        const gananciaReal = precioCliente - costoTotal;
        const margenReal = (gananciaReal / precioCliente) * 100;
        const porcentajeCosto = (costoTotal / precioCliente) * 100;

        // Actualizar valores
        document.getElementById('precio-cliente-display').textContent = formatCurrency(precioCliente);
        document.getElementById('costo-proyecto-display').textContent = formatCurrency(costoTotal);
        document.getElementById('ganancia-real-display').textContent = formatCurrency(gananciaReal);
        document.getElementById('margen-real-display').textContent = `${margenReal.toFixed(1)}%`;
        document.getElementById('porcentaje-costo').textContent = `${porcentajeCosto.toFixed(1)}%`;

        // Actualizar barra de progreso
        const barraCosto = document.getElementById('barra-costo');
        barraCosto.style.width = `${Math.min(porcentajeCosto, 100)}%`;

        // Determinar rentabilidad y actualizar indicador
        const indicadorDiv = document.getElementById('indicador-rentabilidad');
        const iconoSpan = document.getElementById('icono-rentabilidad');
        const textoSpan = document.getElementById('texto-rentabilidad');
        const mensajeP = document.getElementById('mensaje-rentabilidad');

        if (gananciaReal > 0) {
            // Proyecto rentable
            if (margenReal >= 20) {
                indicadorDiv.style.background = 'linear-gradient(145deg, rgba(34, 197, 94, 0.2), rgba(34, 197, 94, 0.1))';
                indicadorDiv.style.border = '2px solid var(--green-500)';
                iconoSpan.textContent = '✅';
                textoSpan.textContent = 'PROYECTO MUY RENTABLE';
                textoSpan.style.color = 'var(--green-400)';
                mensajeP.textContent = `Excelente margen de ganancia del ${margenReal.toFixed(1)}%. El proyecto es altamente rentable.`;
                mensajeP.style.color = 'var(--green-400)';
            } else if (margenReal >= 10) {
                indicadorDiv.style.background = 'linear-gradient(145deg, rgba(34, 197, 94, 0.15), rgba(34, 197, 94, 0.05))';
                indicadorDiv.style.border = '2px solid var(--green-600)';
                iconoSpan.textContent = '✅';
                textoSpan.textContent = 'PROYECTO RENTABLE';
                textoSpan.style.color = 'var(--green-500)';
                mensajeP.textContent = `Buen margen de ganancia del ${margenReal.toFixed(1)}%. El proyecto es rentable.`;
                mensajeP.style.color = 'var(--green-500)';
            } else {
                indicadorDiv.style.background = 'linear-gradient(145deg, rgba(234, 179, 8, 0.2), rgba(234, 179, 8, 0.1))';
                indicadorDiv.style.border = '2px solid var(--yellow-500)';
                iconoSpan.textContent = '⚠️';
                textoSpan.textContent = 'MARGEN BAJO';
                textoSpan.style.color = 'var(--yellow-400)';
                mensajeP.textContent = `Margen de solo ${margenReal.toFixed(1)}%. Considera renegociar el precio con el cliente.`;
                mensajeP.style.color = 'var(--yellow-400)';
            }
        } else {
            // Proyecto no rentable
            indicadorDiv.style.background = 'linear-gradient(145deg, rgba(239, 68, 68, 0.2), rgba(239, 68, 68, 0.1))';
            indicadorDiv.style.border = '2px solid var(--red-500)';
            iconoSpan.textContent = '❌';
            textoSpan.textContent = 'PROYECTO NO RENTABLE';
            textoSpan.style.color = 'var(--red-400)';
            mensajeP.textContent = `¡ATENCIÓN! Pérdida de ${formatCurrency(Math.abs(gananciaReal))}. El precio del cliente no cubre los costos.`;
            mensajeP.style.color = 'var(--red-400)';
        }

        // Cambiar color de ganancia real según sea positiva o negativa
        const gananciaRealEl = document.getElementById('ganancia-real-display');
        const margenRealEl = document.getElementById('margen-real-display');

        if (gananciaReal >= 0) {
            gananciaRealEl.style.color = 'var(--green-400)';
            margenRealEl.style.color = 'var(--green-400)';
        } else {
            gananciaRealEl.style.color = 'var(--red-400)';
            margenRealEl.style.color = 'var(--red-400)';
        }
    }

    /**
     * Save current project to saved projects list
     */
    guardarProyecto() {
        if (!this.currentProject) {
            this.showNotification('No hay proyecto calculado para guardar.', 'error');
            return;
        }

        const proyecto = {
            ...this.currentProject,
            id: Date.now().toString(),
            fecha: new Date().toISOString()
        };

        this.proyectosGuardados.push(proyecto);
        this.renderProyectosGuardados();
        this.guardarDatos();
        this.showNotification('Proyecto guardado correctamente');

        // Reset project form
        this.formProyectoInfo.reset();
        this.formProyecto.reset();
        this.proyectoResultados.classList.add('hidden');
        this.currentProject = null;
    }
}

// Initialize the application
const app = new CostManagementApp();

// Make app globally available for inline event handlers
window.app = app;

// Export for module usage
export default CostManagementApp;
