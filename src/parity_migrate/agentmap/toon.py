"""The subset of TOON (Token-Oriented Object Notation, toon-format spec) the agent map reads and writes.

TOON states an array's field names once in a header and then writes one comma-separated row per item, so a
table of N rows costs about a third of the tokens of the same JSON. The map uses three forms:

    key: value                      scalar
    key:                            object, its fields indented two spaces
      field: value
    key[2]{a,b}:                    table: header with length and fields, then one row per item
      1,x
      2,"y, quoted"
    key[3]: a,b,c                   inline list of scalars

Strings are written bare unless the spec requires quotes: empty, leading or trailing space, true/false/null,
numeric-looking, or containing a delimiter, colon, quote, backslash, bracket, brace or control character.
Inside quotes only \\\\ \\" \\n \\r \\t are escapes. Only these forms are decoded; anything else raises ToonError.
"""
from __future__ import annotations

import re
from typing import Any

_NUM = re.compile(r"^-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?$")
_LEADING_ZERO = re.compile(r"^-?0\d")
_NEEDS_QUOTE = re.compile(r'[,:"\\\[\]{}\n\r\t]')
_ESC = {"\\": "\\\\", '"': '\\"', "\n": "\\n", "\r": "\\r", "\t": "\\t"}
_UNESC = {"\\": "\\", '"': '"', "n": "\n", "r": "\r", "t": "\t"}
_TABLE = re.compile(r"^([A-Za-z_][\w.]*)\[(\d+)\]\{([^}]*)\}:$")
_INLINE = re.compile(r"^([A-Za-z_][\w.]*)\[(\d+)\]:(?: (.*))?$")
_KV = re.compile(r"^([A-Za-z_][\w.]*):(?: (.*))?$")


class ToonError(ValueError):
    pass


def scalar(v: Any) -> str:
    if v is None:
        return "null"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, (int, float)):
        return repr(v) if isinstance(v, float) else str(v)
    s = str(v)
    if (not s or s != s.strip() or s in ("true", "false", "null") or _NUM.match(s) or _LEADING_ZERO.match(s)
            or s.startswith("-") or _NEEDS_QUOTE.search(s)):
        return '"' + "".join(_ESC.get(c, c) for c in s) + '"'
    return s


def encode(doc: dict[str, Any], fields: dict[str, list[str]] | None = None) -> str:
    """Top-level keys in insertion order. Values: scalars, flat dicts, lists of scalars, lists of flat dicts.

    `fields` fixes a table's columns (and keeps the header of an empty table, so it stays a table on decode).
    """
    out: list[str] = []
    fields = fields or {}
    for key, val in doc.items():
        if isinstance(val, dict):
            out.append(f"{key}:")
            out += [f"  {k}: {scalar(v)}" for k, v in val.items()]
        elif isinstance(val, list) and (key in fields or (val and isinstance(val[0], dict))):
            cols = fields.get(key) or list(val[0])
            out.append(f"{key}[{len(val)}]{{{','.join(cols)}}}:")
            out += ["  " + ",".join(scalar(row.get(f)) for f in cols) for row in val]
        elif isinstance(val, list):
            out.append(f"{key}[{len(val)}]:" + (" " + ",".join(scalar(v) for v in val) if val else ""))
        else:
            out.append(f"{key}: {scalar(val)}")
    return "\n".join(out) + "\n"


def _parse_scalar(tok: str) -> Any:
    if tok.startswith('"'):
        if len(tok) < 2 or not tok.endswith('"'):
            raise ToonError(f"unterminated string: {tok!r}")
        body, out, i = tok[1:-1], [], 0
        while i < len(body):
            c = body[i]
            if c == "\\":
                if i + 1 >= len(body) or body[i + 1] not in _UNESC:
                    raise ToonError(f"bad escape in {tok!r}")
                out.append(_UNESC[body[i + 1]])
                i += 2
            else:
                out.append(c)
                i += 1
        return "".join(out)
    if tok in ("true", "false"):
        return tok == "true"
    if tok == "null":
        return None
    if _NUM.match(tok) and not _LEADING_ZERO.match(tok):
        return float(tok) if any(c in tok for c in ".eE") else int(tok)
    return tok


def split_row(line: str) -> list[str]:
    cells, cur, quoted, i = [], [], False, 0
    while i < len(line):
        c = line[i]
        if quoted and c == "\\" and i + 1 < len(line):
            cur += [c, line[i + 1]]
            i += 2
            continue
        if c == '"':
            quoted = not quoted
        if c == "," and not quoted:
            cells.append("".join(cur))
            cur = []
        else:
            cur.append(c)
        i += 1
    if quoted:
        raise ToonError(f"unterminated string in row: {line!r}")
    cells.append("".join(cur))
    return cells


def decode(text: str) -> dict[str, Any]:
    doc: dict[str, Any] = {}
    lines = [ln for ln in text.splitlines() if ln.strip()]
    i = 0
    while i < len(lines):
        line = lines[i]
        if line.startswith(" "):
            raise ToonError(f"unexpected indentation: {line!r}")
        body: list[str] = []
        j = i + 1
        while j < len(lines) and lines[j].startswith("  "):
            body.append(lines[j][2:])
            j += 1
        if m := _TABLE.match(line):
            key, n, fields = m.group(1), int(m.group(2)), m.group(3).split(",") if m.group(3) else []
            rows = []
            for row in body:
                cells = split_row(row)
                if len(cells) != len(fields):
                    raise ToonError(f"{key}: row has {len(cells)} cells, header has {len(fields)}: {row!r}")
                rows.append({f: _parse_scalar(c) for f, c in zip(fields, cells)})
            if len(rows) != n:
                raise ToonError(f"{key}: header says {n} rows, found {len(rows)}")
            doc[key] = rows
        elif m := _INLINE.match(line):
            if body:
                raise ToonError(f"{m.group(1)}: inline list cannot have indented rows")
            vals = [_parse_scalar(c) for c in split_row(m.group(3))] if m.group(3) else []
            if len(vals) != int(m.group(2)):
                raise ToonError(f"{m.group(1)}: header says {m.group(2)} values, found {len(vals)}")
            doc[m.group(1)] = vals
        elif m := _KV.match(line):
            if m.group(2) is not None:
                if body:
                    raise ToonError(f"{m.group(1)}: scalar cannot have indented fields")
                doc[m.group(1)] = _parse_scalar(m.group(2))
            else:
                obj = {}
                for f in body:
                    fm = _KV.match(f)
                    if not fm or fm.group(2) is None:
                        raise ToonError(f"{m.group(1)}: unsupported nested field {f!r}")
                    obj[fm.group(1)] = _parse_scalar(fm.group(2))
                doc[m.group(1)] = obj
        else:
            raise ToonError(f"unsupported line: {line!r}")
        i = j
    return doc
