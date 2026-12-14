from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware


from backend.stock_data import (
    get_stock_history,
    calculate_stock_indicators,
    compare_stocks,
    generate_stock_insight,
    get_market_indices
)

from backend.news_data import get_stock_news

from backend.database import save_stock_analysis
from backend.automation import (
    start_scheduler,
    stop_scheduler,
    get_scheduler_status,
    update_all_stocks
)

app = FastAPI(
    title="GrowthLens API",
    description="AI-powered Stock Market Assistant",
    version="1.0.0"
)
@app.on_event("startup")
def start_automation():
    start_scheduler()


@app.on_event("shutdown")
def stop_automation():
    stop_scheduler()
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
    "http://localhost:5173",
    "https://growth-lens-roan.vercel.app"
],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def home():
    return {
        "message": "Welcome to GrowthLens API!",
        "status": "Backend is working"
    }
@app.get("/market-overview")
def market_overview():
    try:
        return get_market_indices()

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Unable to fetch market data: {str(e)}"
        )


@app.get("/stock/{symbol}")
def get_stock(symbol: str):

    try:
        from backend.prediction import predict_stock
        history = get_stock_history(symbol)

        indicators = calculate_stock_indicators(history)

        insights = generate_stock_insight(indicators)
        prediction = predict_stock(history)

        saved = save_stock_analysis(
            symbol.upper(),
            indicators,
            prediction
        )

        if not saved:
            print(f"Warning: Database save failed for {symbol.upper()}.")

        return {
            "symbol": symbol.upper(),
            "stock_data": indicators,
            "insights": insights,
            "status": "success"
        }

    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )


@app.get("/compare")
def stock_comparison(symbols: str = "RELIANCE,TCS,INFY"):

    try:
        selected_symbols = [
            s.strip().upper()
            for s in symbols.split(",")
            if s.strip()
        ][:3]

        if len(selected_symbols) < 2:
            raise ValueError("Please provide at least two stocks.")

        comparison = compare_stocks(selected_symbols)

        if len(comparison) < 2:
            raise ValueError("Unable to compare enough stocks.")

        best_stock = max(comparison, key=comparison.get)

        return {
            "comparison": comparison,
            "best_performer": best_stock,
            "best_performance": comparison[best_stock],
            "status": "success"
        }

    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )

@app.get("/news/{symbol}")
def stock_news(symbol: str):

    try:
        news = get_stock_news(symbol)

        return {
            "symbol": symbol.upper(),
            "total_articles": len(news),
            "news": news,
            "status": "success" if news else "no_news"
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )

@app.get("/predict/{symbol}")
def stock_prediction(symbol: str):

    try:
        from backend.prediction import predict_stock
        history = get_stock_history(symbol)

        prediction = predict_stock(history)

        return {
            "symbol": symbol.upper(),
            "prediction": prediction,
            "status": "success"
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )

@app.get("/history/{symbol}")
def stock_history(symbol: str):
    try:
        history = get_stock_history(symbol).tail(90)

        records = [
            {
                "date": date.strftime("%Y-%m-%d"),
                "close": round(float(price), 2)
            }
            for date, price in history["Close"].items()
        ]

        return {
            "symbol": symbol.upper(),
            "history": records,
            "status": "success"
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
@app.get("/scheduler-status")
def scheduler_status():
    return get_scheduler_status()


@app.post("/update-stocks")
def manual_stock_update():
    try:
        results = update_all_stocks()

        return {
            "status": "success" if results["failed_count"] == 0 else "partial_success",
            "message": "Manual stock update finished!",
            "successful": results["successful"],
            "failed": results["failed"],
            "successful_count": results["successful_count"],
            "failed_count": results["failed_count"]
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )

@app.get("/compare-models/{symbol}")
def compare_models(symbol: str):

    try:
            from backend.prediction import compare_advanced_models
            history = get_stock_history(symbol)

            results = compare_advanced_models(history)

            return {
                "symbol": symbol.upper(),
                "model_comparison": results,
                "status": "success"
            }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )
