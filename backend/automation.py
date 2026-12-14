
from apscheduler.schedulers.background import BackgroundScheduler

from backend.stock_data import (
    get_stock_history,
    calculate_stock_indicators
)

from backend.database import save_stock_analysis


STOCK_SYMBOLS = [
    "RELIANCE",
    "TCS",
    "INFY",
    "HDFCBANK",
    "ICICIBANK",
    "SBIN",
    "ITC",
    "TMPV",
    "WIPRO",
    "LT"
]


def update_all_stocks():

    from backend.prediction import predict_stock

    print("\nGrowthLens automatic update started!")

    successful = []
    failed = []

    for symbol in STOCK_SYMBOLS:
        try:
            print(f"Updating {symbol}...")

            history = get_stock_history(symbol)
            indicators = calculate_stock_indicators(history)
            prediction = predict_stock(history)

            saved = save_stock_analysis(
                symbol,
                indicators,
                prediction
            )

            if saved:
                print(f"{symbol} update completed!")
                successful.append(symbol)
            else:
                print(f"{symbol} update failed: Database save unsuccessful.")
                failed.append(symbol)

        except Exception as e:
            failed.append(symbol)
            print(f"Error updating {symbol}: {e}")
    print("\n========== UPDATE SUMMARY ==========")
    print(f"Successful updates: {len(successful)}")
    print(f"Failed updates: {len(failed)}")

    if failed:
        print("Failed stocks:", ", ".join(failed))
    else:
        print("All stocks updated successfully!")

    print("====================================")
    print("GrowthLens automatic update finished!")
    return {
        "successful": successful,
        "failed": failed,
        "successful_count": len(successful),
        "failed_count": len(failed)
    }


scheduler = BackgroundScheduler(timezone="Asia/Kolkata")


def start_scheduler():
    if not scheduler.running:
        scheduler.add_job(
            update_all_stocks,
            trigger="interval",
            hours=1,
            id="stock_update_job",
            replace_existing=True,
            max_instances=1,
            coalesce=True
        )

        scheduler.start()
        print("GrowthLens automatic scheduler started!")


def stop_scheduler():
    if scheduler.running:
        scheduler.shutdown(wait=False)
        print("GrowthLens scheduler stopped!")

def get_scheduler_status():
    job = scheduler.get_job("stock_update_job")

    if not scheduler.running:
        return {
            "status": "stopped",
            "next_update": None,
            "interval": "1 hour"
        }

    if job is None:
        return {
            "status": "running",
            "next_update": None,
            "interval": "1 hour"
        }

    return {
        "status": "running",
        "next_update": (
            job.next_run_time.isoformat()
            if job.next_run_time else None
        ),
        "interval": "1 hour"
    }
