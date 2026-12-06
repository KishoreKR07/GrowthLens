
import { useState, useEffect, useRef } from 'react'
import Plotly from 'plotly.js-dist-min'
import './App.css'

function App() {
  const [symbol, setSymbol] = useState('RELIANCE')
  const [stock, setStock] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [schedulerStatus, setSchedulerStatus] = useState(null)
  const [manualUpdating, setManualUpdating] = useState(false)
  const [updateMessage, setUpdateMessage] = useState('')

  const [history, setHistory] = useState([])
  const chartRef = useRef(null)
  const comparisonChartRef = useRef(null)
  const [prediction, setPrediction] = useState(null)
  const [news, setNews] = useState([])
  const [modelComparison, setModelComparison] = useState(null)
  const [modelComparisonLoading, setModelComparisonLoading] = useState(false)
  const [comparison, setComparison] = useState(null)
  const [compareSymbols, setCompareSymbols] = useState('RELIANCE,TCS,INFY')
  useEffect(() => {
  async function fetchSchedulerStatus() {
    try {
      const response = await fetch(
        'http://127.0.0.1:8000/scheduler-status'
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
  if (!chartRef.current || history.length === 0) return
  const calculateMA = (period) => {
  return history.map((item, index) => {
    if (index < period - 1) return null

    const values = history
      .slice(index - period + 1, index + 1)
      .map(stock => stock.close)

    return values.reduce((sum, price) => sum + price, 0) / period
  })
}

  Plotly.newPlot(
    chartRef.current,
    [
      {
        x: history.map(item => item.date),
        y: history.map(item => item.close),
        type: 'scatter',
        mode: 'lines',
        name: 'Closing Price',
        line: {
          color: '#38bdf8',
          width: 3
        }
      },
      {
        x: history.map(item => item.date),
        y: calculateMA(5),
        type: 'scatter',
        mode: 'lines',
        name: '5-Day Moving Average',
        line: {
          color: '#22c55e',
          width: 2
        }
      },
      {
        x: history.map(item => item.date),
        y: calculateMA(20),
        type: 'scatter',
        mode: 'lines',
        name: '20-Day Moving Average',
        line: {
          color: '#f59e0b',
          width: 2
        }
      },
    ],
    {
      title: '90-Day Stock Price History',
      paper_bgcolor: '#111c2e',
      plot_bgcolor: '#111c2e',
      font: { color: '#ffffff' },
      xaxis: { title: 'Date', gridcolor: '#263449' },
      yaxis: { title: 'Price (₹)', gridcolor: '#263449' },
      autosize: true,
      margin: { t: 60, l: 65, r: 25, b: 60 }
    },
    { responsive: true }
  )

  return () => Plotly.purge(chartRef.current)
}, [history])

async function handleManualUpdate() {
  try {
    setManualUpdating(true)
    setUpdateMessage('')

    const response = await fetch(
      'http://127.0.0.1:8000/update-stocks',
      { method: 'POST' }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.detail || 'Stock update failed')
    }

    setUpdateMessage(data.message)

    // Refresh scheduler information
    const statusResponse = await fetch(
      'http://127.0.0.1:8000/scheduler-status'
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
        `http://127.0.0.1:8000/stock/${symbol.trim().toUpperCase()}`
      )

      if (!response.ok) {
        throw new Error('Stock not found or server error.')
      }

      const data = await response.json()
      setStock(data)
      const historyResponse = await fetch(
  `http://127.0.0.1:8000/history/${symbol.trim().toUpperCase()}`
)

if (!historyResponse.ok) {
  throw new Error('Unable to fetch historical stock data.')
}

const historyData = await historyResponse.json()
setHistory(historyData.history)
const predictionResponse = await fetch(
  `http://127.0.0.1:8000/predict/${symbol.trim().toUpperCase()}`
)

if (!predictionResponse.ok) {
  throw new Error('Unable to fetch stock prediction.')
}

const predictionData = await predictionResponse.json()
setPrediction(predictionData.prediction)
const modelComparisonResponse = await fetch(
  `http://127.0.0.1:8000/compare-models/${symbol.trim().toUpperCase()}`
)

if (!modelComparisonResponse.ok) {
  throw new Error('Unable to compare prediction models.')
}

const modelComparisonData = await modelComparisonResponse.json()
setModelComparison(modelComparisonData.model_comparison)
const newsResponse = await fetch(
  `http://127.0.0.1:8000/news/${symbol.trim().toUpperCase()}`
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
      `http://127.0.0.1:8000/compare?symbols=${encodeURIComponent(compareSymbols)}`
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


  return (
    <div className="app">
      <header className="header">
        <h1>Growth<span>Lens</span></h1>
        <p>AI-Powered Stock Market Assistant</p>
      </header>


<section className="scheduler-card">
  <h2>Automation Monitor</h2>

  {schedulerStatus ? (
    <>
      <p>
        Status: {schedulerStatus.status.toUpperCase()}
      </p>

      <p>
        Update Interval: {schedulerStatus.interval}
      </p>

      <p>
        Next Update: {schedulerStatus.next_update
          ? new Date(schedulerStatus.next_update).toLocaleString()
          : 'Not available'}
      </p>
    </>
  ) : (
    <p>Loading scheduler information...</p>
  )}

  <button
    onClick={handleManualUpdate}
    disabled={manualUpdating}
  >
    {manualUpdating ? 'Updating Stocks...' : 'Update Stocks'}
  </button>

  {updateMessage && (
    <p>{updateMessage}</p>
  )}
</section>



      <main className="dashboard">
        <section className="welcome">
          <h2>Welcome to GrowthLens</h2>
          <p>Understand the market. Analyse stocks. Make informed decisions.</p>
        </section>

        <section className="search-box">
          <input
            type="text"
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            placeholder="Enter stock symbol (e.g. RELIANCE)"
          />
          <button onClick={analyseStock} disabled={loading}>
            {loading ? 'Analysing...' : 'Analyse Stock'}
          </button>
        </section>

<section className="comparison-section">
  <h2>Stock Comparison</h2>

  <div className="search-box">
    <input
      type="text"
      value={compareSymbols}
      onChange={(e) => setCompareSymbols(e.target.value)}
      placeholder="RELIANCE,TCS,INFY"
    />

    <button onClick={compareStocks}>
      Compare Stocks
    </button>
  </div>

  {comparison && (
    <div>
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

      <div className="card">
        <h3>Best Performer</h3>
        <p>{comparison.best_performer}</p>
        <p>{comparison.best_performance}%</p>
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
                <p>₹{stock.stock_data.price}</p>
              </div>

              <div className="card">
                <h3>Daily Change</h3>
                <p>{stock.stock_data.change}%</p>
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
              <div
                ref={chartRef}
                style={{ width: '100%', height: '400px' }}
              ></div>
            </div>

{prediction && (
  <div className="prediction-section">
    <h2>AI Stock Predictions</h2>

    <div className="cards">
      <div className="card">
        <h3>Predicted Price</h3>
        <p>₹{prediction.predicted_price}</p>
      </div>

      <div className="card">
        <h3>Predicted Direction</h3>
        <p>{prediction.predicted_direction}</p>
      </div>

      <div className="card">
        <h3>Historical Accuracy</h3>
        <p>{prediction.historical_direction_accuracy}%</p>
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

    <div className="cards">
      {Object.entries(modelComparison).map(([model, metrics]) => (
        <div className="card" key={model}>
          <h3>{model}</h3>
          <p>MAE: {metrics.MAE}</p>
          <p>Direction Accuracy: {metrics["Direction Accuracy"]}%</p>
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
      

     
<div className="card news-section">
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

        <section className="cards">
          <div className="card">
            <h3>Stock Analysis</h3>
            <p>Track prices and technical indicators.</p>
          </div>
          

          <div className="card">
            <h3>AI Predictions</h3>
            <p>Explore machine learning-based forecasts.</p>
          </div>
          

          <div className="card">
            <h3>Market News</h3>
            <p>Understand financial news and sentiment.</p>
          </div>
        </section>
      </main>
    </div>
  )
}

export default App
