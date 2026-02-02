<?php
$host = "localhost";
$user = "root";
$password = "";
$database = "chat_app";

$conn = mysqli_connect($host, $user, $password, $database);

if (!$conn) {
    die("Connection failed: " . mysqli_connect_error());
} else {
    echo "Connected to database successfully!";
}
?>
