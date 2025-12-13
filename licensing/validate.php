<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json");

// --- DATABASE CONFIGURATION ---
// IMPORTANT: Replace these with your actual database credentials from InfinityFree
$db_host = 'sql_hostname';      // e.g., sql201.infinityfree.com
$db_user = 'db_username';       // e.g., if0_345XXXXX
$db_pass = 'db_password';       // Your InfinityFree account password or a separate SQL password
$db_name = 'db_name';           // e.g., if0_345XXXXX_licenses

// --- SCRIPT LOGIC ---

// 1. Connect to the database
$conn = new mysqli($db_host, $db_user, $db_pass, $db_name);
if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Database connection failed.']);
    exit();
}

// 2. Get the license key from the request
$data = json_decode(file_get_contents('php://input'), true);
$license_key = $data['license_key'] ?? '';

if (empty($license_key)) {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'License key not provided.']);
    exit();
}

// 3. Prepare and execute the query to find the key
$stmt = $conn->prepare("SELECT * FROM licenses WHERE license_key = ?");
$stmt->bind_param("s", $license_key);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows === 0) {
    // Key does not exist
    echo json_encode(['status' => 'invalid', 'message' => 'License key is not valid.']);
} else {
    $row = $result->fetch_assoc();
    if ($row['is_claimed'] == 1) {
        // Key has already been claimed
        echo json_encode(['status' => 'invalid', 'message' => 'License key has already been used.']);
    } else {
        // Key is valid and unclaimed - claim it now
        $update_stmt = $conn->prepare("UPDATE licenses SET is_claimed = 1, claimed_at = NOW() WHERE license_key = ?");
        $update_stmt->bind_param("s", $license_key);
        if ($update_stmt->execute()) {
            echo json_encode(['status' => 'valid', 'message' => 'License activated successfully.']);
        } else {
            http_response_code(500);
            echo json_encode(['status' => 'error', 'message' => 'Failed to update license status.']);
        }
        $update_stmt->close();
    }
}

$stmt->close();
$conn->close();
?>