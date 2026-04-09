const fs = require('fs');
const { JSDOM } = require('jsdom');
JSDOM.fromFile('index.html', {
  runScripts: 'dangerously',
  resources: 'usable',
  pretendToBeVisual: true,
}).then(dom => {
  dom.window.addEventListener('error', event => {
    console.error('window error:', event.error ? event.error.message : event.message);
  });
  dom.window.addEventListener('load', () => {
    console.log('Loaded without immediate fatal error');
    setTimeout(() => dom.window.close(), 100);
  });
}).catch(err => {
  console.error('JSDOM error:', err.message);
});
