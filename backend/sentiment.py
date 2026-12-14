
sentiment_analyzer = None


def get_sentiment_analyzer():
    global sentiment_analyzer

    if sentiment_analyzer is None:
        from transformers import pipeline

        sentiment_analyzer = pipeline(
            "text-classification",
            model="ProsusAI/finbert",
            device=-1
        )

    return sentiment_analyzer


def analyze_sentiment(text):

    if not isinstance(text, str) or not text.strip():
        return {
            "sentiment": "Unavailable",
            "confidence": 0,
            "error": "Invalid or empty news text."
        }

    try:
        analyzer = get_sentiment_analyzer()
        result = analyzer(text[:512])[0]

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
