
from transformers import pipeline

# Load the FinBERT financial sentiment model
sentiment_analyzer = pipeline(
    "text-classification",
    model="ProsusAI/finbert"
)


def analyze_sentiment(text):

    if not isinstance(text, str) or not text.strip():
        return {
            "sentiment": "Unavailable",
            "confidence": 0,
            "error": "Invalid or empty news text."
        }

    try:
        result = sentiment_analyzer(text[:512])[0]

        return {
            "sentiment": result["label"].capitalize(),
            "confidence": round(result["score"] * 100, 2)
        }

    except Exception as e:
        return {
            "sentiment": "Unavailable",
            "confidence": 0,
            "error": str(e)
        }
