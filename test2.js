
fetch('https://www.linkedin.com/in/williamhgates/').then(r=>r.text()).then(html=>{
  const codeRegex = /<code[^>]*>(.*?)<\/code>/gs;
  let match;
  while ((match=codeRegex.exec(html)) !== null) {
    let rawStr = match[1].trim();
    if (rawStr.startsWith('<!--')) rawStr = rawStr.replace(/^<!--/, '').replace(/-->$/, '').trim();
    const jsonStr = rawStr.includes('&quot;') ? rawStr.replace(/&quot;/g, '"') : rawStr;
    if (!jsonStr.startsWith('{')) continue;
    if (jsonStr.includes('timePeriod')) {
       console.log('HAS TIMEPERIOD:', jsonStr.substring(0,200));
    }
  }
});
