import { API_URL, API_TOKEN } from "./tokenfile.js";

    // 1. Handle extension click
   chrome.action.onClicked.addListener(async (tab) => {

    // Only support JobsDB Thailand and linkedin
    const url = tab.url || "";

    const isJobsDB =
    /^https:\/\/th\.jobsdb\.com\/job\/\d+(?:[/?#]|$)/.test(url);

    const isLinkedIn =
    /^https:\/\/www\.linkedin\.com\/jobs\/view\/\d+(?:[/?#]|$)/.test(url);

    if (!isJobsDB && !isLinkedIn) {
        console.log("Unsupported website");
        return;
    }

  try {

    // 2. Extract job information
    const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: isJobsDB
          ? extractJobInformation
          : extractLinkedInJob
    });

    const job = results[0]?.result;

    console.log("Extracted job:", job);

    if (!job?.company || !job?.position || !job?.url) {
      throw new Error("Job information not found");
    }

    // 3. Send data to Google Apps Script
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=UTF-8"
      },
      body: JSON.stringify({
        token: API_TOKEN,
        company: job.company,
        position: job.position,
        url: job.url
      })
    });

    // 4. Validate HTTP response
    if (!response.ok) {
      throw new Error(`HTTP Error: ${response.status}`);
    }

    const result = await response.json();

    console.log("API response:", result);

    // 5. Validate application response
    if (!result.success) {
      throw new Error(result.message || "Failed to save job");
    }

    // 6. Display success message
    await showMessage(
      tab.id,
      `Successfully ${result.action}!\n\n` +
      `Company: ${job.company}\n\n` +
      `Position: ${job.position}\n\n` +
      `Google Sheet row: ${result.row}`
    );

  } catch (error) {

    console.error("Save failed:", error);

    await showMessage(
      tab.id,
      `Save failed: ${error.message}\n\n` +
      "Check your Google Sheet before retrying."
    );

  }
});


// 7. Extract job information from JobsDB
function extractJobInformation() {

  const scripts = document.querySelectorAll(
    'script[type="application/ld+json"]'
  );

  let company = "";
  let position = "";

  // Extract structured job data
  for (const script of scripts) {

    try {

      const data = JSON.parse(script.textContent);

      const items = Array.isArray(data)
        ? data
        : data["@graph"] || [data];

      for (const item of items) {

        if (item["@type"] === "JobPosting") {

          company = item.hiringOrganization?.name || "";
          position = item.title || "";

          break;
        }
      }

    } catch (error) {
      continue;
    }

    if (company && position) break;
  }

  // Fallback: extract visible job title
  if (!position) {

    position = document.querySelector("h1")
      ?.innerText.trim() || "";

  }

  // Fallback: extract visible company name
  if (!company) {

    company = document.querySelector(
      '[data-automation="advertiser-name"]'
    )?.innerText.trim() || "";

  }

  // Return extracted data
  return {
    company: company.trim(),
    position: position.trim(),
    url: window.location.href
  };
}


// 8. Display browser notification
async function showMessage(tabId, message) {

  try {

    await chrome.scripting.executeScript({
      target: { tabId: tabId },
      func: (text) => alert(text),
      args: [message]
    });

  } catch (error) {

    console.error("Unable to display message:", error);

  }
}

// 9. Extract job information from LinkedIn
function extractLinkedInJob() {

    // Identify LinkedIn job ID
    const currentUrl = new URL(window.location.href);
  
    const jobId = currentUrl.pathname
      .match(/\/jobs\/view\/(\d+)(?:\/|$)/)?.[1];
  
    if (!jobId) {
      throw new Error("LinkedIn job ID not found");
    }
  
    // Extract information from document title
    const parts = document.title
      .split("|")
      .map(item => item.trim());
  
    // Validate LinkedIn title format
    if (
      parts.length !== 3 ||
      parts[2] !== "LinkedIn" ||
      !parts[0] ||
      !parts[1]
    ) {
      throw new Error("Invalid LinkedIn job title format");
    }
  
    // Extract position and company
    const position = parts[0];
    const company = parts[1];
  
    // Generate clean LinkedIn URL
    const cleanUrl =
      `https://www.linkedin.com/jobs/view/${jobId}/`;
  
    // Return extracted information
    return {
      company: company,
      position: position,
      url: cleanUrl
    };
}
  
  
