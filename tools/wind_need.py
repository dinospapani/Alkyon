#!/usr/bin/env python3
"""m-wind-fresh: χρειάζεται νέο αρχείο ανέμου; (.github/workflows/wind-sync.yml)
  wind_need.py age health.json   → ηλικία του αρχείου σε λεπτά, ή «?» χωρίς έγκυρη απάντηση
  wind_need.py run <event> <age> → 0 μόνο για το χρονόμετρο του GitHub με αρχείο κάτω από 120 λεπτά· αλλιώς 1 (άγνωστο = τρέχει)"""
import json, sys

LIMIT = 120

def age(path):
    try:
        with open(path, encoding='utf-8') as f:
            v = json.load(f)['windMin']
        return str(int(v)) if isinstance(v, (int, float)) and not isinstance(v, bool) and v >= 0 else '?'
    except Exception:
        return '?'

def run(event, a):
    return '0' if event == 'schedule' and a.isdigit() and int(a) < LIMIT else '1'

if __name__ == '__main__':
    print(age(sys.argv[2]) if sys.argv[1] == 'age' else run(sys.argv[2], sys.argv[3]))
