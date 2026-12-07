# Job Application Tracker Extension

A lightweight Chrome extension that automates job application tracking by extracting job information from supported job platforms and saving it directly to Google Sheets.

## Features

- One-click job application tracking
- JobsDB Thailand and LinkedIn support
- Automatic company name and job title extraction
- Job URL normalization and tracking parameter removal
- Automatic application date and status assignment
- Platform-specific duplicate detection
- Token-based API authentication
- Google Sheets integration
- Success and error notifications

## Technology Stack

- JavaScript (ES6+)
- Chrome Extension Manifest V3
- Chrome Scripting API
- Google Apps Script
- Google Sheets
- REST API integration
- JSON-LD and DOM extraction

## System Architecture

```mermaid
flowchart TD
    A[Chrome Extension] --> B{Platform Detection}
    B --> C[JobsDB Extractor]
    B --> D[LinkedIn Extractor]
    C --> E[Normalized Job Data]
    D --> E
    E --> F[HTTP POST Request]
    F --> G[Google Apps Script API]
    G --> H[Token Validation]
    H --> I[Duplicate Detection]
    I --> J[Google Sheets]
```

## Installation

1. Clone this repository.
2. Copy `tokenfile.example.js` to `tokenfile.js`.
3. Configure your Google Apps Script endpoint and API token.
4. Open `chrome://extensions/`.
5. Enable Developer Mode.
6. Click Load unpacked.
7. Select the project directory.

## Google Sheets Structure

| Column | Description        |
| ------ | ------------------ |
| A      | Company name       |
| B      | Job position       |
| C      | Location           |
| D      | Application date   |
| E      | Job URL            |
| F      | Application status |
| G      | Notes              |

## Usage

1. Open a supported job listing.
2. Click the Job Application Tracker extension.
3. The extension extracts the job information.
4. The backend validates and saves the record to Google Sheets.
5. A confirmation message displays the saved row number.

## Supported Platforms

- JobsDB Thailand
- LinkedIn standalone job listings

## Security

API credentials are stored in a local configuration file excluded from version control. The backend validates incoming requests using token-based authentication.

This project is intended for personal job application tracking and does not automatically submit job applications.

## Future Improvements

- Additional job platform support
- Extension popup dashboard
- Application status management
- Improved extraction fallback mechanisms
- Automated tests
- Job application analytics

## Author

Saw Raymond
