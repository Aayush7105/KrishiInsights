"""Conversion helpers for turning pandas/NumPy analytics output into JSON-safe values."""

import math
from typing import Any, Dict, List

import numpy as np
import pandas as pd


def to_native(value: Any) -> Any:
    """
    Converts NumPy scalars and pandas missing values into plain Python values.

    Analytics functions return DataFrames containing ``numpy.int64``,
    ``numpy.float64``, ``NaN``, and ``NaT``. None of those are JSON-serialisable,
    so every response passes through this function before validation.
    """
    if value is None:
        return None
    if isinstance(value, np.integer):
        return int(value)
    if isinstance(value, np.floating):
        return None if not np.isfinite(value) else float(value)
    if isinstance(value, np.bool_):
        return bool(value)
    if isinstance(value, float):
        return None if not math.isfinite(value) else value
    if isinstance(value, (pd.Timestamp,)):
        return value.isoformat()
    try:
        if pd.isna(value):
            return None
    except (TypeError, ValueError):
        pass
    return value


def dataframe_to_records(df: pd.DataFrame) -> List[Dict[str, Any]]:
    """Converts a DataFrame into a list of JSON-safe dictionaries."""
    if df is None or df.empty:
        return []
    return [
        {str(key): to_native(value) for key, value in row.items()}
        for row in df.to_dict(orient="records")
    ]


def safe_float(value: Any, digits: int = 4) -> Any:
    """Returns a rounded float or None, without propagating NaN into responses."""
    native = to_native(value)
    if native is None:
        return None
    return round(float(native), digits)
