import os
import psycopg2

def get_db_connection():
    try:
        connection = psycopg2.connect(
            host="localhost",
            database="growthlens",
            user="postgres",
            password=os.getenv("GROWTHLENS_DB_PASSWORD"),
            port="5432"
        )

        return connection

    except Exception as e:
        print("Database connection error:", e)
        return None


def create_stock_table():
    connection = get_db_connection()

    if connection is None:
        print("Table creation failed: No database connection.")
        return

    cursor = None

    try:
        cursor = connection.cursor()

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS stock_analyses (
                id SERIAL PRIMARY KEY,
                symbol VARCHAR(20) NOT NULL,
                price NUMERIC(12, 2),
                change_percent NUMERIC(8, 2),
                rsi NUMERIC(8, 2),
                predicted_price NUMERIC(12, 2),
                predicted_direction VARCHAR(10),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        connection.commit()
        print("Stock analysis table created successfully!")

    except Exception as e:
        connection.rollback()
        print("Table creation error:", e)

    finally:
        if cursor:
            cursor.close()

        connection.close()

    


if __name__ == "__main__":
    create_stock_table()

    connection = get_db_connection()

    if connection:
        print("GrowthLens Database Connected Successfully!")
        connection.close()
    else:
        print("Database Connection Failed!")



def save_stock_analysis(symbol, indicators, prediction):
    connection = get_db_connection()

    if connection is None:
        print("Database save failed: No connection.")
        return False

    try:
        cursor = connection.cursor()

        cursor.execute("""
            INSERT INTO stock_analyses
            (symbol, price, change_percent, rsi,
             predicted_price, predicted_direction)
            VALUES (%s, %s, %s, %s, %s, %s)
        """, (
            symbol,
            indicators["price"],
            indicators["change"],
            indicators["rsi"],
            prediction["predicted_price"],
            prediction["predicted_direction"]
        ))

        connection.commit()
        print(f"{symbol} analysis saved successfully!")
        return True

    except Exception as e:
        connection.rollback()
        print(f"Stock save error for {symbol}: {e}")
        return False

    finally:
        if connection:
            connection.close()

