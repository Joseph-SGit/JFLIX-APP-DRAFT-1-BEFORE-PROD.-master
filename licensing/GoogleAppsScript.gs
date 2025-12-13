// 1. Create a Google Sheet named "JFLIX Licenses"
// 2. Rename the tab (at the bottom) to "licenses"
// 3. Add Header Row (Row 1):
//    A1: license_key
//    B1: is_claimed
//    C1: claimed_at
// 4. Extensions > Apps Script > Paste this code.
// 5. Deploy > New Deployment > Type: Web App > Access: Anyone > Deploy.
// 6. Copy the URL and paste it into src/utils/license.js

function doPost(e) {
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('licenses');
    
    // Parse JSON body
    const data = JSON.parse(e.postData.contents);
    const keyToCheck = data.license_key;
    const action = data.action || 'activate'; // 'activate' or 'check'
    
    if (!keyToCheck) {
      return response({status: 'error', message: 'No key provided'});
    }
    
    // Search for key
    const rows = sheet.getDataRange().getValues();
    let rowIndex = -1;
    
    // Skip header (i=1)
    for (let i = 1; i < rows.length; i++) {
      if (rows[i][0] == keyToCheck) {
        rowIndex = i;
        break;
      }
    }
    
    if (rowIndex === -1) {
      return response({status: 'invalid', message: 'License key is not valid.'});
    }
    
    const isClaimed = rows[rowIndex][1];
    // Check for revocation (Column D -> index 3)
    // If column D doesn't exist in data, it's undefined (not revoked)
    const isRevoked = rows[rowIndex][3]; 
    
    if (isRevoked == true || isRevoked == "true" || isRevoked == 1) {
       return response({status: 'revoked', message: 'This license has been revoked.'});
    }
    
    if (action === 'check') {
         // Just checking status. If it exists and is not revoked, it is valid regardless of claim status
         return response({status: 'valid', message: 'License is active.'});
    }
    
    // Action: Activate
    if (isClaimed == true || isClaimed == "true" || isClaimed == 1) {
      return response({status: 'invalid', message: 'License key has already been used.'});
    }
    
    // Mark as claimed
    // Row is 0-indexed in array, but 1-indexed in sheet. So rowIndex + 1.
    const rangeClaimed = sheet.getRange(rowIndex + 1, 2); 
    const rangeDate = sheet.getRange(rowIndex + 1, 3);
    
    rangeClaimed.setValue(true);
    rangeDate.setValue(new Date());
    
    return response({status: 'valid', message: 'License activated successfully.'});
    
  } catch (error) {
    return response({status: 'error', message: error.toString()});
  }
}

function response(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
