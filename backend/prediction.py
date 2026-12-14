
import numpy as np
import pandas as pd





def prepare_stock_data(history):

    data = history[["Close"]].copy()

    # Previous closing prices
    data["Previous_Close"] = data["Close"].shift(1)
    data["MA_5"] = data["Close"].rolling(5).mean()
    data["MA_20"] = data["Close"].rolling(20).mean()

    # Next trading day's closing price
    data["Target"] = data["Close"].shift(-1)

    # Direction: 1 = UP, 0 = DOWN
    data["Direction"] = (
        data["Target"] > data["Close"]
    ).astype(int)

    data = data.dropna()

    features = [
        "Close",
        "Previous_Close",
        "MA_5",
        "MA_20"
    ]

    X = data[features]
    y_price = data["Target"]
    y_direction = data["Direction"]

    return X, y_price, y_direction

def prepare_advanced_stock_data(history):

    data = history[["Close"]].copy()

    # Price movement features
    data["Previous_Close"] = data["Close"].shift(1)
    data["Return_1D"] = data["Close"].pct_change()

    # Moving averages
    data["MA_5"] = data["Close"].rolling(5).mean()
    data["MA_20"] = data["Close"].rolling(20).mean()

    # Volatility
    data["Volatility_5"] = (
        data["Return_1D"].rolling(5).std()
    )

    # Momentum
    data["Momentum_5"] = (
        data["Close"] - data["Close"].shift(5)
    )

    # Next trading day's closing price
    data["Target"] = data["Close"].shift(-1)

    data["Direction"] = (
        data["Target"] > data["Close"]
    ).astype(int)

    data = data.dropna()

    features = [
        "Close",
        "Previous_Close",
        "Return_1D",
        "MA_5",
        "MA_20",
        "Volatility_5",
        "Momentum_5"
    ]

    X = data[features]
    y_price = data["Target"]
    y_direction = data["Direction"]

    return X, y_price, y_direction



def predict_stock(history):

    from sklearn.ensemble import (
        RandomForestRegressor,
        RandomForestClassifier,
        GradientBoostingRegressor,
        GradientBoostingClassifier
    )
    from sklearn.metrics import mean_absolute_error, accuracy_score

    if history is None or history.empty:
        raise ValueError("No historical stock data available.")

    history = history.dropna(subset=["Close"])

    if len(history) < 25:
        raise ValueError("Not enough historical data for prediction.")

    X, y_price, y_direction = prepare_stock_data(history)

    if len(X) < 50:
        raise ValueError("Not enough historical data for prediction")
            

    # Time-based training and testing
    split = int(len(X) * 0.8)

    X_train = X.iloc[:split]
    X_test = X.iloc[split:]

    price_train = y_price.iloc[:split]
    price_test = y_price.iloc[split:]

    direction_train = y_direction.iloc[:split]
    direction_test = y_direction.iloc[split:]
    if direction_train.nunique() < 2:
        raise ValueError(
            "Training data must contain both UP and DOWN price movements."
        )

    # Price prediction model
    price_model = RandomForestRegressor(
        n_estimators=100,
        random_state=42
    )

    price_model.fit(X_train, price_train)

    # Direction prediction model
    direction_model = RandomForestClassifier(
        n_estimators=100,
        random_state=42
    )

    direction_model.fit(X_train, direction_train)

    # Evaluate on historical test data
    price_predictions = price_model.predict(X_test)
    direction_predictions = direction_model.predict(X_test)

    mae = mean_absolute_error(
        price_test,
        price_predictions
    )

    accuracy = accuracy_score(
        direction_test,
        direction_predictions
    )

    # Predict the next trading day's price
    latest_data = history[["Close"]].copy()

    latest_features = pd.DataFrame({
        "Close": [latest_data["Close"].iloc[-1]],
        "Previous_Close": [latest_data["Close"].iloc[-2]],
        "MA_5": [latest_data["Close"].tail(5).mean()],
        "MA_20": [latest_data["Close"].tail(20).mean()]
    })
    if latest_features.isnull().any().any():
        raise ValueError("Unable to calculate valid prediction features.")

    if not np.isfinite(latest_features.to_numpy()).all():
        raise ValueError("Prediction features contain invalid values.")

    predicted_price = price_model.predict(
        latest_features
    )[0]

    predicted_direction = direction_model.predict(
        latest_features
    )[0]
    shap_explanations = explain_stock_prediction(
        price_model,
        latest_features
    )

    return {
        "predicted_price": round(float(predicted_price), 2),
        "predicted_direction": (
            "UP" if predicted_direction == 1 else "DOWN"
        ),
        "historical_mae": round(float(mae), 2),
        "historical_direction_accuracy": round(
            float(accuracy) * 100, 2
        ),
        "shap_explanations": shap_explanations
    }
def explain_stock_prediction(model, latest_features):
        import shap

        explainer = shap.TreeExplainer(model)

        shap_values = explainer.shap_values(
            latest_features
        )

        feature_names = latest_features.columns.tolist()

        explanations = {}

        for name, value in zip(
            feature_names,
            shap_values[0]
        ):
            explanations[name] = round(float(value), 4)


        return explanations

def compare_advanced_models(history):

    from sklearn.ensemble import (
        RandomForestRegressor,
        RandomForestClassifier,
        GradientBoostingRegressor,
        GradientBoostingClassifier
    )
    from sklearn.metrics import mean_absolute_error, accuracy_score

    if history is None or history.empty:
        raise ValueError("No historical stock data available.")

    history = history.dropna(subset=["Close"])
    X, y_price, y_direction = prepare_advanced_stock_data(history)

    if len(X) < 50:
        raise ValueError("Not enough historical data")

    split = int(len(X) * 0.8)

    X_train = X.iloc[:split]
    X_test = X.iloc[split:]

    price_train = y_price.iloc[:split]
    price_test = y_price.iloc[split:]

    direction_train = y_direction.iloc[:split]
    direction_test = y_direction.iloc[split:]
    if direction_train.nunique() < 2:
        raise ValueError(
          "Training data must contain both UP and DOWN price movements."
        )
    models = {
        "Random Forest": (
            RandomForestRegressor(
                n_estimators=100,
                random_state=42
            ),
            RandomForestClassifier(
                n_estimators=100,
                random_state=42
            )
        ),

        "Gradient Boosting": (
            GradientBoostingRegressor(
                n_estimators=100,
                random_state=42
            ),
            GradientBoostingClassifier(
                n_estimators=100,
                random_state=42
            )
        )
    }

    results = {}

    for name, (price_model, direction_model) in models.items():

        price_model.fit(X_train, price_train)
        direction_model.fit(X_train, direction_train)

        price_predictions = price_model.predict(X_test)
        direction_predictions = direction_model.predict(X_test)

        results[name] = {
            "MAE": round(
                float(mean_absolute_error(
                    price_test,
                    price_predictions
                )), 2
            ),
            "Direction Accuracy": round(
                float(accuracy_score(
                    direction_test,
                    direction_predictions
                )) * 100, 2
            )
        }

    return results
