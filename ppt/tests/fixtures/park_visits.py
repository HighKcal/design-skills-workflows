"""NPS IRMA 공개 조회 XML을 표준 입력에서 읽어 검증한 CSV를 표준 출력으로 쓴다."""
import csv
import sys
from xml.etree import ElementTree

# NPS Statistical abstract 2023·2024, 각 표 4의 Recreation Visits 열.
parks = {"GRCA": "Grand Canyon NP", "ZION": "Zion NP", "ACAD": "Acadia NP"}
annual = {
    ("GRCA", 2023): 4_733_705, ("GRCA", 2024): 4_919_163,
    ("ZION", 2023): 4_623_238, ("ZION", 2024): 4_946_592,
    ("ACAD", 2023): 3_879_890, ("ACAD", 2024): 3_961_661,
}
monthly = {}
for entry in ElementTree.parse(sys.stdin.buffer).getroot():
    row = {field.tag.split("}")[-1]: field.text for field in entry}
    park, year, month = row["UnitCode"], int(row["Year"]), int(row["Month"])
    visits = int(row["RecreationVisitors"])
    key = park, year, month
    if key in monthly or (park, year) not in annual or month not in range(1, 13):
        raise ValueError(f"중복 또는 범위 밖 행 {key}")
    if parks[park] != row["UnitName"] or visits < 0:
        raise ValueError(f"공원명 또는 방문 횟수 오류 {key}")
    monthly[key] = visits

rows = []
for (park, year), expected in annual.items():
    months = [monthly[park, year, m] for m in range(1, 13)]
    if sum(months) != expected:
        raise ValueError(f"{park} {year} 연간 합계 오류 {sum(months)} != {expected}")
    print(park, year, sum(months), "OK", file=sys.stderr)
    rows.extend((park, parks[park], year, m, n) for m, n in enumerate(months, start=1))

out = csv.writer(sys.stdout, lineterminator="\n")
out.writerow(["park_code", "park_name", "year", "month", "recreation_visits"])
out.writerows(rows)
