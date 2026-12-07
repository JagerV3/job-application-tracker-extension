 function onEdit(e) {
  const sheet = e.source.getActiveSheet();
  const range = e.range;

  const startRow = range.getRow();
  const startCol = range.getColumn();
  const numRows = range.getNumRows();
  const numCols = range.getNumColumns();

  if (startRow < 384) return;

  // Only react if edited/pasted range touches Column B
  if (startCol > 2 || startCol + numCols - 1 < 2) return;

  const today = new Date();

  const bRange = sheet.getRange(startRow, 2, numRows, 1);

  sheet.getRange(startRow, 1, numRows, 2)
    .setFontFamily("Arial")
    .setFontSize(12)
    .setFontWeight("normal")
    .setFontColor("black")
    .setBackground("white");

  const values = bRange.getDisplayValues();

  for (let i = 0; i < numRows; i++) {
    const row = startRow + i;
    const value = values[i][0].trim();

    if (value === "") continue;

    const dateCell = sheet.getRange(row, 4);   // D
    const statusCell = sheet.getRange(row, 6); // F

    // If D has formula like =TODAY(), remove it
    if (dateCell.getFormula() !== "") {
      dateCell.clearContent();
    }

    // Set fixed application date only once
    if (dateCell.getDisplayValue().trim() === "") {
      dateCell.setValue(today);
      dateCell.setNumberFormat("mmmm dd");
    }

    // Set status only once
    if (statusCell.getDisplayValue().trim() === "") {
      statusCell.setValue("Applied");
    }
  }
}

function onOpen() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const lastRow = Math.max(sheet.getLastRow(), 1);

  sheet.setActiveSelection(`A${lastRow}`);
}