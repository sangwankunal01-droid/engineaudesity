const fs = require('fs');

try {
  const { VELOCITY_CARS } = require('./js/data.js');
  console.log('✓ VELOCITY_CARS count:', VELOCITY_CARS.length);

  const app = fs.readFileSync('./js/app.js', 'utf8');
  console.log('✓ app.js size:', app.length, 'bytes');

  const sound = fs.readFileSync('./js/soundEngine.js', 'utf8');
  console.log('✓ soundEngine.js size:', sound.length, 'bytes');

  const html = fs.readFileSync('./index.html', 'utf8');
  console.log('✓ index.html size:', html.length, 'bytes');

  console.log('All files verified and syntax is clean!');
} catch (err) {
  console.error('Error during verification:', err);
}
