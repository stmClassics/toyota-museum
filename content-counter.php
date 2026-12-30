<?php
declare(strict_types=1);

// One aggregate per day, section and content slug. No individual visitor records.
header('Cache-Control: no-store');
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    http_response_code(405);
    exit;
}

$sections = ['program' => 'Programm', 'cars' => 'Fahrzeuge', 'insights' => 'Geschichten', 'navigation' => 'Navigation'];
$section = $_POST['section'] ?? '';
$slug = $_POST['slug'] ?? '';
if (!is_string($section) || !isset($sections[$section]) || !is_string($slug)
    || strlen($slug) > 180 || !preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/D', $slug)) {
    http_response_code(400);
    exit;
}

if ($section === 'navigation' && !in_array($slug, ['programm', 'fahrzeuge', 'kalender', 'geschichten', 'standort'], true)) {
    http_response_code(400);
    exit;
}

// The data is outside the document root, so deployment cannot overwrite it.
$dir = dirname(__DIR__) . '/museum-stats';
if (!is_dir($dir) && !@mkdir($dir, 0750) && !is_dir($dir)) {
    error_log('Museum counter: Cannot create statistics directory.');
    http_response_code(500);
    exit;
}
$file = $dir . '/content-views.csv';
$lock = @fopen($file . '.lock', 'c');
if (!$lock || !flock($lock, LOCK_EX)) {
    if (is_resource($lock)) fclose($lock);
    http_response_code(500);
    exit;
}

$tmp = false;
try {
    $date = (new DateTimeImmutable('now', new DateTimeZone('Europe/Zurich')))->format('Y-m-d');
    $header = 'Datum;Bereich;Content-ID;Aufrufe';
    $rows = is_file($file) ? file($file, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) : [$header];
    if ($rows === false || ($rows[0] ?? '') !== $header) throw new RuntimeException('Invalid CSV');

    // The three fields have been validated and never contain semicolons.
    $prefix = $date . ';' . $sections[$section] . ';' . $slug . ';';
    $found = false;
    foreach ($rows as $i => $row) {
        if (strncmp($row, $prefix, strlen($prefix)) === 0) {
            $rows[$i] = $prefix . ((int) substr($row, strlen($prefix)) + 1);
            $found = true;
            break;
        }
    }
    if (!$found) $rows[] = $prefix . '1';

    // Write a complete replacement before renaming it, while holding the lock.
    $data = implode("\r\n", $rows) . "\r\n";
    $tmp = tempnam($dir, 'views-');
    if ($tmp === false || file_put_contents($tmp, $data) !== strlen($data) || !rename($tmp, $file)) {
        throw new RuntimeException('Cannot save CSV');
    }
    $tmp = false;
    http_response_code(204);
} catch (Throwable $e) {
    error_log('Museum counter: ' . $e->getMessage());
    http_response_code(500);
} finally {
    if ($tmp !== false && is_file($tmp)) @unlink($tmp);
    flock($lock, LOCK_UN);
    fclose($lock);
}
