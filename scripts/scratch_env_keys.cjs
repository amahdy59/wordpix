const fs = require('fs');
['.env', '.env.local'].forEach(f => {
  if (fs.existsSync(f)) {
    const keys = fs.readFileSync(f, 'utf8')
      .split('\n')
      .map(l => l.trim())
      .filter(l => l && !l.startsWith('#'))
      .map(l => l.split('=')[0].trim());
    console.log(f, keys);
  }
});
