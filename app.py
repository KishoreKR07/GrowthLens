import pandas as pd
from flask import Flask, render_template, request
import yfinance as yf
import feedparser

app = Flask(__name__)


def get_stock_news(symbol):

    company_names = {
        "RELIANCE.NS": "Reliance Industries",
        "TCS.NS": "Tata Consultancy Services",
        "INFY.NS": "Infosys"
    }

    company = company_names.get(symbol, symbol.replace(".NS", ""))

    news_list = []

    try:
        import urllib.parse

        query = urllib.parse.quote_plus(
            f"{company} stock market India"
        )

        rss_url = (
            f"https://news.google.com/rss/search?q={query}"
            "&hl=en-IN&gl=IN&ceid=IN:en"
        )

        feed = feedparser.parse(rss_url)

        for article in feed.entries[:5]:

            news_list.append({
                "title": article.get("title", "No title"),
                "link": article.get("link", "#")
            })

    except Exception as e:
        print("RSS news error:", e)

    return news_list



def generate_stock_insight(change, rsi):

    if change > 0:
        movement = "showing a positive price movement"
    elif change < 0:
        movement = "showing a negative price movement"
    else:
        movement = "showing almost no price movement"

    if rsi is None:
        rsi_status = "RSI data is currently unavailable"
    elif rsi < 30:
        rsi_status = "the stock is in the oversold zone"
    elif rsi > 70:
        rsi_status = "the stock is in the overbought zone"
    else:
        rsi_status = "the RSI is in the neutral zone"

    return (
        f"The stock is {movement}. "
        f"Currently, {rsi_status}. "
        "Consider market trends and company fundamentals "
        "before making investment decisions."
    )


def get_stock_comparison():

    symbols = ["RELIANCE.NS", "TCS.NS", "INFY.NS"]

    comparison = {}

    for symbol in symbols:
        try:
            data = yf.Ticker(symbol).history(period="1mo")

            if not data.empty:
                first_price = float(data["Close"].iloc[0])
                latest_price = float(data["Close"].iloc[-1])

                performance = (
                    (latest_price - first_price) / first_price
                ) * 100

                comparison[symbol.replace(".NS", "")] = round(
                    performance, 2
                )

        except Exception as e:
            print(f"Comparison error for {symbol}: {e}")

    return comparison


company_names = {
    "RELIANCE": "Reliance Industries",
    "TCS": "Tata Consultancy Services",
    "INFY": "Infosys"
}

@app.route("/")
def home():

    symbol = request.args.get("symbol", "RELIANCE").upper().strip()

    # Convert Indian stock symbols to NSE symbols
    ticker_symbol = symbol
    if not ticker_symbol.endswith(".NS"):
        ticker_symbol += ".NS"

    error = None

    
    try:
        ticker = yf.Ticker(ticker_symbol)

        history = ticker.history(period="3mo", interval="1d")

        if history.empty or len(history) < 2:
            raise ValueError("No historical data found")

        latest = history.iloc[-1]
        previous = history.iloc[-2]

        price = float(latest["Close"])

        change = (
            (price - float(previous["Close"]))
            / float(previous["Close"])
        ) * 100

        # Calculate 5-day Moving Average
        ma_values = history["Close"].rolling(window=5).mean().tail(7)

        moving_average = [
            None if pd.isna(value) else round(float(value), 2)
            for value in ma_values
        ]
        
        # Calculate Relative Strength Index (RSI)

        delta = history["Close"].diff()

        gain = delta.clip(lower=0)
        loss = -delta.clip(upper=0)

        avg_gain = gain.rolling(window=14).mean()
        avg_loss = loss.rolling(window=14).mean()

        rs = avg_gain / avg_loss.replace(0, float("nan"))

        rsi_series = 100 - (100 / (1 + rs))

        # Handle cases with no losses
        rsi_series = rsi_series.mask(
            (avg_loss == 0) & (avg_gain > 0), 100
        )

        rsi_series = rsi_series.mask(
            (avg_loss == 0) & (avg_gain == 0), 50
        )

        latest_rsi = rsi_series.iloc[-1]

        rsi_value = (
            None if pd.isna(latest_rsi)
            else round(float(latest_rsi), 2)
        )
        print("Current RSI:", rsi_value)

        stock = {
            "name": company_names.get(
                symbol.replace(".NS", ""),
                symbol.replace(".NS", "")
            ),
            "price": price,
            "change": f"{change:+.2f}%",
            "high": float(latest["High"]),
            "low": float(latest["Low"]),
            "history": history["Close"].tail(7).tolist(),
            "moving_average": moving_average,
            "rsi": rsi_value,
        }

        symbol = ticker_symbol.replace(".NS", "")


    except Exception as e:
        error = f"Unable to fetch stock data: {e}"
        stock = None

    
    # Stock Comparison
    comparison = None

    compare_input = request.args.get("compare", "").strip()

    if compare_input:
        try:
            selected_symbols = [
                s.strip().upper().replace(".NS", "")
                for s in compare_input.split(",")
                if s.strip()
            ][:3]

            close_prices = {}

            for selected in selected_symbols:
                ticker_name = selected + ".NS"

                compare_history = yf.Ticker(
                    ticker_name
                ).history(period="3mo", interval="1d")

                if not compare_history.empty:
                    close_prices[selected] = compare_history["Close"]

            if len(close_prices) >= 2:

                comparison_df = pd.concat(
                    close_prices, axis=1, join="inner"
                ).dropna()

                normalized = (
                    comparison_df / comparison_df.iloc[0] * 100
                )

                comparison = {
                    "labels": normalized.index.strftime(
                        "%d-%b"
                    ).tolist(),
                    "datasets": [
                        {
                            "label": name,
                            "data": [
                                round(float(v), 2)
                                for v in normalized[name]
                            ]
                        }
                        for name in normalized.columns
                    ]
                }

        except Exception as e:
            print("Comparison error:", e)
    

   
    comparison = get_stock_comparison()

    news = get_stock_news(ticker_symbol)

    
    insight = None

    if stock:
        daily_change = float(stock["change"].replace("%", ""))

        insight = generate_stock_insight(
            daily_change,
            stock["rsi"]
        )

    

    best_stock = None

    if comparison:
        best_stock = max(
            comparison,
            key=comparison.get
        )
        
    best_performance = (
        comparison[best_stock]
        if best_stock else None
    )


    
    return render_template(
        "index.html",
        symbol=symbol,
        stock=stock,
        error=error,
        comparison=comparison,
        best_stock=best_stock,
        best_performance=best_performance,
        insight=insight,
        news=news
    )


if __name__ == "__main__":
    app.run(debug=True)
