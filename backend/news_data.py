
import urllib.request
import urllib.parse
import xml.etree.ElementTree as ET
from backend.sentiment import analyze_sentiment


def get_stock_news(symbol):

    company_names = {
        "RELIANCE": "Reliance Industries",
        "TCS": "Tata Consultancy Services",
        "INFY": "Infosys"
    }

    symbol = symbol.upper().replace(".NS", "")
    company = company_names.get(symbol, symbol)

    query = urllib.parse.quote_plus(
        f"{company} stock market India"
    )

    rss_url = (
        "https://news.google.com/rss/search?q="
        + query
        + "&hl=en-IN&gl=IN&ceid=IN:en"
    )

    news_list = []

    try:
        request = urllib.request.Request(
            rss_url,
            headers={"User-Agent": "Mozilla/5.0"}
        )

        with urllib.request.urlopen(
            request, timeout=15
        ) as response:
            xml_data = response.read()

        root = ET.fromstring(xml_data)
        if root.find(".//channel") is None:
            raise ValueError("Invalid RSS feed structure.")
        for article in root.findall(".//item")[:5]:

            title = (article.findtext("title") or "").strip()
            link = (article.findtext("link") or "").strip()
            published = (article.findtext("pubDate") or "").strip()

            if not title or not link:
                continue
            sentiment = analyze_sentiment(title)

            news_list.append({
                "title": title,
                "link": link,
                "published": published,
                "sentiment": sentiment["sentiment"],
                "confidence": sentiment["confidence"]
            })

    except Exception as e:
        print("RSS News Error:", e)

    return news_list
