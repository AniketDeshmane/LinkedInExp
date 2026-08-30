const fs = require('fs');

const html = fs.readFileSync('Aniket Deshmane _ LinkedIn.html', 'utf8');

const codeRegex = /<code[^>]*>(.*?)<\/code>/gs;
let match;
let codeBlocksFound = 0;
const dateRanges = [];
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

while ((match = codeRegex.exec(html)) !== null) {
  let rawStr = match[1].trim();
  
  if (rawStr.startsWith('<!--')) {
    rawStr = rawStr.replace(/^<!--/, '').replace(/-->$/, '').trim();
  }
  
  const jsonStr = rawStr.includes('&quot;') ? rawStr.replace(/&quot;/g, '"') : rawStr;
  
  if (!jsonStr.startsWith('{')) continue;
  if (!jsonStr.includes('Position')) continue;
  
  codeBlocksFound++;
  
  try {
    const data = JSON.parse(jsonStr);
    const items = data.included || [];
    
    for (const item of items) {
      if (item.$type && item.$type.includes('identity.profile.Position') && item.timePeriod && item.timePeriod.startDate) {
        const period = item.timePeriod;
        const startMonth = period.startDate.month ? months[period.startDate.month - 1] : 'Jan';
        const startStr = `${startMonth} ${period.startDate.year}`;
        
        let endStr = 'Present';
        if (period.endDate) {
          const endMonth = period.endDate.month ? months[period.endDate.month - 1] : 'Dec';
          endStr = `${endMonth} ${period.endDate.year}`;
        }
        
        dateRanges.push(`${startStr} - ${endStr}`);
      }
    }
  } catch (err) {
    console.warn('Failed to parse:', err.message);
  }
}

console.log('Code blocks found:', codeBlocksFound);
console.log('Date ranges:', dateRanges);
