<?php
/**
 * Dream Team Solutions LLC — contact.php
 * Quote request form handler.
 * 
 * SETUP REQUIRED:
 *  1. Set $toEmail to the business email address.
 *  2. Ensure PHP mail() is configured on your server,
 *     OR swap sendMail() to use PHPMailer/SMTP if needed.
 *  3. Upload to the same directory as index.html.
 */

// ── Configuration ──────────────────────────────────────────────
$toEmail   = 'dreamteamsolutionsutah@gmail.com'; // <-- UPDATE THIS
$toName    = 'Dream Team Solutions';
$siteName  = 'Dream Team Solutions LLC';
$fromEmail = 'noreply@dreamteamsolutionsllc.com';
// ───────────────────────────────────────────────────────────────

header('Content-Type: application/json; charset=utf-8');

// Only accept POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed.']);
    exit;
}

// ── Sanitise & Validate ─────────────────────────────────────────
function clean(string $input): string {
    return htmlspecialchars(strip_tags(trim($input)), ENT_QUOTES, 'UTF-8');
}

$name    = clean($_POST['name']    ?? '');
$phone   = clean($_POST['phone']   ?? '');
$email   = filter_var(trim($_POST['email'] ?? ''), FILTER_SANITIZE_EMAIL);
$service = clean($_POST['service'] ?? '');
$message = clean($_POST['message'] ?? '');

$errors = [];

if (strlen($name) < 2)                          $errors[] = 'Name is required.';
if (!preg_match('/^[\d\s\(\)\-\+]{7,20}$/', preg_replace('/\s/', '', $phone))) $errors[] = 'Valid phone required.';
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) $errors[] = 'Valid email required.';
if (empty($service))                            $errors[] = 'Service type required.';

if (!empty($errors)) {
    http_response_code(422);
    echo json_encode(['success' => false, 'errors' => $errors]);
    exit;
}

// ── Rate-limit simple honeypot (hidden field) ───────────────────
if (!empty($_POST['_gotcha'])) {
    // Bot submission — silently succeed
    echo json_encode(['success' => true]);
    exit;
}

// ── Build Email ─────────────────────────────────────────────────
$dateTime = date('F j, Y \a\t g:i A T');
$ip       = $_SERVER['REMOTE_ADDR'] ?? 'unknown';

$subject = "[Quote Request] {$service} — {$name}";

$htmlBody = <<<HTML
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<style>
  body { font-family: 'Source Sans 3', Arial, sans-serif; background:#f4f4f4; margin:0; padding:20px; }
  .wrap { max-width:600px; margin:auto; background:#fff; border-radius:12px; overflow:hidden; box-shadow:0 4px 20px rgba(0,0,0,0.08); }
  .header { background:#083897; padding:28px 32px; }
  .header h1 { color:#fff; font-size:22px; margin:0; font-weight:700; letter-spacing:0.02em; }
  .header p  { color:rgba(255,255,255,0.75); margin:6px 0 0; font-size:13px; }
  .badge { display:inline-block; background:#df281f; color:#fff; font-size:11px; font-weight:700; letter-spacing:0.1em; text-transform:uppercase; padding:4px 12px; border-radius:50px; margin-bottom:8px; }
  .body { padding:28px 32px; }
  .field { margin-bottom:18px; border-bottom:1px solid #f0f0f0; padding-bottom:18px; }
  .field:last-child { border-bottom:none; margin-bottom:0; }
  .label { font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.1em; color:#6b7280; margin-bottom:4px; }
  .value { font-size:16px; color:#202228; font-weight:500; }
  .footer { background:#f8f8f8; padding:16px 32px; font-size:12px; color:#9ca3af; border-top:1px solid #eee; }
  a { color:#083897; }
</style>
</head>
<body>
<div class="wrap">
  <div class="header">
    <span class="badge">New Quote Request</span>
    <h1>Dream Team Solutions LLC</h1>
    <p>You have received a new quote request from your website.</p>
  </div>
  <div class="body">
    <div class="field">
      <div class="label">Full Name</div>
      <div class="value">{$name}</div>
    </div>
    <div class="field">
      <div class="label">Phone Number</div>
      <div class="value"><a href="tel:{$phone}">{$phone}</a></div>
    </div>
    <div class="field">
      <div class="label">Email Address</div>
      <div class="value"><a href="mailto:{$email}">{$email}</a></div>
    </div>
    <div class="field">
      <div class="label">Service Requested</div>
      <div class="value" style="color:#df281f;font-weight:700;">{$service}</div>
    </div>
    <div class="field">
      <div class="label">Additional Details</div>
      <div class="value" style="white-space:pre-wrap;">{$message}</div>
    </div>
  </div>
  <div class="footer">
    Submitted on {$dateTime} &bull; IP: {$ip}<br/>
    &copy; {$siteName} &mdash; Eagle Mountain, UT &bull; <a href="tel:+13853836456">(385) 383-6456</a>
  </div>
</div>
</body>
</html>
HTML;

$plainText = "NEW QUOTE REQUEST — {$siteName}\n"
           . "=====================================\n"
           . "Name:     {$name}\n"
           . "Phone:    {$phone}\n"
           . "Email:    {$email}\n"
           . "Service:  {$service}\n"
           . "Message:  {$message}\n"
           . "-------------------------------------\n"
           . "Date/Time: {$dateTime}\n"
           . "IP: {$ip}\n";

// ── Send ────────────────────────────────────────────────────────
$boundary = md5(time());

$rawHeaders  = "MIME-Version: 1.0\r\n";
$rawHeaders .= "From: {$siteName} <{$fromEmail}>\r\n";
$rawHeaders .= "Reply-To: {$name} <{$email}>\r\n";
$rawHeaders .= "X-Mailer: PHP/" . phpversion() . "\r\n";
$rawHeaders .= "Content-Type: multipart/alternative; boundary=\"{$boundary}\"\r\n";

$body  = "--{$boundary}\r\n";
$body .= "Content-Type: text/plain; charset=UTF-8\r\n\r\n";
$body .= $plainText . "\r\n";
$body .= "--{$boundary}\r\n";
$body .= "Content-Type: text/html; charset=UTF-8\r\n\r\n";
$body .= $htmlBody . "\r\n";
$body .= "--{$boundary}--";

$sent = mail($toEmail, $subject, $body, $rawHeaders);

// ── Auto-reply to client ─────────────────────────────────────────
if ($sent) {
    $replySubject = "We received your request — {$siteName}";
    $replyHtml = <<<HTML
<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"/>
<style>
  body { font-family: Arial, sans-serif; background:#f4f4f4; padding:20px; }
  .wrap { max-width:580px; margin:auto; background:#fff; border-radius:12px; overflow:hidden; box-shadow:0 4px 20px rgba(0,0,0,0.08); }
  .header { background:#083897; padding:28px 32px; text-align:center; }
  .header h1 { color:#fff; font-size:20px; margin:0; }
  .body { padding:28px 32px; color:#202228; font-size:15px; line-height:1.7; }
  .cta { display:inline-block; margin:16px 0; padding:12px 28px; background:#df281f; color:#fff; border-radius:50px; font-weight:700; text-decoration:none; }
  .footer { background:#f8f8f8; padding:14px 32px; font-size:12px; color:#9ca3af; text-align:center; }
</style></head><body>
<div class="wrap">
  <div class="header"><h1>Dream Team Solutions LLC</h1></div>
  <div class="body">
    <p>Hi <strong>{$name}</strong>,</p>
    <p>Thank you for reaching out! We've received your request for <strong>{$service}</strong> and our team will get back to you within 24 hours.</p>
    <p>In the meantime, feel free to call us directly:</p>
    <a href="tel:+13853836456" class="cta">(385) 383-6456</a>
    <p>We look forward to making your space spotless!</p>
    <p>— The Dream Team Solutions Team</p>
  </div>
  <div class="footer">Eagle Mountain, UT &bull; Follow us on <a href="https://www.instagram.com/dreamteamsolutionsutah/" style="color:#083897;">Instagram</a></div>
</div></body></html>
HTML;

    $replyHeaders  = "MIME-Version: 1.0\r\n";
    $replyHeaders .= "Content-Type: text/html; charset=UTF-8\r\n";
    $replyHeaders .= "From: {$siteName} <{$fromEmail}>\r\n";
    $replyHeaders .= "X-Mailer: PHP/" . phpversion() . "\r\n";

    @mail($email, $replySubject, $replyHtml, $replyHeaders);
}

// ── Response ─────────────────────────────────────────────────────
echo json_encode(['success' => $sent]);
