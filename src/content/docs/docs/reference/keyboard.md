---
title: Keyboard shortcuts
description: Every keyboard shortcut in Alephgrid 0.7.0, by task, with the keys that browsers also use. Mod is Cmd on macOS and Ctrl elsewhere.
---

**Mod** is Cmd (⌘) on macOS and Ctrl on Windows and Linux. **Alt** is Option on macOS. Where a table says Ctrl, it
is Ctrl on macOS too.

Two keys help you find the rest:

- **Mod+Shift+K** opens the command palette. Type what you want to do, such as "freeze" or "dropdown".
- **Mod+/** lists all shortcuts inside the app.

The shortcuts of the grid work while the grid has the focus. Click a cell first if a key does nothing.

## Move and select

| Do this | Keys |
|---|---|
| Move by a cell | Arrows, Tab, Shift+Tab |
| Move to the edge of the filled cells | Mod+arrows |
| Go to the first cell, or the last used one | Mod+Home, Mod+End |
| Move by a screen | Page Up, Page Down |
| Extend the selection | Shift with any of these |
| Select all | Mod+A. On a sheet: first the block around the cell, then the whole sheet |
| Select whole rows, or whole columns | Shift+Space, Ctrl+Space |
| Go to a cell, a range or a name | Mod+G |
| Go to the next part of the window, or back | F6, Shift+F6 |

## Enter and edit

| Do this | Keys |
|---|---|
| Edit the cell | F2 or Enter |
| Clear the cells | Delete or Backspace |
| Undo, redo | Mod+Z, Mod+Shift+Z or Mod+Y |
| Copy, cut, paste | Mod+C, Mod+X, Mod+V |
| Paste values only | Mod+Shift+V |
| Paste special | Mod+Alt+V |
| Fill down, fill right | Mod+D, Mod+R |
| Flash fill | Ctrl+E. Enter accepts the result, Escape dismisses it |
| Insert cells, delete cells | Mod+Shift+=, Mod+- |
| Enter today's date, or the time now | Mod+;, Mod+Shift+; |
| Open the list of a cell with a dropdown | Alt+Down |
| Change a checkbox | Space |
| Insert a link | Mod+K |
| Open a cell's link | Mod+click |
| Find, find and replace | Mod+F, Mod+H. On macOS use Cmd+Shift+H |

## While you type in a cell

| Do this | Keys |
|---|---|
| Save and move down, or up | Enter, Shift+Enter |
| Save and move right, or left | Tab, Shift+Tab |
| Start a new line in the cell | Alt+Enter |
| Discard | Escape |
| Accept a suggested function or name | Down and Up to choose, then Tab |
| Pick cells for a formula | Arrows, after an operator, a bracket or a comma. Shift extends the range |
| Switch between picking cells and moving in the text | F2 |
| Change `A1` to `$A$1`, `A$1`, `$A1` | F4 |
| Make the formula bar larger | Mod+Shift+U |

After a row typed with Tab, Enter goes to the next row, in the column where you began.

## Format

| Do this | Keys |
|---|---|
| Bold, italic, underline | Mod+B, Mod+I, Mod+U |
| Format cells | Mod+1 |
| Format as table | Ctrl+T on macOS, Ctrl+Alt+T on Windows and Linux. Cmd+Option+T works too |
| Group, ungroup rows or columns | Alt+Shift+Right, Alt+Shift+Left |
| Fold, show a group | Alt+Shift+Up, Alt+Shift+Down |

## Formulas, data and files

| Do this | Keys |
|---|---|
| AutoSum | Alt+= |
| Function help | Shift+F3 |
| Show formulas in place of values | Ctrl+` |
| Calculate all sheets, or this sheet | F9, Shift+F9 |
| Filter the column, or take the filter off | Mod+Shift+L |
| Open the menu of a Table's column | Alt+Down on a cell of it |
| Print | Mod+P |

## Fill handle

Drag the small square at the corner of the selection down, up, right or left. It continues what you selected:

- Two or more numbers continue their trend: 1, 2, then 3, 4.
- Text that ends in a number counts on: Week 1, then Week 2.
- Days, months and quarters go on by name: Mon, then Tue.
- A date counts on by day. Dates on the same day of the month go on by month.
- Anything else repeats, with formulas shifted.

Without the mouse, use fill down and fill right.

## Charts, shapes and slicers

Press Tab after the cells to reach them. Escape goes back to the cells.

| Do this | Chart | Shape | Slicer |
|---|---|---|---|
| Move | Arrows | Arrows; Mod+arrows for small steps | Arrows |
| Change the size | Shift+arrows | Shift+arrows | Shift+arrows |
| Edit | Enter | Enter, to write in it | Tab goes to the values |
| Open the menu | Shift+F10 | Shift+F10 | |
| Duplicate | Mod+D | Mod+D | |
| Delete | Delete | Delete | Delete |

On a chart, Alt+arrows read the values one by one. On a shape, Alt+Left and Alt+Right turn it, Mod+G groups and
Mod+Shift+G ungroups.

## Keys that the browser also uses

While the grid has the focus, these act on the workbook and not on the browser:

| Key | In the browser | In the grid |
|---|---|---|
| Mod+D | Bookmark | Fill down |
| Mod+R | Reload | Fill right. Reload with F5 or the browser's button |
| Mod+P | Print the page | The print view of the sheet. It works everywhere in the app |
| Mod+F, Mod+G | Find in the page | Find in the sheet, go to |
| Mod+1 | First tab | Format cells |
| Mod+-, Mod+Shift+= | Zoom | Delete cells, insert cells |

Some keys stay with the browser or the system:

- **Cmd+H** hides the browser on macOS. Use Cmd+Shift+H to replace.
- **Ctrl+Space** changes the keyboard language on many Macs. Use the command palette to select a column.
- **Ctrl+T** opens a new tab in most browsers on Windows and Linux.
- Mod+T, Mod+W, Mod+N, F5, F11 and F12 are never used by Alephgrid.

In Safari, Tab skips buttons unless **Press Tab to highlight each item** is on in its advanced settings. Option+Tab
reaches them. In Safari and Firefox on macOS, use Cmd+Left and Cmd+Right for the start and the end of a line of text.

:::note[Known issues]
In some cases the next thing you type goes nowhere: after you close a message with its x
([#138](https://github.com/alephgrid/alephgrid/issues/138)), or after you close the **File** menu with Escape
([#139](https://github.com/alephgrid/alephgrid/issues/139)). Click a cell and type again.
:::

Letter keys follow the letters printed on your keyboard. On keyboards with another script, such as Greek or Cyrillic,
the position of the key counts. Screen readers and Windows browsers have not been tested yet.
