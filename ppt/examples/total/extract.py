"""Extract the public ERCO generation values for the April 2024 eclipse."""
import csv
from datetime import datetime, timedelta
from pathlib import Path
from sys import argv


def extract(source):
    fields = ['Net Generation (MW) from ' + fuel for fuel in ('Solar', 'Natural Gas')]
    start = datetime(2024, 4, 8)
    result = ['end_hour_cdt,solar_mw,gas_mw']
    with source.open(encoding='utf-8-sig', newline='') as src:
        for row in csv.DictReader(src):
            if row['Balancing Authority'] != 'ERCO' or row['Data Date'] != '04/08/2024':
                continue
            hour = int(row['Hour Number'])
            assert hour == len(result)
            for zone, offset in [('Local', 0), ('UTC', 5)]:
                date = row[zone + ' Time at End of Hour']
                assert datetime.strptime(date, '%m/%d/%Y %I:%M:%S %p') == start + timedelta(hours=hour + offset)
            assert all(row[f] == row[f + ' (Adjusted)'] for f in fields)
            result.append(','.join([str(hour), *(str(int(row[key])) for key in fields)]))
    assert len(result) == 25
    return '\n'.join(result) + '\n'


if __name__ == '__main__':
    print(extract(Path(argv[1])), end='')
