import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serveStatic } from 'hono/cloudflare-workers'

const app = new Hono()

// Enable CORS for API routes
app.use('/api/*', cors())

// Serve static files
app.use('/static/*', serveStatic({ root: './public' }))

// Authentication middleware (simplified - you'll want to enhance this)
const authMiddleware = async (c: any, next: any) => {
  const session = c.req.header('X-Session-Token')
  // For now, we'll skip authentication - you can add it later
  await next()
}

// API Routes
app.post('/api/auth/login', async (c) => {
  const { username, password } = await c.req.json()
  // TODO: Implement proper authentication
  if (username && password) {
    return c.json({ success: true, token: 'demo-token-' + Date.now() })
  }
  return c.json({ success: false, message: 'Invalid credentials' }, 401)
})

// Upload and process client Excel file
app.post('/api/upload-client-data', async (c) => {
  try {
    const formData = await c.req.formData()
    const file = formData.get('file')
    const clientName = formData.get('clientName') as string || 'Client'
    
    if (!file || !(file instanceof File)) {
      return c.json({ error: 'No file uploaded' }, 400)
    }

    // Read file as array buffer
    const arrayBuffer = await file.arrayBuffer()
    const base64 = Buffer.from(arrayBuffer).toString('base64')
    
    return c.json({ 
      success: true, 
      clientName,
      data: base64,
      message: 'File uploaded successfully' 
    })
  } catch (error: any) {
    return c.json({ error: error.message }, 500)
  }
})

// Get benchmark data statistics
app.get('/api/benchmark-stats', async (c) => {
  const filters = {
    type: c.req.query('type'),
    region: c.req.query('region'),
    country: c.req.query('country'),
    industry: c.req.query('industry'),
    workstream: c.req.query('workstream')
  }
  
  // TODO: Query from D1 database
  // For now, return sample data structure
  return c.json({
    workCategories: {
      AS: 1.5, PS: 2.0, TR: 0.5, AD: 1.8, MW: 1.2, TL: 0.8, AV: 0.2
    },
    vaNva: {
      VA: 45, NVA: 55
    },
    processStudies: {
      PR: 60, RO: 25, DO: 15
    },
    filters
  })
})

// Main page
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
    <script src="https://cdn.jsdelivr.net/npm/axios@1.6.0/dist/axios.min.js"></script>
    <style>
        .tab-content { display: none; }
        .tab-content.active { display: block; }
        .logo-dark { display: none; }
        .logo-light { display: block; }
        @media (prefers-color-scheme: dark) {
            .logo-dark { display: block; }
            .logo-light { display: none; }
        }
        .sidebar {
            position: fixed;
            left: 0;
            top: 0;
            bottom: 0;
            width: 300px;
            background: #f8f9fa;
            padding: 20px;
            overflow-y: auto;
            border-right: 1px solid #ddd;
        }
        .main-content {
            margin-left: 320px;
            padding: 20px;
        }
        @media (prefers-color-scheme: dark) {
            .sidebar {
                background: #1e293b;
                border-right: 1px solid #334155;
            }
            body {
                background: #0f172a;
                color: #e2e8f0;
            }
        }
        .chart-container {
            position: relative;
            height: 400px;
            margin-bottom: 20px;
        }
        .stacked-bar-container {
            height: 100px;
            margin-bottom: 20px;
        }
    </style>
</head>
<body class="bg-gray-50 dark:bg-gray-900">
    <!-- Sidebar -->
    <div class="sidebar">
        <div class="mb-6">
            <h2 class="text-xl font-bold mb-4">DILO Benchmark</h2>
        </div>
        
        <div class="mb-6">
            <h3 class="font-semibold mb-3">Filters & Controls</h3>
            
            <div class="mb-3">
                <label class="block text-sm font-medium mb-1">Study Type</label>
                <select id="filterType" class="w-full p-2 border rounded">
                    <option value="All">All</option>
                    <option value="Process">Process</option>
                    <option value="Sales">Sales</option>
                    <option value="Supervision">Supervision</option>
                </select>
            </div>
            
            <div class="mb-3">
                <label class="block text-sm font-medium mb-1">Region</label>
                <select id="filterRegion" class="w-full p-2 border rounded">
                    <option value="All">All</option>
                    <option value="Europe">Europe</option>
                    <option value="North America">North America</option>
                    <option value="South East Asia">South East Asia</option>
                </select>
            </div>
            
            <div class="mb-3">
                <label class="block text-sm font-medium mb-1">Country</label>
                <select id="filterCountry" class="w-full p-2 border rounded">
                    <option value="All">All</option>
                    <option value="United Kingdom">United Kingdom</option>
                    <option value="United States of America">United States of America</option>
                    <option value="Singapore">Singapore</option>
                </select>
            </div>
            
            <div class="mb-3">
                <label class="block text-sm font-medium mb-1">Industry</label>
                <select id="filterIndustry" class="w-full p-2 border rounded">
                    <option value="All">All</option>
                    <option value="Financial Services">Financial Services</option>
                    <option value="Healthcare and Life Sciences">Healthcare and Life Sciences</option>
                </select>
            </div>
            
            <div class="mb-3">
                <label class="block text-sm font-medium mb-1">Workstream</label>
                <select id="filterWorkstream" class="w-full p-2 border rounded">
                    <option value="All">All</option>
                    <option value="Finance and Revenue">Finance and Revenue</option>
                    <option value="HR">HR</option>
                    <option value="IT">IT</option>
                    <option value="Operations">Operations</option>
                </select>
            </div>
            
            <button onclick="applyFilters()" class="w-full bg-blue-600 text-white p-2 rounded hover:bg-blue-700">
                Apply Filters
            </button>
        </div>
        
        <hr class="my-4">
        
        <div class="mb-6">
            <h3 class="font-semibold mb-3">Upload Client Data</h3>
            
            <div class="mb-3">
                <label class="block text-sm font-medium mb-1">Client Name</label>
                <input type="text" id="clientName" value="Client" class="w-full p-2 border rounded">
            </div>
            
            <div class="mb-3">
                <input type="file" id="clientFile" accept=".xlsx,.xls" class="w-full text-sm">
            </div>
            
            <div class="grid grid-cols-2 gap-2">
                <button onclick="downloadTemplate()" class="bg-green-600 text-white p-2 rounded hover:bg-green-700 text-sm">
                    <i class="fas fa-download mr-1"></i> Template
                </button>
                <button onclick="addToBenchmarks()" class="bg-purple-600 text-white p-2 rounded hover:bg-purple-700 text-sm">
                    <i class="fas fa-plus mr-1"></i> Add
                </button>
            </div>
        </div>
    </div>

    <!-- Main Content -->
    <div class="main-content">
        <h1 class="text-3xl font-bold mb-6">DILO Benchmark Analysis</h1>
        
        <!-- Tabs -->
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
            </nav>
        </div>
        
        <!-- Tab Content -->
        <div id="workTab" class="tab-content active">
            <div class="mb-4 flex gap-4">
                <div>
                    <label class="block text-sm font-medium mb-1">Work View</label>
                    <select id="workView" onchange="updateWorkView()" class="p-2 border rounded">
                        <option value="horizontal">Horizontal Box Graph</option>
                        <option value="pie">Pie Chart</option>
                        <option value="box">Box and Whisker Plot</option>
                        <option value="scatter">Scatter Graph</option>
                        <option value="histogram">Histogram</option>
                    </select>
                </div>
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
                    <p class="text-sm text-gray-600 dark:text-gray-400">Upload client data to see comparison</p>
                </div>
                
                <div class="mb-4">
                    <h4 class="font-medium mb-2">Best Practice</h4>
                    <div class="stacked-bar-container">
                        <canvas id="workBestPracticeChart"></canvas>
                    </div>
                </div>
            </div>
        </div>
        
        <div id="vaNvaTab" class="tab-content">
            <div class="mb-4">
                <label class="block text-sm font-medium mb-1">VA vs NVA View</label>
                <select id="vaNvaView" onchange="updateVaNvaView()" class="p-2 border rounded">
                    <option value="horizontal">Horizontal Box Graph</option>
                    <option value="pie">Pie Chart</option>
                    <option value="box">Box and Whisker Plot</option>
                    <option value="histogram">Histogram</option>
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
        
        <div id="processTab" class="tab-content">
            <div class="mb-4">
                <label class="block text-sm font-medium mb-1">Process View</label>
                <select id="processView" onchange="updateProcessView()" class="p-2 border rounded">
                    <option value="horizontal">Horizontal Box Graph</option>
                    <option value="pie">Pie Chart</option>
                    <option value="box">Box and Whisker Plot</option>
                    <option value="scatter">Scatter Graph</option>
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
