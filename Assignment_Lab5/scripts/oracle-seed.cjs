// OFF-CHAIN only. Keep the generated secret private until the reveal phase.
const crypto=require('node:crypto');const secret=crypto.randomBytes(32).toString('hex');
console.log(JSON.stringify({secret,commitment:crypto.createHash('sha256').update(secret).digest('hex'),
  warning:'Teaching oracle only; a sole oracle can preselect or withhold. Never put this secret in Git before reveal.'},null,2));
