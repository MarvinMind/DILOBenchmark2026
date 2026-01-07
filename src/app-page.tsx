// Main application page with authentication
export function renderAppPage(username: string, role: string) {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>DILO Benchmarking Platform</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
    <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/chartjs-plugin-datalabels@2.2.0/dist/chartjs-plugin-datalabels.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/plotly.js-dist@2.26.0/plotly.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js"></script>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
    <style>
        * { font-family: 'Inter', sans-serif; }
        body { margin: 0; padding: 0; }
        
        /* Top Navigation */
        .top-nav {
            background: linear-gradient(135deg, #001C44 0%, #0011AB 50%, #0027FF 100%);
            color: white;
            padding: 12px 32px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            box-shadow: 0 2px 8px rgba(0,0,0,0.15);
            height: 72px;
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            z-index: 1000;
        }
        .logo-container {
            display: flex;
            align-items: center;
            gap: 16px;
        }
        .logo-img {
            height: 40px;
            width: auto;
        }
        .top-nav-title {
            font-size: 24px;
            font-weight: 700;
        }
        .user-info {
            display: flex;
            align-items: center;
            gap: 16px;
        }
        .user-name {
            font-weight: 500;
            font-size: 14px;
        }
        .user-role {
            font-size: 12px;
            opacity: 0.8;
        }
        .logout-btn {
            background: rgba(255,255,255,0.15);
            padding: 8px 16px;
            border-radius: 6px;
            font-size: 14px;
            cursor: pointer;
            transition: all 0.2s;
            border: 1px solid rgba(255,255,255,0.3);
            color: white;
            text-decoration: none;
        }
        .logout-btn:hover {
            background: rgba(255,255,255,0.25);
        }
        
        /* Existing styles */
        .tab-content { display: none; }
        .tab-content.active { display: block; }
        .sidebar {
            position: fixed;
            left: 0;
            top: 72px;
            bottom: 0;
            width: 320px;
            background: #f8f9fa;
            padding: 20px;
            overflow-y: auto;
            border-right: 1px solid #ddd;
        }
        .main-content {
            margin-left: 340px;
            margin-top: 72px;
            padding: 20px;
        }
        .stacked-bar-container { height: 180px; margin-bottom: 30px; position: relative; }
        .stacked-bar-container canvas { width: 100% !important; height: 100% !important; }
        .pie-chart-container { height: 350px; margin-bottom: 30px; position: relative; display: flex; justify-content: center; align-items: center; }
        .pie-chart-container canvas { max-width: 350px; max-height: 350px; width: 100% !important; height: 100% !important; }
        .chart-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 30px; margin-bottom: 40px; }
        .chart-card { background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
        .chart-title { font-size: 16px; font-weight: 600; margin-bottom: 15px; text-align: center; color: #374151; }
        .form-section { background: white; padding: 20px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); margin-bottom: 20px; }
    </style>
</head>
<body class="bg-gray-50">
    <!-- Top Navigation -->
    <div class="top-nav">
        <div class="logo-container">
            <img src="/static/ycp-renoir-logo.png" alt="YCP Renoir" class="logo-img">
            <div class="top-nav-title">DILO Benchmarking</div>
        </div>
        <div class="user-info">
            <div>
                <div class="user-name">${username}</div>
                <div class="user-role">${role}</div>
            </div>
            <a href="/api/logout" onclick="return confirm('Logout?')" class="logout-btn">
                <i class="fas fa-sign-out-alt mr-2"></i>Logout
            </a>
        </div>
    </div>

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
            <h3 class="font-semibold mb-3">Actions</h3>
            <button onclick="downloadTemplate()" class="w-full bg-green-600 text-white p-2 rounded hover:bg-green-700 text-sm mb-2">
                <i class="fas fa-download mr-1"></i> Download Template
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
                <h3 class="text-xl font-semibold mb-6">Work Category Distribution</h3>
                <p class="text-sm text-gray-600 dark:text-gray-400 mb-6">Amalgamated Analysis Observations over 13 years for All Industries and Workstreams (Averaged)</p>
                
                <div class="chart-card mb-6">
                    <h4 class="chart-title">Benchmark</h4>
                    <div class="stacked-bar-container">
                        <canvas id="workBenchmarkChart"></canvas>
                    </div>
                </div>
                
                <div class="chart-card mb-6">
                    <h4 class="chart-title">Test File</h4>
                    <div class="stacked-bar-container">
                        <canvas id="workClientChart"></canvas>
                    </div>
                </div>
                
                <div class="chart-card mb-6">
                    <h4 class="chart-title">Best Practice for All Industries & Workstreams (Averaged)</h4>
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
                <h3 class="text-xl font-semibold mb-6">VA vs NVA Distribution</h3>
                
                <div class="chart-card mb-6">
                    <h4 class="chart-title">Benchmark</h4>
                    <div class="stacked-bar-container">
                        <canvas id="vaNvaBenchmarkChart"></canvas>
                    </div>
                </div>
                
                <div class="chart-card mb-6">
                    <h4 class="chart-title">Test File</h4>
                    <div class="stacked-bar-container">
                        <canvas id="vaNvaClientChart"></canvas>
                    </div>
                </div>
                
                <div class="chart-card mb-6">
                    <h4 class="chart-title">Best Practice</h4>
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
                <h3 class="text-xl font-semibold mb-6">Process Study Distribution</h3>
                
                <div class="chart-card mb-6">
                    <h4 class="chart-title">Benchmark</h4>
                    <div class="stacked-bar-container">
                        <canvas id="processBenchmarkChart"></canvas>
                    </div>
                </div>
                
                <div class="chart-card mb-6">
                    <h4 class="chart-title">Test File</h4>
                    <div class="stacked-bar-container">
                        <canvas id="processClientChart"></canvas>
                    </div>
                </div>
                
                <div class="chart-card mb-6">
                    <h4 class="chart-title">Best Practice</h4>
                    <div class="stacked-bar-container">
                        <canvas id="processBestPracticeChart"></canvas>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Data Entry Tab -->
        <div id="entryTab" class="tab-content">
            <h3 class="text-2xl font-semibold mb-4">Spreadsheet Data Entry</h3>
            <p class="text-gray-600 dark:text-gray-400 mb-4">Enter multiple client observations in spreadsheet format. Data is held pending until you click "Compare to Benchmarks" or "Save to Database".</p>
            
            <div class="mb-4 flex gap-3">
                <button onclick="addNewRow()" class="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">
                    <i class="fas fa-plus mr-2"></i>Add Row
                </button>
                <button onclick="compareClientData()" class="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
                    <i class="fas fa-chart-bar mr-2"></i>Compare to Benchmarks
                </button>
                <button onclick="clearAllRows()" class="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700">
                    <i class="fas fa-trash mr-2"></i>Clear All
                </button>
                <button onclick="addToBenchmarks()" class="bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700">
                    <i class="fas fa-database mr-2"></i>Save to Database
                </button>
            </div>
            
            <div class="bg-white dark:bg-gray-800 rounded-lg shadow overflow-x-auto">
                <table id="dataEntryTable" class="w-full text-sm">
                    <thead class="bg-gray-100 dark:bg-gray-700 sticky top-0">
                        <tr>
                            <th class="p-2 border">#</th>
                            <th class="p-2 border">Type</th>
                            <th class="p-2 border">Region</th>
                            <th class="p-2 border">Country</th>
                            <th class="p-2 border">Industry</th>
                            <th class="p-2 border">Workstream</th>
                            <th class="p-2 border">AS</th>
                            <th class="p-2 border">PS</th>
                            <th class="p-2 border" id="col3Header">TR/SK</th>
                            <th class="p-2 border" id="col4Header">AD/MK</th>
                            <th class="p-2 border" id="col5Header">MW/CO</th>
                            <th class="p-2 border">TL</th>
                            <th class="p-2 border">AV</th>
                            <th class="p-2 border">VA</th>
                            <th class="p-2 border">NVA</th>
                            <th class="p-2 border">PR</th>
                            <th class="p-2 border">RO</th>
                            <th class="p-2 border">DO</th>
                            <th class="p-2 border">Actions</th>
                        </tr>
                    </thead>
                    <tbody id="dataEntryTableBody">
                        <!-- Rows added dynamically -->
                    </tbody>
                </table>
            </div>
            
            <div id="pendingDataInfo" class="mt-4 p-4 bg-yellow-50 dark:bg-yellow-900/30 rounded hidden">
                <p class="text-yellow-800 dark:text-yellow-100">
                    <i class="fas fa-exclamation-triangle mr-2"></i>
                    <span id="pendingDataText">0 observations pending. Use "Compare to Benchmarks" to view, or "Save to Database" to permanently add.</span>
                </p>
            </div>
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

  `;
}
