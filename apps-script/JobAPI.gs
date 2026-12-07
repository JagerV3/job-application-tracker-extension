const JOB_API_CONFIG = {
  SPREADSHEET_ID: PropertiesService
    .getScriptProperties()
    .getProperty("SPREADSHEET_ID"),

  SHEET_ID: 0,
  START_ROW: 384,
  DEFAULT_STATUS: "Applied"
};

function doPost(e) {
  const lock = LockService.getScriptLock();

  try {
    const data = JSON.parse(e.postData.contents);

    // 1. Authenticate request
    const token = PropertiesService
      .getScriptProperties()
      .getProperty("JOB_API_TOKEN");

    if (!token || data.token !== token) {
      return jobResponse({
        success: false,
        message: "Unauthorized"
      });
    }

    // 2. Validate incoming data
    const company = String(data.company || "").trim();
    const position = String(data.position || "").trim();
    const jobInfo = parseJobUrl(data.url);

    if (!company || !position || !jobInfo) {
      return jobResponse({
        success: false,
        message: "Invalid job data"
      });
    }

    const url = jobInfo.url;

    // 3. Prevent concurrent API submissions
    lock.waitLock(10000);

    // 4. Open existing spreadsheet
    const spreadsheet = SpreadsheetApp.openById(
      JOB_API_CONFIG.SPREADSHEET_ID
    );

    const sheet = spreadsheet.getSheetById(
      JOB_API_CONFIG.SHEET_ID
    );

    if (!sheet) {
      throw new Error("Sheet not found");
    }

    // 5. Check for duplicate job
    const existingRow = findExistingJob(sheet, jobInfo);

    const row = existingRow || findNextJobRow(sheet);

    // Extend sheet if necessary
    if (row > sheet.getMaxRows()) {
      sheet.insertRowsAfter(
        sheet.getMaxRows(),
        row - sheet.getMaxRows()
      );
    }

    // 6. Insert company and position
    sheet.getRange(row, 1, 1, 2)
      .setNumberFormat("@")
      .setValues([[
        safeJobText(company),
        safeJobText(position)
      ]]);

    // 7. Insert website URL
    sheet.getRange(row, 5).setValue(url);

    // 8. Set application date
    const dateCell = sheet.getRange(row, 4);

    if (!existingRow && dateCell.getFormula()) {
      dateCell.clearContent();
    }

    if (dateCell.isBlank()) {
      dateCell.setValue(new Date());
      dateCell.setNumberFormat("mmmm dd");
    }

    // 9. Set application status
    const statusCell = sheet.getRange(row, 6);

    if (statusCell.isBlank()) {
      statusCell.setValue(
        JOB_API_CONFIG.DEFAULT_STATUS
      );
    }

    // 10. Apply existing formatting
    sheet.getRange(row, 1, 1, 2)
      .setFontFamily("Arial")
      .setFontSize(12)
      .setFontWeight("normal")
      .setFontColor("black")
      .setBackground("white");

    SpreadsheetApp.flush();

    return jobResponse({
      success: true,
      action: existingRow ? "updated" : "inserted",
      row: row,
      company: company,
      position: position,
      url: url
    });

  } catch (error) {
    console.error(error);

    return jobResponse({
      success: false,
      message: error.message
    });

  } finally {
    if (lock.hasLock()) {
      lock.releaseLock();
    }
  }
}


// Extract Job data from JobsDB and LinkedIn
function parseJobUrl(url) {

  const value = String(url || "").trim();

  // JobsDB
  const jobsDBMatch = value.match(
    /^https:\/\/th\.jobsdb\.com\/job\/(\d+)(?:[/?#]|$)/
  );

  if (jobsDBMatch) {

    return {
      platform: "jobsdb",
      id: jobsDBMatch[1],
      url: `https://th.jobsdb.com/job/${jobsDBMatch[1]}`
    };
  }

  // LinkedIn
  const linkedInMatch = value.match(
    /^https:\/\/www\.linkedin\.com\/jobs\/view\/(\d+)(?:[/?#]|$)/
  );

  if (linkedInMatch) {

    return {
      platform: "linkedin",
      id: linkedInMatch[1],
      url: `https://www.linkedin.com/jobs/view/${linkedInMatch[1]}/`
    };
  }

  return null;
}

// Find existing job by job ID
function findExistingJob(sheet, jobInfo) {

  const startRow = JOB_API_CONFIG.START_ROW;
  const lastRow = sheet.getLastRow();

  if (lastRow < startRow) {
    return null;
  }

  const urls = sheet.getRange(
    startRow,
    5,
    lastRow - startRow + 1,
    1
  ).getValues();

  for (let i = 0; i < urls.length; i++) {

    const existingJob = parseJobUrl(urls[i][0]);

    if (
      existingJob &&
      existingJob.platform === jobInfo.platform &&
      existingJob.id === jobInfo.id
    ) {
      return startRow + i;
    }
  }

  return null;
}

// Find next application row
function findNextJobRow(sheet) {
  const startRow = JOB_API_CONFIG.START_ROW;
  const lastRow = sheet.getLastRow();

  if (lastRow < startRow) {
    return startRow;
  }

  const values = sheet.getRange(
    startRow,
    1,
    lastRow - startRow + 1,
    7
  ).getDisplayValues();

  // Search from bottom to top
  for (let i = values.length - 1; i >= 0; i--) {
    const company = values[i][0].trim();
    const position = values[i][1].trim();
    const location = values[i][2].trim();
    const url = values[i][4].trim();
    const note = values[i][6].trim();

    if (company || position || location || url || note) {
      return startRow + i + 1;
    }
  }

  return startRow;
}


// Prevent formula injection
function safeJobText(value) {
  return /^[=+\-@]/.test(value)
    ? "'" + value
    : value;
}


// Return JSON response
function jobResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

// Get job response
function doGet(e) {
  return jobResponse({
    success: true,
    service: "Job Application Tracker API",
    status: "healthy",
    version: "1.0.0"
  });
}

function testNextJobRow() {
  const spreadsheet = SpreadsheetApp.openById(
    JOB_API_CONFIG.SPREADSHEET_ID
  );

  const sheet = spreadsheet.getSheetById(
    JOB_API_CONFIG.SHEET_ID
  );

  console.log("Sheet name:", sheet.getName());
  console.log("Last row:", sheet.getLastRow());
  console.log("Next application row:", findNextJobRow(sheet));
}