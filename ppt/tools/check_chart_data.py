"""Compatibility entry point for the research protocol and chart probes."""
from pathlib import Path
import sys
import xml.etree.ElementTree as ET
from zipfile import BadZipFile

if __name__ == "__main__":
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from tools.inspection.check_chart_data import C, X, Workbook, addresses, main, points, same_value, verify

__all__ = ["C", "X", "Workbook", "addresses", "main", "points", "same_value", "verify"]

if __name__ == "__main__":
    try:
        sys.exit(main())
    except (BadZipFile, KeyError, OSError, ValueError, ET.ParseError, RuntimeError) as exc:
        print(f"수동 대조 필요 • {exc}", file=sys.stderr)
        sys.exit(2)
