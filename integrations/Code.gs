// Example Google Apps Script endpoint. Keep the recipient and shared key in Script Properties.
function doPost(e) {
  function respond(success) {
    return ContentService.createTextOutput(JSON.stringify({success}))
      .setMimeType(ContentService.MimeType.JSON)
  }
  try {
    const input = JSON.parse(e.postData.contents)
    const settings = PropertiesService.getScriptProperties()
    const secret = settings.getProperty('SVP_MAIL_SECRET')
    const studio = settings.getProperty('STUDIO_EMAIL')
    if (!secret || input.secret !== secret || !studio) return respond(false)
    if (!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(input.email)) return respond(false)
    let subject, body, to = studio
    if (input.type === 'client') {
      to = input.email
      subject = 'Welcome to SVP Studio'
      body = 'Your SVP Studio account has been created. If you did not register, please reply to this email.'
    } else if (input.type === 'studio' && input.event === 'request') {
      const r = input.request
      subject = 'New studio inquiry'
      body = ['Request #' + r.id, r.name, input.email, r.plan,
        r.monthlyPrice ? r.monthlyPrice + ' AED per month' : '', r.message].join('\n')
    } else if (input.type === 'studio') {
      subject = 'SVP Studio account notification'
      body = [input.name, input.email, input.phone, input.company].join('\n')
    } else return respond(false)
    MailApp.sendEmail({to, subject, body, name: 'SVP Studio'})
    return respond(true)
  } catch (err) {
    return respond(false)
  }
}
