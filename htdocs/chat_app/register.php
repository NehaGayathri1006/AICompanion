<?php
// Show errors (for debugging)
ini_set('display_errors', 1);
error_reporting(E_ALL);

// Database connection
$host = "localhost";
$user = "root";
$password = "";
$database = "chat_app";

$conn = mysqli_connect($host, $user, $password, $database);

if (!$conn) {
    die("Database connection failed: " . mysqli_connect_error());
}

// Get POST data
$username = trim($_POST['username'] ?? '');
$email = trim($_POST['email'] ?? '');
$password = trim($_POST['password'] ?? '');

// Validate
if (empty($username) || empty($email) || empty($password)) {
    die("All fields are required!");
}

// Hash password
$hashed_password = password_hash($password, PASSWORD_DEFAULT);

// Prepare SQL
$sql = "INSERT INTO users (username, email, password) VALUES (?, ?, ?)";
$stmt = mysqli_prepare($conn, $sql);

if (!$stmt) {
    die("Database error: " . mysqli_error($conn));
}

mysqli_stmt_bind_param($stmt, "sss", $username, $email, $hashed_password);

// Execute and check
if (mysqli_stmt_execute($stmt)) {
    echo "User registered successfully!";
} else {
    // Check if email already exists
    if (mysqli_errno($conn) == 1062) {
        echo "Email already registered!";
    } else {
        echo "Registration failed: " . mysqli_error($conn);
    }
}

mysqli_stmt_close($stmt);
mysqli_close($conn);
?>
