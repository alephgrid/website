import re

def litres(size):
    if size is None:
        return None
    numbers = re.findall(r"\d+(?:\.\d+)?", size)
    if len(numbers) != 3:
        return None
    unit = re.search(r"(mm|cm|m)\s*$", size)
    cm = {"mm": 0.1, "cm": 1, "m": 100}[unit[1] if unit else "cm"]
    a, b, c = (float(n) * cm for n in numbers)
    return round(a * b * c / 1000, 2)
