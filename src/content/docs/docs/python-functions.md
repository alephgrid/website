---
title: Python functions
description: Write a function in Python and call it from a cell or a table column. Setup, six worked examples, how values pass in and out, packages, the sandbox, limits and errors.
---

You can write a function in Python and use it like any other: `=CLEAN_CODE(A2)`. It runs on your own server, in a
closed process without network and without your files.

## When to use Python

| Use | When |
|---|---|
| A normal formula | A built-in function does the job. It is faster, and it survives an export to XLSX |
| A **Formula** function | You repeat the same formula in many places |
| A **SQL** function | You want your own calculation in table columns and queries, over many rows |
| A **Python** function | The logic needs loops, regular expressions, dates of your own calendar, or a Python package |

[Your own functions](../functions/) explains the first two kinds, and tests and versions for all three.

Python is the wrong tool for fetching data, because it has no network, and for returning a whole table, because each
call returns one value.

## Turn Python on

Python functions do not work in the Windows program, because the sandbox they run in does not exist there. Use Docker or WSL.

Python is off until the person who runs the server gives it a **runtime**: a folder that names a Python interpreter
and the packages it may use. You need Python 3.9 or later (CPython) on that computer.

```sh
alephgrid python-runtime create --python /usr/bin/python3 ./my-runtime
alephgrid --python-runtime ./my-runtime
```

The first command prints the version it found. It downloads nothing. Keep the interpreter where it is: the runtime
points to it.

On Linux, install `bwrap` (the package `bubblewrap`) too. macOS has what is needed. Without a sandbox, the server
refuses to run Python.

## Your first function

1. In a workbook, choose **Formulas → Custom functions**, then **New function**.
2. Set **Language** to **Python**, **Name** to `CLEAN_CODE`, **Arguments** to `code`, and **Returns** to **Text**.
3. In **Calculation**, write:

   ```python
   def clean_code(code):
       if code is None:
           return None
       return str(code).strip().replace("-", "").upper()
   ```

   The Python function has the same name as yours, **in small letters**.

4. Under **Try it**, type ` ab-12 ` and press **Run**. The result is `AB12`. Nothing is saved yet.
5. On the **Tests** tab, press **Add test** and give an input and the result you expect. Tests run before every save. A
   failing test stops the save.
6. Press **Save**. Now type `=CLEAN_CODE(A2)` in a cell.

The cell shows `#CALC!` for a moment, with the note "Calculating CLEAN_CODE…". Then the result appears.

## Use it on a whole table

Add a calculated column of the type **SQL expression** whose formula is **only** the call:

```text
=CLEAN_CODE([sku])
```

The quickest way is **Add as a column…** on the function's own tab: it sets the type and the formula for you. With the
type **Formula** the column is refused: "CLEAN_CODE is a Python function; a column calls it as its whole formula, of the
type SQL expression".

More than the call, such as `=CLEAN_CODE([sku]) || "x"`, is refused. Use a second calculated column for the rest.
While the column is calculated, its cells are empty.

Each different input is calculated once. A column with 20,000 rows and 50 different codes makes 50 calls, not 20,000.
So a function over a column with few different values is fast, and one over a column of unique ids is slow.

A call may have several arguments, and they may be columns or fixed values: `=BAND([amount], 50, 100)`.

## Worked examples

Every example here was run in 0.6.0, and the results are the real ones.

### Read a duration

People type `1h 25m`. You want minutes. Arguments: `text`. Returns: **Number**.

```python
import re

def minutes(text):
    if text is None:
        return None
    m = re.fullmatch(r"\s*(?:(\d+)h)?\s*(?:(\d+)m)?\s*", text)
    if not m or not any(m.groups()):
        raise ValueError(f"cannot read {text!r}")
    return int(m[1] or 0) * 60 + int(m[2] or 0)
```

`=MINUTES("1h 25m")` gives `85`. `=MINUTES("soon")` gives `#VALUE!`, and the note on the cell says
"ValueError: cannot read 'soon' (line 8)". An exception with a clear text is the best way to report a bad value.

### Check a card number

Arguments: `number`. Returns: **True or false**. This is the Luhn check, which finds typing mistakes.

```python
def card_ok(number):
    digits = [int(c) for c in str(number) if c.isdigit()]
    if len(digits) < 2:
        return False
    total = 0
    for i, d in enumerate(reversed(digits)):
        if i % 2 == 1:
            d = d * 2 - 9 if d > 4 else d * 2
        total += d
    return total % 10 == 0
```

`=CARD_OK("4111 1111 1111 1111")` gives `TRUE`. You can use it inside a larger formula in a cell:
`=IF(CARD_OK(A2), "valid", "check")`. Keep long numbers as text, or they lose digits before they reach Python.

### Compare two names

Arguments: `a, b`. Returns: **Number**, from 0 (different) to 1 (equal).

```python
from difflib import SequenceMatcher

def similarity(a, b):
    a = (a or "").strip().lower()
    b = (b or "").strip().lower()
    return round(SequenceMatcher(None, a, b).ratio(), 2)
```

`=SIMILARITY("Acme Ltd", "ACME Ltd.")` gives `0.94`.

### Work on a range

A range arrives as a list of rows, and each row is a list of values. Arguments: `values`. Returns: **Number**.

```python
def spread(values):
    numbers = [cell for row in values for cell in row
               if isinstance(cell, float)]
    if not numbers:
        return None
    return max(numbers) - min(numbers)
```

With 12, 30, "n/a" and 7.5 in D1 to D4, `=SPREAD(D1:D4)` gives `22.5`. Ranges work in cells, not in table columns.

### A fiscal quarter

A date in a cell arrives as a number, unless you say that the argument is a date. Arguments: **`day: date`**.
Returns: **Text**.

```python
def fiscal_quarter(day):
    if day is None:
        return None
    # The year starts in April.
    month = (day.month - 4) % 12
    year = day.year if day.month >= 4 else day.year - 1
    return f"FY{year} Q{month // 3 + 1}"
```

`=FISCAL_QUARTER(DATE(2026,2,11))` gives `FY2025 Q4`. `=FISCAL_QUARTER("soon")` gives `#VALUE!` with
"FISCAL_QUARTER: day takes a date", and Python is not called. The same function works in a table:
`=FISCAL_QUARTER([day])`.

### Put amounts into bands

Arguments: `amount, low, high`. Returns: **Text**.

```python
def band(amount, low, high):
    if amount is None:
        return None
    if amount < low:
        return "small"
    return "large" if amount >= high else "medium"
```

As the column `=BAND([amount], 50, 100)`, the amounts 120.5, 80 and 42.25 give `large`, `medium` and `small`.

## Values in and out

| You pass | Python gets |
|---|---|
| A number in a cell | `float`: 42 arrives as `42.0` |
| A whole-number column of a table | `int` |
| A decimal column | `decimal.Decimal`, exact |
| Text | `str` |
| `TRUE` or `FALSE` | `bool` |
| An empty cell | `None` |
| A date in a cell | `float`, the number of the day. With `name: date`, a date |
| A date column | `datetime.date` |
| A date and time column | `str` |
| A range | A list of rows |
| An error, such as `#N/A` | Python is not called. The result is that error |

Two habits prevent most errors. **Expect `None`**, because there is always an empty cell. And **name the type** when it
matters: with the argument `code: text`, the number 42 arrives as `"42"`. The types are `number`, `text`, `boolean`
and `date`.

| Returns | Python may return |
|---|---|
| Number | `int`, `float` or `Decimal`. Not `True`, not infinity, not a whole number beyond 2^53 |
| Text | `str`, at most 32,767 characters |
| True or false | `bool` |
| Any of them | `None`, which becomes an empty cell |

## Packages

Without more, a function can import everything in Python's standard library. Other packages are part of the runtime. They
are installed once, from files that you downloaded, and each file must match a hash. The server itself never downloads a
package.

On a computer with internet access:

```sh
mkdir wheels
python3 -m pip download --only-binary :all: --dest wheels python-dateutil
python3 -m pip hash wheels/*.whl
```

Write a `requirements.txt` with the exact version and hash of **every** file, those that a package needs too:

```text
python-dateutil==2.9.0.post0 --hash=sha256:…
six==1.17.0 --hash=sha256:…
```

Then make a new runtime from it, and start the server with that folder:

```sh
alephgrid python-runtime create --python /usr/bin/python3 \
  --wheels ./wheels --requirements ./requirements.txt ./runtime-2
```

Download the wheels with the same Python version and on the same kind of computer as the runtime.

A function remembers the runtime it was saved with. After a change of runtime, results that were calculated still show.
New calls show `#NAME?` and say which runtime they need. Change the function, even only its description, and save it. The
new version belongs to the new runtime.

## The sandbox and its limits

Each batch of calls runs in a new process that the operating system closes in. The function:

- cannot use the network, not even to the server itself;
- can read only the Python runtime, and an empty folder of its own;
- cannot write files or start programs. Threads are allowed;
- does not see passwords, keys or environment variables of the server.

| Limit | Default | Flag |
|---|---|---|
| Time for one batch of up to 1,000 calls | 30 seconds | `--python-timeout` |
| Memory for one process | 512 MiB | `--python-memory` |
| Results of one batch | 16 MiB | `--python-output` |
| Processes at the same time | 2 | `--python-workers` |
| Arguments | 1 to 16 | |
| Source text | 64 KiB | |
| Tests for one function | 32 | |

A slow function does not stop the workbook: you can go on working while it runs. But with two processes for the whole
server, it can keep other Python functions waiting.

On a server with accounts, saving functions needs the right to publish in the space. An administrator of the organization
can turn Python off for a space. **Agents** can read the results of a function in cells and columns, like any other value.

:::caution
`--python-isolation none` runs Python without the sandbox. Then a function can do what you can do on your computer. It
works only without accounts. Use it only for code that you wrote yourself.
:::

## Results are kept

A result is stored in the workbook with the function's version and its exact arguments. The same call is never calculated
twice, and reopening a workbook shows all results at once. When an argument changes, or you save a new version, the
calculation runs again.

That is wrong for a function that reads the clock or uses chance, because its result can change while the arguments stay
the same. Tick **Result can change by itself** for such a function. Its results are still kept.

:::note
For now there is no button that calculates them again
([#177](https://github.com/alephgrid/alephgrid/issues/177)), and **Calculate now** (F9) does not do it either. Give the function one
more argument and point it to a cell, as in `=PICK_ONE(A2, $H$1)`. Change that cell when you want new results.
:::

## Export

Other spreadsheet programs do not know your Python functions. In an XLSX export, cells that call one show `#NAME?` there.
The export window lists what will not come across before you download. To share the results, copy the cells and use
**Edit → Paste values** in a copy of the sheet, then export that.

## Errors you may see

| In the cell | Message | What to do |
|---|---|---|
| `#CALC!` | "Calculating NAME…" | Wait. The result comes by itself |
| `#CALC!` | "the function ran for more than 30 s" | Look for a loop without an end. Or raise `--python-timeout` |
| `#CALC!` | "the function ran out of memory" or "… more than 512 MiB of memory" | Raise `--python-memory` |
| `#VALUE!` | "AttributeError: 'float' object has no attribute 'strip' (line 4)" | A number arrived where you expected text. Write the argument as `code: text` |
| `#VALUE!` | "the function returned a list, expected a number" | Return one value, of the type in **Returns** |
| `#VALUE!` | "the source could not run: ModuleNotFoundError: No module named 'numpy' (line 1)" | The package is not in the runtime. See [Packages](#packages) |
| `#VALUE!` | "URLError: <urlopen error … Operation not permitted>" | A function has no network. Bring the data in with [Get data](../connect/overview/) |
| `#NUM!` | "the function returned an integer beyond 2^53, which a number cannot hold exactly" | Return it as text |
| `#NUM!` | "the function returned a number that is not finite" | Check for a division that gives infinity |

When you save, press **Run** or start:

| Message | What to do |
|---|---|
| "Python is not set up on this server." | [Turn Python on](#turn-python-on) |
| "The source must define the function at the top level: def clean_code(x):" | Give the Python function the same name, in small letters |
| "A column calls a Python function as its whole formula, like =NORMALIZE_SKU([column]); use another column for the rest of the expression" | Split the formula over two columns |
| "Function tests failed" | Open **Tests** and compare the results |
| "no sandbox is available for Python workers (sandbox-exec on macOS, bwrap on Linux); install one, or turn Python functions off" | On Linux, install `bubblewrap` |
| "… is not empty; choose a new directory for the runtime" | Name a new folder |
| "--wheels is needed with --requirements: packages are installed only from local wheels" | Add `--wheels` |

## Next

- [Guide: price your parcels with one named rule](../guides/own-function/): a Python function over 3,000 rows
- [Your own functions](../functions/): formula and SQL functions, tests, versions
- [Table formulas](../table-formulas/)
- [Which tool for which job](../which-tool/)
