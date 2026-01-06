// Global state
let benchmarkData = null;
let clientData = null;
let bestPracticeData = null;
let currentFilters = {
    type: 'All',
    region: 'All',
    country: 'All',
    industry: 'All',
    workstream: 'All'
};

// Color schemes
const workCategoryColors = {
    'AS': 'rgb(0,255,0)',      // Active Supervision
    'PS': 'rgb(0,130,0)',      // Passive Supervision
    'TR': 'rgb(0,0,255)',      // Training
    'AD': 'rgb(255,255,0)',    // Administration
    'MW': 'rgb(255,128,0)',    // Manual Work
    'TL': 'rgb(204,51,103)',   // Travelling
    'AV': 'rgb(255,0,0)'       // Available
};

const workCategoryLabels = {
    'AS': 'Active Supervision',
    'PS': 'Passive Supervision',
    'TR': 'Training',
    'AD': 'Administration',
    'MW': 'Manual Work',
    'TL': 'Travelling',
    'AV': 'Available'
};

const vaNvaColors = {
    'VA': 'rgb(0,255,0)',
    'NVA': 'rgb(255,0,0)'
};

const processColors = {
    'PR': 'rgb(0,255,0)',
    'RO': 'rgb(0,0,255)',
    'DO': 'rgb(255,0,0)'
};

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    loadSampleBenchmarkData();
    loadSampleBestPracticeData();
    initializeCharts();
    setupFileUpload();
    
    // Add filter change listeners
    ['filterType', 'filterRegion', 'filterCountry', 'filterIndustry', 'filterWorkstream'].forEach(id => {
        document.getElementById(id)?.addEventListener('change', () => {
            currentFilters[id.replace('filter', '').toLowerCase()] = document.getElementById(id).value;
        });
    });
});

// Tab switching
function showTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Remove active state from all buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('border-blue-600');
        btn.classList.add('border-transparent');
    });
    
    // Show selected tab
    const tab = document.getElementById(tabName + 'Tab');
    if (tab) {
        tab.classList.add('active');
    }
    
    // Highlight selected button
    const btn = document.querySelector(`[data-tab="${tabName}"]`);
    if (btn) {
        btn.classList.add('border-blue-600');
        btn.classList.remove('border-transparent');
    }
    
    // Refresh charts for the active tab
    if (tabName === 'work') {
        updateWorkView();
    } else if (tabName === 'vaNva') {
        updateVaNvaView();
    } else if (tabName === 'process') {
        updateProcessView();
    }
}

// Load sample benchmark data (replace with actual data loading)
function loadSampleBenchmarkData() {
    // Generate sample data that mimics the Python application
    const sampleSize = 100;
    benchmarkData = [];
    
    for (let i = 0; i < sampleSize; i++) {
        benchmarkData.push({
            TYPE: ['Process', 'Sales', 'Supervision'][Math.floor(Math.random() * 3)],
            REGION: ['Europe', 'North America', 'South East Asia'][Math.floor(Math.random() * 3)],
            STREAM: ['Finance and Revenue', 'HR', 'IT', 'Operations'][Math.floor(Math.random() * 4)],
            COUNTRY: ['United Kingdom', 'United States of America', 'Singapore'][Math.floor(Math.random() * 3)],
            INDUSTRY: ['Financial Services', 'Healthcare and Life Sciences'][Math.floor(Math.random() * 2)],
            AS: Math.random() * 5 + 0.5,
            PS: Math.random() * 5 + 0.5,
            TR: Math.random() * 3 + 0.2,
            AD: Math.random() * 4 + 0.5,
            MW: Math.random() * 3 + 0.5,
            TL: Math.random() * 2 + 0.3,
            AV: Math.random() * 2 + 0.1,
            VA: Math.random() * 60 + 30,
            NVA: Math.random() * 40 + 10,
            PR: Math.random() * 70 + 20,
            RO: Math.random() * 30 + 10,
            DO: Math.random() * 20 + 5
        });
    }
}

// Load sample best practice data
function loadSampleBestPracticeData() {
    bestPracticeData = {
        AS: 3.5, PS: 1.5, TR: 1.0, AD: 0.8, MW: 0.5, TL: 0.5, AV: 0.2,
        VA: 75, NVA: 25,
        PR: 80, RO: 15, DO: 5
    };
}

// Filter data based on current filters
function filterData(data) {
    return data.filter(row => {
        if (currentFilters.type !== 'All' && row.TYPE !== currentFilters.type) return false;
        if (currentFilters.region !== 'All' && row.REGION !== currentFilters.region) return false;
        if (currentFilters.country !== 'All' && row.COUNTRY !== currentFilters.country) return false;
        if (currentFilters.industry !== 'All' && row.INDUSTRY !== currentFilters.industry) return false;
        if (currentFilters.workstream !== 'All' && row.STREAM !== currentFilters.workstream) return false;
        return true;
    });
}

// Calculate averages for filtered data
function calculateAverages(data, columns) {
    if (!data || data.length === 0) return {};
    
    const sums = {};
    columns.forEach(col => sums[col] = 0);
    
    data.forEach(row => {
        columns.forEach(col => {
            sums[col] += row[col] || 0;
        });
    });
    
    const averages = {};
    columns.forEach(col => {
        averages[col] = sums[col] / data.length;
    });
    
    return averages;
}

// Calculate percentages for stacked bar chart
function calculatePercentages(data, columns) {
    const total = columns.reduce((sum, col) => sum + (data[col] || 0), 0);
    const percentages = {};
    
    columns.forEach(col => {
        percentages[col] = total > 0 ? (data[col] / total) * 100 : 0;
    });
    
    return percentages;
}

// Create horizontal stacked bar chart
function createStackedBarChart(canvasId, data, colors, labels) {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    
    // Destroy existing chart
    if (ctx.chart) {
        ctx.chart.destroy();
    }
    
    const datasets = Object.keys(data).map(key => ({
        label: labels[key] || key,
        data: [data[key]],
        backgroundColor: colors[key],
        borderWidth: 0
    }));
    
    ctx.chart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: [''],
            datasets: datasets
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'bottom'
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.dataset.label + ': ' + context.parsed.x.toFixed(1) + '%';
                        }
                    }
                }
            },
            scales: {
                x: {
                    stacked: true,
                    max: 100,
                    ticks: {
                        callback: function(value) {
                            return value + '%';
                        }
                    }
                },
                y: {
                    stacked: true,
                    display: false
                }
            }
        }
    });
}

// Create pie chart
function createPieChart(canvasId, data, colors, labels) {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    
    if (ctx.chart) {
        ctx.chart.destroy();
    }
    
    const chartLabels = Object.keys(data).map(key => labels[key] || key);
    const chartData = Object.values(data);
    const chartColors = Object.keys(data).map(key => colors[key]);
    
    ctx.chart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: chartLabels,
            datasets: [{
                data: chartData,
                backgroundColor: chartColors,
                borderWidth: 2,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom'
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = ((context.parsed / total) * 100).toFixed(1);
                            return context.label + ': ' + percentage + '%';
                        }
                    }
                }
            }
        }
    });
}

// Initialize all charts
function initializeCharts() {
    updateWorkView();
    updateVaNvaView();
    updateProcessView();
}

// Apply filters and refresh data
function applyFilters() {
    currentFilters = {
        type: document.getElementById('filterType').value,
        region: document.getElementById('filterRegion').value,
        country: document.getElementById('filterCountry').value,
        industry: document.getElementById('filterIndustry').value,
        workstream: document.getElementById('filterWorkstream').value
    };
    
    // Refresh all charts
    initializeCharts();
    
    alert('Filters applied successfully!');
}

// Update work category charts
function updateWorkView() {
    const view = document.getElementById('workView')?.value || 'horizontal';
    const workColumns = ['AS', 'PS', 'TR', 'AD', 'MW', 'TL', 'AV'];
    
    // Filter benchmark data (exclude Process type)
    const filtered = filterData(benchmarkData).filter(row => row.TYPE !== 'Process');
    const benchAvg = calculateAverages(filtered, workColumns);
    const benchPerc = calculatePercentages(benchAvg, workColumns);
    
    if (view === 'horizontal') {
        createStackedBarChart('workBenchmarkChart', benchPerc, workCategoryColors, workCategoryLabels);
        
        // Client chart
        if (clientData) {
            const clientFiltered = filterData(clientData).filter(row => row.TYPE !== 'Process');
            const clientAvg = calculateAverages(clientFiltered, workColumns);
            const clientPerc = calculatePercentages(clientAvg, workColumns);
            createStackedBarChart('workClientChart', clientPerc, workCategoryColors, workCategoryLabels);
        }
        
        // Best practice chart
        const bpPerc = calculatePercentages(bestPracticeData, workColumns);
        createStackedBarChart('workBestPracticeChart', bpPerc, workCategoryColors, workCategoryLabels);
    } else if (view === 'pie') {
        createPieChart('workBenchmarkChart', benchPerc, workCategoryColors, workCategoryLabels);
        
        if (clientData) {
            const clientFiltered = filterData(clientData).filter(row => row.TYPE !== 'Process');
            const clientAvg = calculateAverages(clientFiltered, workColumns);
            const clientPerc = calculatePercentages(clientAvg, workColumns);
            createPieChart('workClientChart', clientPerc, workCategoryColors, workCategoryLabels);
        }
        
        const bpPerc = calculatePercentages(bestPracticeData, workColumns);
        createPieChart('workBestPracticeChart', bpPerc, workCategoryColors, workCategoryLabels);
    }
}

// Update VA vs NVA charts
function updateVaNvaView() {
    const view = document.getElementById('vaNvaView')?.value || 'horizontal';
    const vaNvaColumns = ['VA', 'NVA'];
    
    const filtered = filterData(benchmarkData).filter(row => row.TYPE !== 'Process');
    const benchAvg = calculateAverages(filtered, vaNvaColumns);
    const benchPerc = calculatePercentages(benchAvg, vaNvaColumns);
    
    if (view === 'horizontal') {
        createStackedBarChart('vaNvaBenchmarkChart', benchPerc, vaNvaColors, {});
        
        if (clientData) {
            const clientFiltered = filterData(clientData).filter(row => row.TYPE !== 'Process');
            const clientAvg = calculateAverages(clientFiltered, vaNvaColumns);
            const clientPerc = calculatePercentages(clientAvg, vaNvaColumns);
            createStackedBarChart('vaNvaClientChart', clientPerc, vaNvaColors, {});
        }
        
        const bpPerc = calculatePercentages(bestPracticeData, vaNvaColumns);
        createStackedBarChart('vaNvaBestPracticeChart', bpPerc, vaNvaColors, {});
    } else if (view === 'pie') {
        createPieChart('vaNvaBenchmarkChart', benchPerc, vaNvaColors, {});
        
        if (clientData) {
            const clientFiltered = filterData(clientData).filter(row => row.TYPE !== 'Process');
            const clientAvg = calculateAverages(clientFiltered, vaNvaColumns);
            const clientPerc = calculatePercentages(clientAvg, vaNvaColumns);
            createPieChart('vaNvaClientChart', clientPerc, vaNvaColors, {});
        }
        
        const bpPerc = calculatePercentages(bestPracticeData, vaNvaColumns);
        createPieChart('vaNvaBestPracticeChart', bpPerc, vaNvaColors, {});
    }
}

// Update process study charts
function updateProcessView() {
    const view = document.getElementById('processView')?.value || 'horizontal';
    const processColumns = ['PR', 'RO', 'DO'];
    
    const filtered = filterData(benchmarkData).filter(row => row.TYPE === 'Process');
    const benchAvg = calculateAverages(filtered, processColumns);
    const benchPerc = calculatePercentages(benchAvg, processColumns);
    
    if (view === 'horizontal') {
        createStackedBarChart('processBenchmarkChart', benchPerc, processColors, {});
        
        if (clientData) {
            const clientFiltered = filterData(clientData).filter(row => row.TYPE === 'Process');
            const clientAvg = calculateAverages(clientFiltered, processColumns);
            const clientPerc = calculatePercentages(clientAvg, processColumns);
            createStackedBarChart('processClientChart', clientPerc, processColors, {});
        }
        
        const bpPerc = calculatePercentages(bestPracticeData, processColumns);
        createStackedBarChart('processBestPracticeChart', bpPerc, processColors, {});
    } else if (view === 'pie') {
        createPieChart('processBenchmarkChart', benchPerc, processColors, {});
        
        if (clientData) {
            const clientFiltered = filterData(clientData).filter(row => row.TYPE === 'Process');
            const clientAvg = calculateAverages(clientFiltered, processColumns);
            const clientPerc = calculatePercentages(clientAvg, processColumns);
            createPieChart('processClientChart', clientPerc, processColors, {});
        }
        
        const bpPerc = calculatePercentages(bestPracticeData, processColumns);
        createPieChart('processBestPracticeChart', bpPerc, processColors, {});
    }
}

// Setup file upload handler
function setupFileUpload() {
    const fileInput = document.getElementById('clientFile');
    if (!fileInput) return;
    
    fileInput.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        try {
            const data = await file.arrayBuffer();
            const workbook = XLSX.read(data, { type: 'array' });
            const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
            const jsonData = XLSX.utils.sheet_to_json(firstSheet);
            
            // Validate and normalize column names
            clientData = normalizeClientData(jsonData);
            
            if (clientData) {
                alert('Client data loaded successfully! The charts will now show your client data.');
                initializeCharts();
            } else {
                alert('Error: The uploaded file is missing required columns. Please use the template.');
            }
        } catch (error) {
            console.error('Error reading file:', error);
            alert('Error reading Excel file: ' + error.message);
        }
    });
}

// Normalize client data column names
function normalizeClientData(data) {
    const requiredCols = ['AS', 'PS', 'TR', 'AD', 'MW', 'TL', 'AV', 'VA', 'NVA', 'PR', 'RO', 'DO'];
    const colAliases = {
        'AS': ['active supervision', 'as'],
        'PS': ['passive supervision', 'ps'],
        'TR': ['training', 'tr'],
        'AD': ['administration', 'ad'],
        'MW': ['manual work', 'mw'],
        'TL': ['travelling', 'tl'],
        'AV': ['available', 'av'],
        'VA': ['va'],
        'NVA': ['nva'],
        'PR': ['pr'],
        'RO': ['ro'],
        'DO': ['do']
    };
    
    // Check if data has required columns (case-insensitive)
    const normalizedData = data.map(row => {
        const normalizedRow = {};
        const rowKeys = Object.keys(row).map(k => k.toLowerCase().trim());
        
        for (const [stdName, aliases] of Object.entries(colAliases)) {
            let found = false;
            for (const alias of aliases) {
                const idx = rowKeys.indexOf(alias);
                if (idx !== -1) {
                    normalizedRow[stdName] = parseFloat(Object.values(row)[idx]) || 0;
                    found = true;
                    break;
                }
            }
            if (!found) {
                normalizedRow[stdName] = 0;
            }
        }
        
        // Copy other columns as-is
        for (const [key, value] of Object.entries(row)) {
            const upperKey = key.toUpperCase().trim();
            if (!requiredCols.includes(upperKey)) {
                normalizedRow[upperKey] = value;
            }
        }
        
        return normalizedRow;
    });
    
    return normalizedData;
}

// Download template
function downloadTemplate() {
    // Create a sample template
    const templateData = [
        {
            TYPE: 'Supervision',
            REGION: 'Europe',
            COUNTRY: 'United Kingdom',
            INDUSTRY: 'Financial Services',
            STREAM: 'Operations',
            AS: 2.5, PS: 1.5, TR: 0.8, AD: 1.2, MW: 0.9, TL: 0.6, AV: 0.3,
            VA: 55, NVA: 45,
            PR: 65, RO: 20, DO: 15
        }
    ];
    
    const ws = XLSX.utils.json_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'DILO');
    XLSX.writeFile(wb, 'DILOTemplate.xlsx');
}

// Add to benchmarks (placeholder)
function addToBenchmarks() {
    if (!clientData) {
        alert('Please upload client data first.');
        return;
    }
    
    alert('Add to benchmarks functionality would save the client data to the database. This is a placeholder for that feature.');
}

// Generate AI analysis (placeholder)
function generateAIAnalysis() {
    const analysisDiv = document.getElementById('aiAnalysis');
    if (!analysisDiv) return;
    
    analysisDiv.innerHTML = '<p class="text-gray-600">AI analysis is not yet configured. To enable this feature, you would need to:</p><ul class="list-disc pl-6 mt-2 text-gray-600"><li>Set up an OpenAI API key in your Cloudflare Workers environment</li><li>Configure the API endpoint in the backend</li><li>Implement the analysis prompt based on current view and data</li></ul><p class="mt-4 text-gray-600">For now, you can manually compare the charts to identify:</p><ul class="list-disc pl-6 mt-2 text-gray-600"><li>Gaps between client performance and benchmarks</li><li>Opportunities to increase Active Supervision time</li><li>Areas where client is spending too much time on non-value activities</li><li>Process efficiency improvements (increase PR, reduce DO)</li></ul>';
}
