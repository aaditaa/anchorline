/**
 * Anchorline mail relay (Google Apps Script). Lets the engine send email over HTTPS, because Railway's
 * Trial/Hobby plans block SMTP. Runs as YOU, so mail is sent from your Gmail address.
 *
 * Setup: script.google.com -> New project -> paste this file -> set SECRET below to the same value as the
 * MAIL_RELAY_SECRET variable in Railway -> Deploy -> New deployment -> type "Web app" ->
 * Execute as: Me, Who has access: Anyone -> Deploy -> authorise -> copy the Web app URL into MAIL_RELAY_URL.
 * Without the secret a request is refused, so "Anyone" only means anyone who knows the URL AND the secret.
 */
const SECRET = 'PASTE_THE_SAME_SECRET_HERE';
const ALLOWED_TO = ['squad_1@pg27.mesaschool.co']; // the engine only ever mails the operator; add families later if wanted

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (!SECRET || SECRET.indexOf('PASTE_') === 0 || d.secret !== SECRET) return out({ ok: false, error: 'forbidden' });
    const to = String(d.to || '').toLowerCase().trim();
    if (ALLOWED_TO.length && ALLOWED_TO.indexOf(to) < 0) return out({ ok: false, error: 'recipient not allowed' });
    const opts = { name: d.from_name || 'Anchorline Pilot' };
    if (d.html) opts.htmlBody = d.html;
    // Replies go to the mailbox the engine reads, even if this script belongs to a different account.
    if (d.reply_to) opts.replyTo = String(d.reply_to);
    GmailApp.sendEmail(to, String(d.subject || '(no subject)').slice(0, 300), String(d.text || ''), opts);
    return out({ ok: true });
  } catch (err) {
    return out({ ok: false, error: String(err) });
  }
}

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
