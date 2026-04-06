const fs = require('fs');
const https = require('https');
const path = require('path');

const files = ['d:/ToolLo/WeVerify/bangbang-tuoitho/tmp_netzone_utf8.html'];
fs.readdirSync('client/public/assets/netzone_music').forEach(f => {
    if (f.endsWith('.js')) {
        files.push('client/public/assets/netzone_music/' + f);
    }
});

let urls = new Set();
const regex = /music\/[a-zA-Z0-9_\-\.\/]+?\.(mp3|png|jpg|jpeg)/g;

files.forEach(file => {
    const text = fs.readFileSync(file, 'utf8');
    let m;
    while ((m = regex.exec(text)) !== null) {
        urls.add(m[0]);
    }
});

console.log(`Found ${urls.size} distinct resources.`);
const downloadDir = 'client/public/assets/netzone_music';

let promises = [];
urls.forEach(urlChunks => {
    const fullUrl = 'https://www.netzone.id.vn/' + urlChunks;
    let fileName = urlChunks.replace('music/', '').replace(/\//g, '_');
    
    let p = new Promise(resolve => {
        https.get(fullUrl, res => {
            if (res.statusCode === 200) {
                let fileStream = fs.createWriteStream(path.join(downloadDir, fileName));
                res.pipe(fileStream);
                fileStream.on('finish', () => {
                    fileStream.close();
                    console.log('Downloaded: ' + fileName);
                    resolve();
                });
            } else {
                console.log('Failed to download ' + fileName + ' (Status ' + res.statusCode + ')');
                resolve();
            }
        }).on('error', err => {
            console.error('Error downloading ' + fileName + ':', err.message);
            resolve();
        });
    });
    promises.push(p);
});

Promise.all(promises).then(() => {
    console.log("All downloads completed.");
});
