
import { useState, useEffect, useRef } from 'react'
import Plotly from 'plotly.js-dist-min'
import './App.css'

function App() {
  const [symbol, setSymbol] = useState('')
  const [marketData, setMarketData] = useState(null)
  const indiaTime = new Date(
  new Date().toLocaleString('en-US', {
    timeZone: 'Asia/Kolkata'
  })
)

const day = indiaTime.getDay()
const minutes = indiaTime.getHours() * 60 + indiaTime.getMinutes()

const hasMarketData = marketData &&
  Object.values(marketData).some(index => index?.value != null)

const marketStatus = !hasMarketData
  ? 'Data unavailable'
  : day >= 1 && day <= 5 && minutes >= 555 && minutes < 930
    ? 'Scheduled trading hours'
    : 'Outside trading hours'
  const [activeSection, setActiveSection] = useState('dashboard')
  const [stock, setStock] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [schedulerStatus, setSchedulerStatus] = useState(null)
  const [manualUpdating, setManualUpdating] = useState(false)
  const [updateMessage, setUpdateMessage] = useState('')

  const [history, setHistory] = useState([])
  const [chartRange, setChartRange] = useState('3M')
  const chartRef = useRef(null)
  const comparisonChartRef = useRef(null)
  const filteredHistory = chartRange === 'ALL'
  ? history
  : history.filter((item) => {
      const date = new Date(item.date)
      const cutoff = new Date()

      const months = {
        '1M': 1,
        '3M': 3,
        '6M': 6,
        '1Y': 12
      }

      cutoff.setMonth(cutoff.getMonth() - months[chartRange])

      return date >= cutoff
    })
  const [prediction, setPrediction] = useState(null)
  const [news, setNews] = useState([])
  const [modelComparison, setModelComparison] = useState(null)
  const [modelComparisonLoading, setModelComparisonLoading] = useState(false)
  const [comparison, setComparison] = useState(null)
  const [compareSymbols, setCompareSymbols] = useState('')
  useEffect(() => {
  async function fetchSchedulerStatus() {
    try {
      const response = await fetch(
        'https://growthlens-85l5.onrender.com/scheduler-status'
      )

      if (!response.ok) {
        throw new Error('Unable to fetch scheduler status')
      }

      const data = await response.json()
      setSchedulerStatus(data)

    } catch (error) {
      console.error('Scheduler status error:', error)
    }
  }

  fetchSchedulerStatus()

  const interval = setInterval(fetchSchedulerStatus, 30000)

  return () => clearInterval(interval)
}, [])
useEffect(() => {
  async function fetchMarketData() {
    try {
      const response = await fetch(
        'https://growthlens-85l5.onrender.com/market-overview'
      )

      if (!response.ok) {
        throw new Error('Unable to fetch market data')
      }

      const data = await response.json()
      setMarketData(data)

    } catch (error) {
      console.error('Market data error:', error)
    }
  }

  fetchMarketData()
}, [])
  useEffect(() => {
  if (!chartRef.current || history.length === 0) return
  const isPositiveTrend =
  filteredHistory[filteredHistory.length - 1].close >=
  filteredHistory[0].close
  const calculateMA = (period) => {
  return filteredHistory.map((item, index) => {
    if (index < period - 1) return null

    const values = filteredHistory
      .slice(index - period + 1, index + 1)
      .map(stock => stock.close)

    return values.reduce((sum, price) => sum + price, 0) / period
  })
}

  Plotly.newPlot(
    chartRef.current,
   [
  {
    x: filteredHistory.map(item => item.date),
    y: filteredHistory.map(item => item.close),
    type: 'scatter',
    mode: 'lines',
    fill: 'tozeroy',
    fillcolor: isPositiveTrend
    ? 'rgba(22, 163, 106, 0.08)'
    : 'rgba(224, 68, 68, 0.08)',
    name: 'Closing Price',
    hovertemplate: '<b>Closing Price</b><br>₹%{y:.2f}<extra></extra>',
    line: {
      color: isPositiveTrend ? '#16a36a' : '#e04444',
      width: 3,
      shape: 'linear'
    }
  },
  {
    x: [filteredHistory[filteredHistory.length - 1].date],
    y: [filteredHistory[filteredHistory.length - 1].close],
    type: 'scatter',
    mode: 'markers',
    name: 'Latest Price',
    marker: {
      color: isPositiveTrend ? '#16a36a' : '#e04444',
      size: 10,
      line: {
        color: '#ffffff',
        width: 2
      }
    },
    hovertemplate: '<b>Latest Price</b><br>₹%{y:.2f}<extra></extra>'
  },
  {
    x: filteredHistory.map(item => item.date),
    y: calculateMA(5),
    type: 'scatter',
    mode: 'lines',
    name: '5-Day Moving Average',
    hovertemplate: '<b>5-Day Average</b><br>₹%{y:.2f}<extra></extra>',
    line: {
      color: '#3b82f6',
      width: 2,
      shape: 'linear'
    }
  },
  {
    x: filteredHistory.map(item => item.date),
    y: calculateMA(20),
    type: 'scatter',
    mode: 'lines',
    name: '20-Day Moving Average',
    hovertemplate: '<b>20-Day Average</b><br>₹%{y:.2f}<extra></extra>',
    line: {
      color: '#f59e0b',
      width: 2,
      shape: 'linear'
    }
  }
],
   
{
  title: {
    text: 'Stock Price Performance',
    font: {
      size: 20,
      color: '#172033'
    },
    x: 0.02,
    xanchor: 'left'
  },

  paper_bgcolor: '#ffffff',
  plot_bgcolor: '#ffffff',

  font: {
    family: 'Arial, sans-serif',
    color: '#526078',
    size: 12
  },

 hovermode: 'x unified',

hoverlabel: {
  bgcolor: '#ffffff',
  bordercolor: '#3b82f6',
  font: {
    family: 'Arial, sans-serif',
    size: 13,
    color: '#172033'
  },
  namelength: -1
},
  hoverlabel: {
  bgcolor: '#ffffff',
  bordercolor: '#dfe5ee',
  font: {
    family: 'Arial, sans-serif',
    size: 13,
    color: '#172033'
  },
  namelength: -1
},

  xaxis: {
  title: '',
  showgrid: false,
  showline: true,
  linecolor: '#e5eaf1',
  showspikes: true,
  spikemode: 'across',
  tickfont: { color: '#8490a3', size: 11 },
  zeroline: false,
  rangeslider: { visible: false }
},

  yaxis: {
  title: 'Price (₹)',
  showgrid: true,
  gridcolor: '#e9eef5',
  gridwidth: 1,
  showspikes: true,
  range: [
  Math.min(...filteredHistory.map(item => item.close)) * 0.98,
  Math.max(...filteredHistory.map(item => item.close)) * 1.02
  ],
  spikemode: 'across',
  linecolor: '#e5eaf1',
  tickfont: { color: '#8490a3', size: 11 },
  zeroline: false,
  side: 'left'
},

  
legend: {
  orientation: 'h',
  y: -0.22,
  x: 0,
  xanchor: 'left',
  font: {
    size: 12,
    color: '#526078'
  },
  bgcolor: 'rgba(255,255,255,0)',
  borderwidth: 0,
  itemwidth: 90
},
shapes: [
  {
    type: 'line',
    xref: 'paper',
    x0: 0,
    x1: 1,
    yref: 'y',
    y0: filteredHistory[filteredHistory.length - 1].close,
    y1: filteredHistory[filteredHistory.length - 1].close,
    line: {
      color: isPositiveTrend ? '#16a36a' : '#e04444',
      width: 1.5,
      dash: 'dash'
    }
  }
],
annotations: [
  {
    xref: 'paper',
    x: 1.02,
    yref: 'y',
    y: filteredHistory[filteredHistory.length - 1].close,
    text: `₹${filteredHistory[filteredHistory.length - 1].close.toFixed(2)}`,
    showarrow: false,
    xanchor: 'left',
    bgcolor: isPositiveTrend ? '#16a36a' : '#e04444',
    borderpad: 5,
    font: {
      color: '#ffffff',
      size: 11
    }
  }
],

  autosize: true,

  margin: {
    t: 65,
    l: 65,
    r: 90,
    b: 75
  }
},
    {
  responsive: true,
  displaylogo: false,
  displayModeBar: 'hover'
}
  )

  return () => Plotly.purge(chartRef.current)
}, [filteredHistory])

async function handleManualUpdate() {
  try {
    setManualUpdating(true)
    setUpdateMessage('')

    const response = await fetch(
      'https://growthlens-85l5.onrender.com/update-stocks',
      { method: 'POST' }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.detail || 'Stock update failed')
    }

    setUpdateMessage(data.message)

    // Refresh scheduler information
    const statusResponse = await fetch(
      'https://growthlens-85l5.onrender.com/scheduler-status'
    )

    if (statusResponse.ok) {
      const statusData = await statusResponse.json()
      setSchedulerStatus(statusData)
    }

  } catch (error) {
    setUpdateMessage(error.message)

  } finally {
    setManualUpdating(false)
  }
}


useEffect(() => {
 

  if (!comparison || !comparisonChartRef.current) return

  const symbols = Object.keys(comparison.comparison)
  const performances = Object.values(comparison.comparison)

  Plotly.newPlot(
    comparisonChartRef.current,
    [{
      x: symbols,
      y: performances,
      type: 'bar',
      marker: {
        color: performances.map(value =>
          value >= 0 ? '#22c55e' : '#ef4444'
        )
      }
    }],
    {
      title: 'Stock Performance Comparison',
      paper_bgcolor: '#0b1220',
      plot_bgcolor: '#0b1220',
      font: { color: '#ffffff' },
      yaxis: { title: 'Performance (%)' },
      margin: { t: 50, r: 20, b: 50, l: 55 }
    },
    { responsive: true }
  )

  return () => Plotly.purge(comparisonChartRef.current)
}, [comparison])

  async function analyseStock() {
    if (!symbol.trim()) {
      setError('Please enter a stock symbol.')
      return
    }

    setLoading(true)
    setError('')
    setStock(null)

    try {
      const response = await fetch(
        `https://growthlens-85l5.onrender.com/stock/${symbol.trim().toUpperCase()}`
      )

      if (!response.ok) {
        throw new Error('Stock not found or server error.')
      }

      const data = await response.json()
      setStock(data)
      const historyResponse = await fetch(
  `https://growthlens-85l5.onrender.com/history/${symbol.trim().toUpperCase()}`
)

if (!historyResponse.ok) {
  throw new Error('Unable to fetch historical stock data.')
}

const historyData = await historyResponse.json()
setHistory(historyData.history)
const predictionResponse = await fetch(
  `https://growthlens-85l5.onrender.com/predict/${symbol.trim().toUpperCase()}`
)

if (!predictionResponse.ok) {
  throw new Error('Unable to fetch stock prediction.')
}

const predictionData = await predictionResponse.json()
setPrediction(predictionData.prediction)
const modelComparisonResponse = await fetch(
  `https://growthlens-85l5.onrender.com/compare-models/${symbol.trim().toUpperCase()}`
)

if (!modelComparisonResponse.ok) {
  throw new Error('Unable to compare prediction models.')
}

const modelComparisonData = await modelComparisonResponse.json()
setModelComparison(modelComparisonData.model_comparison)
const newsResponse = await fetch(
  `https://growthlens-85l5.onrender.com/news/${symbol.trim().toUpperCase()}`
)

if (!newsResponse.ok) {
  throw new Error('Unable to fetch financial news.')
}

const newsData = await newsResponse.json()
setNews(newsData.news)
    } catch (err) {
      setError(err.message || 'Unable to connect to the backend.')
    } finally {
      setLoading(false)
    }
  }

async function compareStocks() {
  try {
    setError('')
    setComparison(null)

    const response = await fetch(
      `https://growthlens-85l5.onrender.com/compare?symbols=${encodeURIComponent(compareSymbols)}`
    )

    if (!response.ok) {
      throw new Error('Unable to compare stocks.')
    }

    const data = await response.json()
    setComparison(data)

  } catch (err) {
    setError(err.message)
  }
}


const calculateInvestmentVerdict = () => {
  if (!stock || !prediction || !modelComparison) {
    return null
  }

  let score = 0
  let reasons = []

  // 1. ML Prediction
  if (prediction.predicted_direction === 'UP') {
    score += 2
    reasons.push('ML prediction indicates upward movement.')
  } else {
    score -= 2
    reasons.push('ML prediction indicates downward movement.')
  }

  // 2. RSI Analysis
  const rsi = Number(stock.rsi)

  if (stock.rsi !== null && stock.rsi !== undefined) {
    if (rsi >= 30 && rsi <= 60) {
      score += 1
      reasons.push('RSI indicates healthy momentum.')
    } else if (rsi > 70) {
      score -= 1
      reasons.push('RSI indicates an overbought condition.')
    } else if (rsi < 30) {
      reasons.push('RSI indicates an oversold condition.')
    }
  }

  // 3. Moving Average Analysis
  const ma5 = Number(stock.moving_average_5)
  const ma20 = Number(stock.moving_average_20)

  if (
    stock.moving_average_5 != null &&
    stock.moving_average_20 != null
  ) {
    if (ma5 > ma20) {
      score += 1
      reasons.push('Short-term trend is bullish.')
    } else if (ma5 < ma20) {
      score -= 1
      reasons.push('Short-term trend is bearish.')
    }
  }

  // 4. Daily Price Movement
  const change = Number(stock.change)

  if (stock.change != null) {
    if (change > 0) {
      score += 1
      reasons.push('Stock has positive daily movement.')
    } else if (change < 0) {
      score -= 1
      reasons.push('Stock has negative daily movement.')
    }
  }

  // 5. Final Verdict
  let verdict = 'HOLD'

  if (score >= 3) {
    verdict = 'BUY'
  } else if (score <= -3) {
    verdict = 'SELL'
  }

  return { verdict, score, reasons }
}


  return (
    <div className="app-layout">
      <aside className="sidebar">
  <h2 className="sidebar-logo">
    Growth<span>Lens</span>
  </h2>

  <nav className="sidebar-nav">

    <a href="#dashboard"
      className={`nav-link ${activeSection === 'dashboard' ? 'active' : ''}`}
      onClick={() => setActiveSection('dashboard')}>
      <span>▦</span> Dashboard
    </a>

    <a href="#stock-analysis"
      className={`nav-link ${activeSection === 'stock-analysis' ? 'active' : ''}`}
      onClick={() => setActiveSection('stock-analysis')}>
      <span>↗</span> Stock Analysis
    </a>

    <a href="#comparison"
      className={`nav-link ${activeSection === 'comparison' ? 'active' : ''}`}
      onClick={() => setActiveSection('comparison')}>
      <span>⇄</span> Compare Stocks
    </a>

    <a href="#predictions"
      className={`nav-link ${activeSection === 'predictions' ? 'active' : ''}`}
      onClick={() => setActiveSection('predictions')}>
      <span>✧</span> AI Predictions
    </a>

    <a href="#news"
      className={`nav-link ${activeSection === 'news' ? 'active' : ''}`}
      onClick={() => setActiveSection('news')}>
      <span>▤</span> Market News
    </a>

    <a href="#automation"
      className={`nav-link ${activeSection === 'automation' ? 'active' : ''}`}
      onClick={() => setActiveSection('automation')}>
      <span>⟳</span> Automation
    </a>

  </nav>

  <div className="sidebar-footer">
    <div className="footer-line"></div>
    <p>GrowthLens</p>
    <span>AI Stock Assistant · v1.0</span>
  </div>
</aside>

    <div className="app" id="dashboard">
 <header className="header">
  <h1>Welcome to <span>Growth<span>Lens</span></span></h1>
  <p>Your intelligent companion for smarter stock market insights.</p>
  <p className="header-tagline">
  Understand the market. Analyse stocks. Make informed decisions.
</p>
</header>

<section className="market-overview">
  <div className="section-heading">
  <div className="market-heading">
    <div>
      <h2>Market Overview</h2>
      <p>Indian indices, commodities & currency</p>
    </div>

    <span className={`market-status ${
      marketStatus === 'Scheduled trading hours'
        ? 'status-open'
        : marketStatus === 'Data unavailable'
          ? 'status-unavailable'
          : 'status-closed'
    }`}>
      <span className="status-dot"></span>
      {marketStatus}
    </span>
  </div>
</div>

  <div className="market-cards">
    {['NIFTY 50', 'SENSEX', 'GOLD', 'SILVER', 'CRUDE OIL', 'USD/INR'].map((name) => {
      const index = marketData?.[name]
      const isPositive = index?.change >= 0

      return (
        <div className="market-card" key={name}>
          <h3>{name}</h3>

          <h2>
            {index?.value != null
              ? index.value.toLocaleString('en-IN', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2
                })
              : 'Loading...'}
          </h2>
          <p className="market-unit">
            {name === 'NIFTY 50' || name === 'SENSEX'
              ? 'Index points'
              : name === 'GOLD' || name === 'SILVER'
              ? 'USD / troy oz'
              : name === 'CRUDE OIL'
              ? 'USD / barrel'
              : 'INR per USD'}
          </p>

          {index?.change != null ? (
            <p className={isPositive ? 'market-positive' : 'market-negative'}>
              {isPositive ? '▲' : '▼'} {Math.abs(index.change).toFixed(2)}
              {' '}({index.change_percent > 0 ? '+' : ''}
              {index.change_percent.toFixed(2)}%)
            </p>
          ) : (
            <p>Market data unavailable</p>
          )}
        </div>
      )
    })}
  </div>
</section>



<section className="scheduler-card" id="automation">
  <div className="scheduler-info">
    <h2>Automation</h2>
    <p>
      <span className="automation-dot"></span>
      {schedulerStatus
        ? schedulerStatus.status.toUpperCase()
        : 'Loading...'}
    </p>
  </div>

  <div className="scheduler-details">
    <span>Update interval</span>
    <strong>Every {schedulerStatus?.interval || '1 hour'}</strong>
  </div>

  <div className="scheduler-details">
    <span>Tracked stocks</span>
    <strong>10 companies</strong>
  </div>

  <button onClick={handleManualUpdate} disabled={manualUpdating}>
    {manualUpdating ? 'Updating...' : 'Update Now'}
  </button>

  {updateMessage && <p>{updateMessage}</p>}
</section>



      <main className="dashboard">
        

        <section className="search-box" id="stock-analysis">
         
      <select
        value={symbol}
        onChange={(e) => setSymbol(e.target.value)}
      >
        <option value="">Select a stock</option>
        <option value="RELIANCE">Reliance Industries</option>
        <option value="TCS">Tata Consultancy Services</option>
        <option value="INFY">Infosys</option>
        <option value="HDFCBANK">HDFC Bank</option>
        <option value="ICICIBANK">ICICI Bank</option>
        <option value="SBIN">State Bank of India</option>
        <option value="ITC">ITC Limited</option>
        <option value="TMPV">Tata Motors Passenger Vehicles</option>
        <option value="WIPRO">Wipro</option>
        <option value="LT">Larsen & Toubro</option>
      </select>

          <button onClick={analyseStock} disabled={loading}>
            {loading ? 'Analysing...' : 'Analyse Stock'}
          </button>
        </section>

<section className="comparison-section" id="comparison">
  <h2>Stock Comparison</h2>

  <div className="search-box">
    <input
      type="text"
      value={compareSymbols}
      onChange={(e) => setCompareSymbols(e.target.value)}
      placeholder="e.g RELIANCE,TCS,INFY"
    />

    <button onClick={compareStocks}>
      Compare Stocks
    </button>
  </div>
      

  {comparison && (
   <div className="comparison-results">
    <div className="cards">
      {Object.entries(comparison.comparison).map(
        ([name, performance]) => (
          <div className="card" key={name}>
            <h3>{name}</h3>
          <p style={{
            color: performance >= 0 ? '#22c55e' : '#ef4444',
            fontWeight: 'bold'
          }}>
            {performance > 0 ? '+' : ''}{performance}%
          </p>
          </div>
        )
      )}

     
<div className="card best-performer-card">
  <h3>Best Performer</h3>
  <p className="best-stock-name">{comparison.best_performer}</p>
  <p className="best-stock-percentage">
    {comparison.best_performance}%
  </p>
</div>

    </div>
    
      <div
        ref={comparisonChartRef}
        style={{
          width: '100%',
          height: '350px',
          marginTop: '25px'
        }}
      />
    </div>
  )}
</section>


        {error && <p className="error">{error}</p>}

        {stock && (
          <section className="results">
            <h2>{stock.symbol} Stock Analysis</h2>

            <div className="cards">
              <div className="card">
                <h3>Current Price</h3>
                <p className={Number(stock.stock_data.change) >= 0 ? 'stock-positive' : 'stock-negative'}>
                  ₹{stock.stock_data.price}
                </p>
              </div>

              <div className="card">
                <h3>Daily Change</h3>
               <p className={Number(stock.stock_data.change) >= 0 ? 'stock-positive' : 'stock-negative'}>
                {Number(stock.stock_data.change) > 0 ? '+' : ''}
                {stock.stock_data.change}%
              </p>
              </div>

              <div className="card">
                <h3>RSI</h3>
                <p>{stock.stock_data.rsi}</p>
              </div>

              <div className="card">
                <h3>5-Day Average</h3>
                <p>₹{stock.stock_data.moving_average_5}</p>
              </div>

              <div className="card">
                <h3>20-Day Average</h3>
                <p>₹{stock.stock_data.moving_average_20}</p>
              </div>

              <div className="card">
                <h3>Day High / Low</h3>
                <p>₹{stock.stock_data.high} / ₹{stock.stock_data.low}</p>
              </div>
              
            </div>
            <div className="card chart-card">
              <h3>Stock Price Chart</h3>
              <div className="chart-range-controls">
                {['1M', '3M', '6M', '1Y', 'ALL'].map((range) => (
                  <button
                    key={range}
                    className={`chart-range-button ${chartRange === range ? 'active' : ''}`}
                    onClick={() => setChartRange(range)}
                  >
                    {range}
                  </button>
                ))}
                <button
                className="chart-range-button"
                onClick={() => {
                  Plotly.relayout(chartRef.current, {
                    'xaxis.autorange': true,
                    'yaxis.autorange': true
                  })
                  setChartRange('3M')
                }}
                >
                Reset Zoom
              </button>
              </div>
              <div
                ref={chartRef}
                style={{ width: '100%', height: '400px' }}
              ></div>
            </div>

{prediction && (
  <div className="prediction-section" id="predictions">
    <h2>AI Stock Predictions</h2>

   <div className="cards">
  <div className="card">
    <h3>Predicted Price</h3>
    <p style={{
      color: prediction.predicted_direction === 'UP' ? '#16a36a' : '#ef4444'
    }}>
      ₹{prediction.predicted_price}
    </p>
  </div>

  <div className="card">
    <h3>Predicted Direction</h3>
    <p style={{
      color: prediction.predicted_direction === 'UP' ? '#16a36a' : '#ef4444'
    }}>
      {prediction.predicted_direction}
    </p>
  </div>

  <div className="card">
    <h3>Historical Accuracy</h3>
    <p style={{ color: '#3b82f6'}}>
      {prediction.historical_direction_accuracy}%
    </p>
  </div>
</div>




    {prediction.shap_explanations && (
      <div className="shap-card">
        <h3>AI Prediction Explainability</h3>

        <p>
          Understand which factors influenced the predicted price.
        </p>

        {Object.entries(prediction.shap_explanations).map(
          ([feature, value]) => (
            <div className="shap-row" key={feature}>
              <span>
                {feature.replaceAll('_', ' ')}
              </span>

              <strong className={
                value >= 0
                  ? 'positive-impact'
                  : 'negative-impact'
              }>
                {value > 0 ? '+' : ''}
                {Number(value).toFixed(4)}
              </strong>
              <div className="shap-bar-track">
              <div
                className={`shap-bar ${
                  value >= 0 ? 'bar-positive' : 'bar-negative'
                }`}
                style={{
                  width: `${
                    Math.abs(value) /
                    Math.max(
                      ...Object.values(prediction.shap_explanations).map(Math.abs),
                      1
                    ) * 100
                  }%`
                }}
              />
            </div>

              <small>
                {value >= 0
                  ? 'Pushes prediction higher'
                  : 'Pushes prediction lower'}
              </small>
            </div>
          )
        )}
        {modelComparison && (
  <div className="shap-card">
    <h3>ML Model Comparison</h3>
    <p>Compare the performance of two machine learning models.</p>

    
<div className="model-comparison-grid">
  {Object.entries(modelComparison).map(([model, metrics]) => (
    <div className="model-card" key={model}>
      <h3>{model}</h3>


<div className="investment-verdict">
  {calculateInvestmentVerdict() && (
  <>
  <h3> GrowthLens AI Investment Verdict</h3>

  
<div className={`verdict-result ${
  calculateInvestmentVerdict()?.verdict === 'BUY'
    ? 'verdict-buy'
    : calculateInvestmentVerdict()?.verdict === 'SELL'
      ? 'verdict-sell'
      : 'verdict-hold'
}`}>
  {calculateInvestmentVerdict()?.verdict || 'HOLD'}
</div>


  <p className="verdict-description">
    {prediction.predicted_direction === 'UP'
      ? 'Our AI model predicts an upward price movement. The stock shows potential positive momentum.'
      : 'Our AI model predicts a downward price movement. The stock may face negative price pressure.'}
  </p>

  <div className="verdict-details">
    <span>AI Predicted Direction</span>
    <strong>{prediction.predicted_direction}</strong>
  </div>

  <div className="verdict-details">
    <span>Historical Direction Accuracy</span>
    <strong>{prediction.historical_direction_accuracy}%</strong>
  </div>

  <small>
    Educational insight based on model predictions, not guaranteed
    investment advice. Consider other market indicators before trading.
  </small>
    </>
)}
</div>


    
      <div className="model-metric">
        <span>Mean Absolute Error (MAE)</span>
        <strong>{Number(metrics.MAE).toFixed(2)}</strong>
      </div>

<div className="mae-comparison">
  <h3>MAE Performance</h3>
  <p>Lower error indicates better prediction performance.</p>

  {(() => {
    const models = Object.entries(modelComparison)
    const maxMAE = Math.max(...models.map(([, metrics]) => Number(metrics.MAE)))

    return models.map(([model, metrics]) => (
      <div className="mae-row" key={model}>
        <div className="mae-label">
          <span>{model}</span>
          <strong>{Number(metrics.MAE).toFixed(2)}</strong>
        </div>

        <div className="mae-track">
          <div
            className="mae-fill"
            style={{
              width: `${(Number(metrics.MAE) / maxMAE) * 100}%`
            }}
          />
        </div>
      </div>
    ))
  })()}
</div>


      <div className="model-metric">
        <span>Direction Accuracy</span>
        <strong>{Number(metrics["Direction Accuracy"]).toFixed(2)}%</strong>
      </div>
    </div>
  ))}
</div>

  </div>
)}
      </div>
    )}


    <p className="prediction-note">
      Machine learning estimates based on historical data.
      Not financial advice.
    </p>
  </div>
  
)}
      

     
<div className="card news-section" id="news">
  <h3>Financial News & Sentiment</h3>

  {news.length === 0 ? (
    <p>No financial news available.</p>
  ) : (
    news.map((article, index) => (
      <div className="news-item" key={index}>
        <h4>
          <a
            href={article.link}
            target="_blank"
            rel="noopener noreferrer"
          >
            {article.title}
          </a>
        </h4>

        <p>Sentiment: <strong>{article.sentiment}</strong></p>
        <p>Confidence: {article.confidence}%</p>
        <hr />
      </div>
    ))
  )}
</div>


      {/* GrowthLens Insights */}
      

            <div className="card insight">
              <h3>GrowthLens Insights</h3>
              <p>{stock.insights.overall_insight}</p>
              <small>{stock.insights.disclaimer}</small>
            </div>
          </section>
        )}

       
      </main>
    </div>
    </div>
  )
}

export default App
