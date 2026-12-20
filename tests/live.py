from nexus.api import draft
from nexus.graph import demo, investigate

if __name__ == "__main__":
    result = investigate(demo(), "shared")
    text = draft(result, "Które firmy korzystają z jednego rachunku?")
    print(text)
    if "[E" not in text or "ACC-77" not in text:
        raise SystemExit("Check model and evidence.")
