import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serveStatic } from 'hono/cloudflare-workers'

const app = new Hono()

app.use('/api/*', cors())
app.use('/static/*', serveStatic({ root: './public' }))

app.get('/', (c) => {
  return c.html(`
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>DILO Benchmarking Platform</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
    <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/plotly.js-dist@2.26.0/plotly.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js"></script>
    <style>
        .tab-content { display: none; }
        .tab-content.active { display: block; }
        .sidebar {
            position: fixed;
            left: 0;
            top: 0;
            bottom: 0;
            width: 320px;
            background: #f8f9fa;
            padding: 20px;
            overflow-y: auto;
            border-right: 1px solid #ddd;
        }
        .main-content {
            margin-left: 340px;
            padding: 20px;
        }
        @media (prefers-color-scheme: dark) {
            .sidebar { background: #1e293b; border-right: 1px solid #334155; }
            body { background: #0f172a; color: #e2e8f0; }
            input, select, textarea { background: #334155; color: #e2e8f0; border-color: #475569; }
        }
        .stacked-bar-container { height: 100px; margin-bottom: 20px; }
        .form-section { background: white; padding: 20px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); margin-bottom: 20px; }
        @media (prefers-color-scheme: dark) {
            .form-section { background: #1e293b; }
        }
    </style>
</head>
<body class="bg-gray-50 dark:bg-gray-900">
    <div class="sidebar">
        <div class="mb-6">
            <h2 class="text-xl font-bold mb-4">DILO Benchmark</h2>
            <p class="text-sm text-gray-600 dark:text-gray-400">2,171 observations</p>
        </div>
        
        <div class="mb-6">
            <h3 class="font-semibold mb-3">Filters & Controls</h3>
            
            <div class="mb-3">
                <label class="block text-sm font-medium mb-1">Study Type</label>
                <select id="filterType" class="w-full p-2 border rounded text-sm">
                    <!-- Populated dynamically -->
                </select>
            </div>
            
            <div class="mb-3">
                <label class="block text-sm font-medium mb-1">Region</label>
                <select id="filterRegion" class="w-full p-2 border rounded text-sm">
                    <!-- Populated dynamically -->
                </select>
            </div>
            
            <div class="mb-3">
                <label class="block text-sm font-medium mb-1">Country</label>
                <select id="filterCountry" class="w-full p-2 border rounded text-sm">
                    <!-- Populated dynamically -->
                </select>
            </div>
            
            <div class="mb-3">
                <label class="block text-sm font-medium mb-1">Industry</label>
                <select id="filterIndustry" class="w-full p-2 border rounded text-sm">
                    <!-- Populated dynamically -->
                </select>
            </div>
            
            <div class="mb-3">
                <label class="block text-sm font-medium mb-1">Workstream</label>
                <select id="filterWorkstream" class="w-full p-2 border rounded text-sm">
                    <!-- Populated dynamically -->
                </select>
            </div>
            
            <button onclick="applyFilters()" class="w-full bg-blue-600 text-white p-2 rounded hover:bg-blue-700 mb-4">
                <i class="fas fa-filter mr-2"></i>Apply Filters
            </button>
        </div>
        
        <hr class="my-4">
        
        <div class="mb-6">
            <h3 class="font-semibold mb-3">Upload Client Data</h3>
            
            <div class="mb-3">
                <label class="block text-sm font-medium mb-1">Client Name</label>
                <input type="text" id="clientName" value="Client" class="w-full p-2 border rounded text-sm">
            </div>
            
            <div class="mb-3">
                <input type="file" id="clientFile" accept=".xlsx,.xls" class="w-full text-sm">
            </div>
            
            <div class="grid grid-cols-2 gap-2 mb-3">
                <button onclick="downloadTemplate()" class="bg-green-600 text-white p-2 rounded hover:bg-green-700 text-sm">
                    <i class="fas fa-download mr-1"></i> Template
                </button>
                <button onclick="clearClientData()" class="bg-red-600 text-white p-2 rounded hover:bg-red-700 text-sm">
                    <i class="fas fa-trash mr-1"></i> Clear
                </button>
            </div>
            
            <button onclick="addToBenchmarks()" class="w-full bg-purple-600 text-white p-2 rounded hover:bg-purple-700 text-sm">
                <i class="fas fa-plus mr-1"></i> Add to Benchmarks
            </button>
        </div>
    </div>

    <div class="main-content">
        <h1 class="text-3xl font-bold mb-6">DILO Benchmark Analysis</h1>
        
        <div class="mb-4 border-b">
            <nav class="flex space-x-4">
                <button onclick="showTab('work')" class="tab-btn px-4 py-2 font-medium border-b-2 border-blue-600" data-tab="work">
                    Work Category Analysis
                </button>
                <button onclick="showTab('vaNva')" class="tab-btn px-4 py-2 font-medium border-b-2 border-transparent hover:border-gray-300" data-tab="vaNva">
                    VA vs NVA Analysis
                </button>
                <button onclick="showTab('process')" class="tab-btn px-4 py-2 font-medium border-b-2 border-transparent hover:border-gray-300" data-tab="process">
                    Process Studies
                </button>
                <button onclick="showTab('entry')" class="tab-btn px-4 py-2 font-medium border-b-2 border-transparent hover:border-gray-300" data-tab="entry">
                    <i class="fas fa-keyboard mr-2"></i>Data Entry
                </button>
            </nav>
        </div>
        
        <!-- Work Category Tab -->
        <div id="workTab" class="tab-content active">
            <div class="mb-4">
                <label class="block text-sm font-medium mb-1">Work View</label>
                <select id="workView" onchange="updateWorkView()" class="p-2 border rounded">
                    <option value="horizontal">Horizontal Box Graph</option>
                    <option value="pie">Pie Chart</option>
                    <option value="box">Box and Whisker Plot</option>
                </select>
            </div>
            
            <div id="workCharts">
                <h3 class="text-xl font-semibold mb-4">Work Category Distribution</h3>
                
                <div class="mb-4">
                    <h4 class="font-medium mb-2">Benchmark - Amalgamated Analysis</h4>
                    <div class="stacked-bar-container">
                        <canvas id="workBenchmarkChart"></canvas>
                    </div>
                </div>
                
                <div class="mb-4">
                    <h4 class="font-medium mb-2">Client Data</h4>
                    <div class="stacked-bar-container">
                        <canvas id="workClientChart"></canvas>
                    </div>
                    <p class="text-sm text-gray-600 dark:text-gray-400">Upload or enter client data to see comparison</p>
                </div>
                
                <div class="mb-4">
                    <h4 class="font-medium mb-2">Best Practice</h4>
                    <div class="stacked-bar-container">
                        <canvas id="workBestPracticeChart"></canvas>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- VA vs NVA Tab -->
        <div id="vaNvaTab" class="tab-content">
            <div class="mb-4">
                <label class="block text-sm font-medium mb-1">VA vs NVA View</label>
                <select id="vaNvaView" onchange="updateVaNvaView()" class="p-2 border rounded">
                    <option value="horizontal">Horizontal Box Graph</option>
                    <option value="pie">Pie Chart</option>
                    <option value="box">Box and Whisker Plot</option>
                </select>
            </div>
            
            <div id="vaNvaCharts">
                <h3 class="text-xl font-semibold mb-4">VA vs NVA Distribution</h3>
                
                <div class="mb-4">
                    <h4 class="font-medium mb-2">Benchmark</h4>
                    <div class="stacked-bar-container">
                        <canvas id="vaNvaBenchmarkChart"></canvas>
                    </div>
                </div>
                
                <div class="mb-4">
                    <h4 class="font-medium mb-2">Client Data</h4>
                    <div class="stacked-bar-container">
                        <canvas id="vaNvaClientChart"></canvas>
                    </div>
                </div>
                
                <div class="mb-4">
                    <h4 class="font-medium mb-2">Best Practice</h4>
                    <div class="stacked-bar-container">
                        <canvas id="vaNvaBestPracticeChart"></canvas>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Process Studies Tab -->
        <div id="processTab" class="tab-content">
            <div class="mb-4">
                <label class="block text-sm font-medium mb-1">Process View</label>
                <select id="processView" onchange="updateProcessView()" class="p-2 border rounded">
                    <option value="horizontal">Horizontal Box Graph</option>
                    <option value="pie">Pie Chart</option>
                    <option value="box">Box and Whisker Plot</option>
                </select>
            </div>
            
            <div id="processCharts">
                <h3 class="text-xl font-semibold mb-4">Process Study Distribution</h3>
                
                <div class="mb-4">
                    <h4 class="font-medium mb-2">Benchmark</h4>
                    <div class="stacked-bar-container">
                        <canvas id="processBenchmarkChart"></canvas>
                    </div>
                </div>
                
                <div class="mb-4">
                    <h4 class="font-medium mb-2">Client Data</h4>
                    <div class="stacked-bar-container">
                        <canvas id="processClientChart"></canvas>
                    </div>
                </div>
                
                <div class="mb-4">
                    <h4 class="font-medium mb-2">Best Practice</h4>
                    <div class="stacked-bar-container">
                        <canvas id="processBestPracticeChart"></canvas>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Data Entry Tab -->
        <div id="entryTab" class="tab-content">
            <h3 class="text-2xl font-semibold mb-4">Direct Data Entry</h3>
            <p class="text-gray-600 dark:text-gray-400 mb-6">Enter client observation data directly into the system</p>
            
            <form id="clientEntryForm" class="form-section" onsubmit="event.preventDefault(); addClientEntry();">
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                    <div>
                        <label class="block text-sm font-medium mb-1">Study Type *</label>
                        <select id="entryType" required class="w-full p-2 border rounded">
                            <option value="Supervision">Supervision</option>
                            <option value="Sales">Sales</option>
                            <option value="Process">Process</option>
                        </select>
                    </div>
                    
                    <div>
                        <label class="block text-sm font-medium mb-1">Region *</label>
                        <select id="entryRegion" required class="w-full p-2 border rounded">
                            <!-- Populated dynamically -->
                        </select>
                    </div>
                    
                    <div>
                        <label class="block text-sm font-medium mb-1">Country *</label>
                        <select id="entryCountry" required class="w-full p-2 border rounded">
                            <!-- Populated dynamically -->
                        </select>
                    </div>
                    
                    <div>
                        <label class="block text-sm font-medium mb-1">Industry *</label>
                        <select id="entryIndustry" required class="w-full p-2 border rounded">
                            <!-- Populated dynamically -->
                        </select>
                    </div>
                    
                    <div>
                        <label class="block text-sm font-medium mb-1">Workstream *</label>
                        <select id="entryStream" required class="w-full p-2 border rounded">
                            <!-- Populated dynamically -->
                        </select>
                    </div>
                </div>
                
                <h4 class="font-semibold mb-3">Work Categories (hours)</h4>
                <div class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-6">
                    <div>
                        <label class="block text-sm mb-1">Active Supervision</label>
                        <input type="number" id="entryAS" step="0.1" min="0" value="0" class="w-full p-2 border rounded">
                    </div>
                    <div>
                        <label class="block text-sm mb-1">Passive Supervision</label>
                        <input type="number" id="entryPS" step="0.1" min="0" value="0" class="w-full p-2 border rounded">
                    </div>
                    <div>
                        <label class="block text-sm mb-1">Training</label>
                        <input type="number" id="entryTR" step="0.1" min="0" value="0" class="w-full p-2 border rounded">
                    </div>
                    <div>
                        <label class="block text-sm mb-1">Administration</label>
                        <input type="number" id="entryAD" step="0.1" min="0" value="0" class="w-full p-2 border rounded">
                    </div>
                    <div>
                        <label class="block text-sm mb-1">Manual Work</label>
                        <input type="number" id="entryMW" step="0.1" min="0" value="0" class="w-full p-2 border rounded">
                    </div>
                    <div>
                        <label class="block text-sm mb-1">Travelling</label>
                        <input type="number" id="entryTL" step="0.1" min="0" value="0" class="w-full p-2 border rounded">
                    </div>
                    <div>
                        <label class="block text-sm mb-1">Available</label>
                        <input type="number" id="entryAV" step="0.1" min="0" value="0" class="w-full p-2 border rounded">
                    </div>
                </div>
                
                <h4 class="font-semibold mb-3">VA/NVA (hours or %)</h4>
                <div class="grid grid-cols-2 gap-3 mb-6">
                    <div>
                        <label class="block text-sm mb-1">Value Add (VA)</label>
                        <input type="number" id="entryVA" step="0.1" min="0" value="0" class="w-full p-2 border rounded">
                    </div>
                    <div>
                        <label class="block text-sm mb-1">Non-Value Add (NVA)</label>
                        <input type="number" id="entryNVA" step="0.1" min="0" value="0" class="w-full p-2 border rounded">
                    </div>
                </div>
                
                <h4 class="font-semibold mb-3">Process Studies (% or hours)</h4>
                <div class="grid grid-cols-3 gap-3 mb-6">
                    <div>
                        <label class="block text-sm mb-1">Productive (PR)</label>
                        <input type="number" id="entryPR" step="0.1" min="0" value="0" class="w-full p-2 border rounded">
                    </div>
                    <div>
                        <label class="block text-sm mb-1">Ready/Other (RO)</label>
                        <input type="number" id="entryRO" step="0.1" min="0" value="0" class="w-full p-2 border rounded">
                    </div>
                    <div>
                        <label class="block text-sm mb-1">Delays/Other (DO)</label>
                        <input type="number" id="entryDO" step="0.1" min="0" value="0" class="w-full p-2 border rounded">
                    </div>
                </div>
                
                <div class="flex gap-3">
                    <button type="submit" class="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700">
                        <i class="fas fa-plus mr-2"></i>Add Entry
                    </button>
                    <button type="reset" class="bg-gray-500 text-white px-6 py-2 rounded hover:bg-gray-600">
                        <i class="fas fa-redo mr-2"></i>Reset Form
                    </button>
                </div>
            </form>
            
            <div id="entryStatus" class="mt-4 p-4 bg-blue-50 dark:bg-blue-900 rounded hidden">
                <p class="text-blue-800 dark:text-blue-100">
                    <i class="fas fa-info-circle mr-2"></i>
                    <span id="entryStatusText"></span>
                </p>
            </div>
        </div>
        
        <!-- AI Analysis Section -->
        <div class="mt-8 border-t pt-6">
            <details class="bg-white dark:bg-gray-800 rounded-lg p-4 shadow">
                <summary class="cursor-pointer font-semibold text-lg">
                    🤖 AI Driven Commentary
                </summary>
                <div class="mt-4">
                    <button onclick="generateAIAnalysis()" class="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
                        Analyze Current View
                    </button>
                    <div id="aiAnalysis" class="mt-4 prose dark:prose-invert"></div>
                </div>
            </details>
        </div>
        
        <!-- Copyright -->
        <div class="mt-8 border-t pt-4">
            <p class="text-sm text-gray-600 dark:text-gray-400">
                Renoir Benchmarking Platform<br>
                Copyright © 2025 Keith Symondson and the Renoir Group<br>
                This software and data is proprietary and confidential. For internal use only.
            </p>
        </div>
    </div>

    <script src="/static/app.js"></script>
</body>
</html>
  `)
})

export default app
