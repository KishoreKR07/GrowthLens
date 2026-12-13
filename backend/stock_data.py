
import yfinance as yf
import pandas as pd


def get_stock_history(symbol):
    """
    Fetch 2 years of daily historical stock data.
    """

    symbol = symbol.upper().strip()

    if not symbol.endswith(".NS"):
        symbol += ".NS"

    ticker = yf.Ticker(symbol)

    history = ticker.history(
        period="2y",
        interval="1d"
    )

    if history.empty:
        raise ValueError("No stock data found for this symbol.")

    history = history.dropna(subset=["Close", "High", "Low"])

    if len(history) < 2:
        raise ValueError("Not enough historical data to analyse this stock.")

    return history

def calculate_stock_indicators(history):

    latest = history.iloc[-1]
    previous = history.iloc[-2]

    price = float(latest["Close"])

    previous_price = float(previous["Close"])

    if previous_price <= 0:
        raise ValueError("Previous closing price is invalid.")

    change = (
        (price - previous_price) / previous_price
    ) * 100

    # Calculate RSI using Wilder's smoothing
    delta = history["Close"].diff()

    gain = delta.clip(lower=0)
    loss = -delta.clip(upper=0)

    avg_gain = gain.ewm(
        alpha=1/14,
        min_periods=14,
        adjust=False
    ).mean()

    avg_loss = loss.ewm(
        alpha=1/14,
        min_periods=14,
        adjust=False
    ).mean()

    rs = avg_gain / avg_loss.replace(0, float("nan"))

    rsi = 100 - (100 / (1 + rs))

    rsi = rsi.mask(
        (avg_loss == 0) & (avg_gain > 0), 100
    )

    rsi = rsi.mask(
        (avg_loss == 0) & (avg_gain == 0), 50
    )

    latest_rsi = rsi.iloc[-1]

    # Calculate moving averages
    ma_5 = history["Close"].rolling(window=5).mean().iloc[-1]
    ma_20 = history["Close"].rolling(window=20).mean().iloc[-1]

    moving_average_5 = (
        None if pd.isna(ma_5) else round(float(ma_5), 2)
    )

    moving_average_20 = (
        None if pd.isna(ma_20) else round(float(ma_20), 2)
    )

    return {
        "price": round(price, 2),
        "change": round(change, 2),
        "high": round(float(latest["High"]), 2),
        "low": round(float(latest["Low"]), 2),
        "rsi": (
            None if pd.isna(latest_rsi)
            else round(float(latest_rsi), 2)
        ),
        "moving_average_5": moving_average_5,
        "moving_average_20": moving_average_20,
    }

def compare_stocks(symbols):

    comparison = {}

    for symbol in symbols:

        symbol = symbol.upper().strip()

        if not symbol.endswith(".NS"):
            symbol += ".NS"

        try:
            history = yf.Ticker(symbol).history(
                period="1mo",
                interval="1d"
            )

            if history.empty or len(history) < 2:
                continue

            first_price = float(history["Close"].iloc[0])
            latest_price = float(history["Close"].iloc[-1])

            if first_price <= 0:
                continue

            performance = (
                (latest_price - first_price) / first_price
            ) * 100

            comparison[symbol.replace(".NS", "")] = round(
                performance, 2
            )

        except Exception as e:
            print(f"Comparison error for {symbol}: {e}")

    return comparison

def generate_stock_insight(indicators):

    price_change = indicators["change"]
    rsi = indicators["rsi"]
    ma_5 = indicators["moving_average_5"]
    ma_20 = indicators["moving_average_20"]

    # Analyse price movement
    if price_change > 0:
        movement = "The stock is showing positive daily movement."
    elif price_change < 0:
        movement = "The stock is showing negative daily movement."
    else:
        movement = "The stock has almost no daily price movement."

    # Analyse RSI
    if rsi is None:
        rsi_message = "RSI information is unavailable."
    elif rsi > 70:
        rsi_message = "RSI indicates an overbought condition."
    elif rsi < 30:
        rsi_message = "RSI indicates an oversold condition."
    else:
        rsi_message = "RSI is currently in the neutral zone."

    # Analyse moving averages
    if ma_5 is None or ma_20 is None:
        trend_message = "Moving average trend is unavailable."
    elif ma_5 > ma_20:
        trend_message = "Short-term momentum is stronger than the 20-day trend."
    elif ma_5 < ma_20:
        trend_message = "Short-term momentum is weaker than the 20-day trend."
    else:
        trend_message = "Short-term and 20-day averages are equal."

    return {
        "price_analysis": movement,
        "rsi_analysis": rsi_message,
        "trend_analysis": trend_message,
        "overall_insight": (
            movement + " " + rsi_message + " " + trend_message
        ),
        "disclaimer": "This is technical analysis, not financial advice."
    }
def get_market_indices():

    indices = {
    "NIFTY 50": "^NSEI",
    "SENSEX": "^BSESN",
    "GOLD": "GC=F",
    "SILVER": "SI=F",
    "CRUDE OIL": "CL=F",
    "USD/INR": "INR=X"
}

    market_data = {}

    for name, symbol in indices.items():

        try:
            history = yf.Ticker(symbol).history(
                period="5d",
                interval="1d"
            )

            history = history["Close"].dropna()

            if len(history) < 2:
                raise ValueError("Insufficient market data.")

            latest = float(history.iloc[-1])
            previous = float(history.iloc[-2])

            change = latest - previous
            change_percent = (change / previous) * 100

            market_data[name] = {
                "value": round(latest, 2),
                "change": round(change, 2),
                "change_percent": round(change_percent, 2)
            }

        except Exception as e:
            print(f"{name} data error: {e}")

            market_data[name] = {
                "value": None,
                "change": None,
                "change_percent": None
            }

    return market_data