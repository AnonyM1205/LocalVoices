"""Shared Unicode script character ranges for text tokenization and pronunciation."""

from __future__ import annotations

# Scripts written without spaces between words: CJK ideographs, kana, Thai,
# Lao, Myanmar and Khmer.
_NO_SPACE_SCRIPT = (
    "\u3005-\u3007\u303b"  # ideographic iteration and closing marks, number zero
    "\u3041-\u3096\u3099-\u309f"  # hiragana, its sound and iteration marks
    "\u30a1-\u30fa\u30fc-\u30ff"  # katakana, prolonged sound, iteration marks
    "\u3400-\u4dbf"  # CJK ideographs, extension A
    "\u4e00-\u9fff"  # CJK unified ideographs
    "\uf900-\ufaff"  # CJK compatibility ideographs
    "\uff66-\uff9f"  # halfwidth katakana
    "\U00020000-\U000323af"  # CJK ideographs, extensions B to I, compatibility supplement
    "\u0e01-\u0e3a\u0e40-\u0e4e"  # Thai letters, vowels, tone marks
    "\u0e81-\u0ece\u0edc-\u0edf"  # Lao letters, vowels, tone marks
    "\u1000-\u103f\u1050-\u108f\u109a-\u109d"  # Myanmar letters and marks
    "\u1780-\u17d3\u17d7\u17dc\u17dd"  # Khmer letters and marks
)
